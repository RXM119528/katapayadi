import { solveDisguise, type DisguiseSolution, type DisguiseTheme } from './dictionary.ts';
import { decodeDisguisedText, verifyLuhn } from './katapayadi.ts';
import { CHECK_LENGTH, computeLineCheck, SINGLE_LINE, verifyLineCheck } from './paperFormat.ts';

export const MAX_SPLIT_DIGITS = 16;

export type ShareLabel = 'A' | 'B' | 'C';

/**
 * D4 consensus: theme acts as the implicit label so no suspicious "Part A" heading
 * needs to be printed on the disguised note. Both holders carrying the same part
 * receive identical words so they can visually compare their shared section first.
 */
export const SHARE_THEME_MAP: Record<ShareLabel, { theme: DisguiseTheme; title: string }> = {
  A: { theme: 'grocery', title: 'Weekend Market List' },
  B: { theme: 'recipe', title: 'Sunday Pantry Soup' },
  C: { theme: 'travel', title: 'Coastline Field Notes' },
};

export interface SplitPart {
  label: ShareLabel;
  theme: DisguiseTheme;
  title: string;
  digits: string; // raw share digits (without check digits)
  digitsWithCheck: string; // digits + two check digits
  disguisedText: string;
  solution: DisguiseSolution;
}

export interface HolderBundle {
  /** Same on all three cards of one printing, so cards from different printings stand out. */
  setNumber: string;
  holderNumber: 1 | 2 | 3;
  name: string;
  parts: [SplitPart, SplitPart];
}

export interface Split2of3Result {
  setNumber: string;
  secret: string;
  parts: Record<ShareLabel, SplitPart>;
  holders: [HolderBundle, HolderBundle, HolderBundle];
}

/**
 * Cryptographically uniform integer in [0, max) using Web Crypto rejection sampling.
 * NEVER uses seeded Math/Mulberry PRNG for secret shares.
 */
function secureRandomDigit(): number {
  const limit = Math.floor(0x1_0000_0000 / 10) * 10;
  const buf = new Uint32Array(1);
  while (true) {
    globalThis.crypto.getRandomValues(buf);
    const value = buf[0]!;
    if (value < limit) return value % 10;
  }
}

function secureRandomDigits(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += String(secureRandomDigit());
  }
  return out;
}

function secureSeed(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0]!;
}

/**
 * Replicated additive mod-10 2-of-3 secret sharing (D4 consensus):
 * - Pick uniform random r1 (Part A) and r2 (Part B) via crypto.getRandomValues.
 * - Compute r3 (Part C) = (secret - r1 - r2) mod 10 digit-by-digit.
 * - Holder 1 gets (A, B), Holder 2 gets (B, C), Holder 3 gets (C, A).
 * - Any 1 holder learns 0 bits (all 10^n secrets remain equally likely).
 * - Any 2 holders verify the set number and shared part match, then add A + B + C (mod 10).
 */
export function createSplit2of3(rawSecret: string): Split2of3Result {
  const cleaned = rawSecret.trim().replace(/[\s-]/g, '');
  if (!/^\d+$/.test(cleaned)) {
    throw new Error('2-of-3 hand split supports numeric digits (0–9) only.');
  }
  if (cleaned.length < 1 || cleaned.length > MAX_SPLIT_DIGITS) {
    throw new Error(
      `2-of-3 hand split supports 1 to ${MAX_SPLIT_DIGITS} digits so each holder's card stays readable by hand.`,
    );
  }

  const r1 = secureRandomDigits(cleaned.length);
  const r2 = secureRandomDigits(cleaned.length);
  let r3 = '';
  for (let i = 0; i < cleaned.length; i += 1) {
    const s = Number(cleaned[i]);
    const d1 = Number(r1[i]);
    const d2 = Number(r2[i]);
    r3 += String((s - d1 - d2 + 20) % 10);
  }

  const makePart = (label: ShareLabel, digits: string): SplitPart => {
    const meta = SHARE_THEME_MAP[label];
    const digitsWithCheck = digits + computeLineCheck(digits, SINGLE_LINE);
    const solution = solveDisguise({
      digits: digitsWithCheck,
      mode: 'dense',
      theme: meta.theme,
      tableShift: 0,
      useCheckDigits: false, // check digits are already appended
      seed: secureSeed(),
    });
    return {
      label,
      theme: meta.theme,
      title: meta.title,
      digits,
      digitsWithCheck,
      // One part is one line on paper, however many words it takes.
      disguisedText: solution.plainText.replace(/\n/g, meta.theme === 'grocery' ? ', ' : ' '),
      solution,
    };
  };

  const partA = makePart('A', r1);
  const partB = makePart('B', r2);
  const partC = makePart('C', r3);

  // Random and unrelated to the secret, so printing it reveals nothing.
  const setNumber = secureRandomDigits(4);

  const holders: [HolderBundle, HolderBundle, HolderBundle] = [
    { setNumber, holderNumber: 1, name: 'Holder 1', parts: [partA, partB] },
    { setNumber, holderNumber: 2, name: 'Holder 2', parts: [partB, partC] },
    { setNumber, holderNumber: 3, name: 'Holder 3', parts: [partC, partA] },
  ];

  return {
    setNumber,
    secret: cleaned,
    parts: { A: partA, B: partB, C: partC },
    holders,
  };
}

export interface PairRecoveryResult {
  ok: boolean;
  secret: string;
  sharedLabel?: ShareLabel;
  sharedWordsMatch?: boolean;
  error?: string;
}

export interface HolderCardInput {
  setNumber?: string;
  parts: { label: ShareLabel; disguisedText: string }[];
}

/**
 * Recovers a 2-of-3 secret from any two holder cards. Checks, in order:
 * 1. Both cards carry the same set number (same printing).
 * 2. Every part passes its check digits.
 * 3. The part both cards carry decodes to the same digits.
 * 4. All parts have the same length; then adds A + B + C digit by digit (mod 10).
 *
 * `olderCards` reads v2.0 cards, which had one Luhn digit and no set number.
 */
export function recoverFromTwoHolders(
  holderX: HolderCardInput,
  holderY: HolderCardInput,
  options: { olderCards?: boolean } = {},
): PairRecoveryResult {
  const { olderCards = false } = options;
  const fail = (error: string, extra: Partial<PairRecoveryResult> = {}): PairRecoveryResult => ({
    ok: false,
    secret: '',
    error,
    ...extra,
  });

  if (!olderCards) {
    const x = (holderX.setNumber ?? '').replace(/\D/g, '');
    const y = (holderY.setNumber ?? '').replace(/\D/g, '');
    if (x.length !== 4 || y.length !== 4) {
      return fail('Type the 4-digit number printed at the top of each card.');
    }
    if (x !== y) {
      return fail(
        'These two cards do not belong together: the numbers at the top are different. Find two cards with the same number.',
      );
    }
  }

  const labels: ShareLabel[] = ['A', 'B', 'C'];
  const mapX = new Map(holderX.parts.map((p) => [p.label, p.disguisedText.trim()]));
  const mapY = new Map(holderY.parts.map((p) => [p.label, p.disguisedText.trim()]));
  const sharedLabels = labels.filter((l) => mapX.has(l) && mapY.has(l));
  if (mapX.size !== 2 || mapY.size !== 2 || sharedLabels.length !== 1) {
    return fail('Pick two different cards. Exactly one section should appear on both of them.');
  }
  const sharedLabel = sharedLabels[0]!;

  const decodePart = (text: string): string | null => {
    const { rawDigits } = decodeDisguisedText(text, { mode: 'dense', useCheckDigits: false });
    if (olderCards) return verifyLuhn(rawDigits) ? rawDigits.slice(0, -1) : null;
    return verifyLineCheck(rawDigits, SINGLE_LINE) ? rawDigits.slice(0, -CHECK_LENGTH) : null;
  };

  const decoded = {} as Record<ShareLabel, string>;
  for (const map of [mapX, mapY]) {
    for (const [label, text] of map) {
      const digits = decodePart(text);
      if (digits === null) {
        return fail(
          `The words under "${SHARE_THEME_MAP[label].title}" have a mistake. Check them against the card.`,
          { sharedLabel },
        );
      }
      if (decoded[label] !== undefined && decoded[label] !== digits) {
        return fail(
          `"${SHARE_THEME_MAP[label].title}" is different on the two cards, so they come from different printings or one was copied wrongly.`,
          { sharedLabel, sharedWordsMatch: false },
        );
      }
      decoded[label] = digits;
    }
  }

  const { A: a, B: b, C: c } = decoded;
  if (a.length !== b.length || b.length !== c.length) {
    return fail('The three sections have different lengths. Check for missing words.', { sharedLabel });
  }

  let secret = '';
  for (let i = 0; i < a.length; i += 1) {
    secret += String((Number(a[i]) + Number(b[i]) + Number(c[i])) % 10);
  }
  const normal = (t: string) => t.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  return {
    ok: true,
    secret,
    sharedLabel,
    sharedWordsMatch: normal(mapX.get(sharedLabel)!) === normal(mapY.get(sharedLabel)!),
  };
}
