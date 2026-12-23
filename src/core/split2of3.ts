import { solveDisguise, type DisguiseSolution, type DisguiseTheme } from './dictionary.ts';
import { computeLuhnCheckDigit, decodeDisguisedText, verifyLuhn } from './katapayadi.ts';

export const MAX_SPLIT_DIGITS = 16;

export type ShareLabel = 'A' | 'B' | 'C';

/**
 * D4 consensus: theme acts as the implicit label so no suspicious "Part A" heading
 * needs to be printed on the disguised note. Both holders carrying the same part
 * receive identical words so they can visually compare their shared section first.
 */
export const SHARE_THEME_MAP: Record<ShareLabel, { theme: DisguiseTheme; title: string }> = {
  A: { theme: 'grocery', title: 'Part A · Grocery List' },
  B: { theme: 'recipe', title: 'Part B · Kitchen Recipe' },
  C: { theme: 'travel', title: 'Part C · Travel Diary' },
};

export interface SplitPart {
  label: ShareLabel;
  theme: DisguiseTheme;
  title: string;
  digits: string; // raw share digits (without check digit)
  digitsWithCheck: string; // digits + Luhn check digit
  disguisedText: string;
  solution: DisguiseSolution;
}

export interface HolderBundle {
  holderNumber: 1 | 2 | 3;
  name: string;
  parts: [SplitPart, SplitPart];
}

export interface Split2of3Result {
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
 * - Any 2 holders verify their shared part matches identically, then add A + B + C (mod 10).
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
    const check = computeLuhnCheckDigit(digits);
    const digitsWithCheck = digits + check;
    const solution = solveDisguise({
      digits,
      mode: 'dense',
      theme: meta.theme,
      tableShift: 0,
      useCheckDigits: true,
      seed: secureSeed(),
    });
    return {
      label,
      theme: meta.theme,
      title: meta.title,
      digits,
      digitsWithCheck,
      disguisedText: solution.plainText,
      solution,
    };
  };

  const partA = makePart('A', r1);
  const partB = makePart('B', r2);
  const partC = makePart('C', r3);

  const holders: [HolderBundle, HolderBundle, HolderBundle] = [
    { holderNumber: 1, name: 'Holder 1', parts: [partA, partB] },
    { holderNumber: 2, name: 'Holder 2', parts: [partB, partC] },
    { holderNumber: 3, name: 'Holder 3', parts: [partC, partA] },
  ];

  return {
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

/**
 * Recovers a 2-of-3 secret from any two holder bundles (or two text inputs per holder).
 * Verifies:
 * 1. The shared part's words/digits match identically across both holders (catches wrong runs/typos).
 * 2. Each of Parts A, B, C passes its own Luhn Mod-10 check digit.
 * 3. Adds A + B + C digit-by-digit (mod 10).
 */
export function recoverFromTwoHolders(
  holderX: { parts: { label: ShareLabel; disguisedText: string }[] },
  holderY: { parts: { label: ShareLabel; disguisedText: string }[] },
): PairRecoveryResult {
  const mapX = new Map<ShareLabel, string>();
  const mapY = new Map<ShareLabel, string>();
  for (const p of holderX.parts) mapX.set(p.label, p.disguisedText.trim());
  for (const p of holderY.parts) mapY.set(p.label, p.disguisedText.trim());

  const labels: ShareLabel[] = ['A', 'B', 'C'];
  const sharedLabels = labels.filter((l) => mapX.has(l) && mapY.has(l));
  if (sharedLabels.length !== 1) {
    return {
      ok: false,
      secret: '',
      error: 'Pick two different holders who share exactly one common part (A, B, or C).',
    };
  }
  const sharedLabel = sharedLabels[0]!;
  const textX = mapX.get(sharedLabel)!;
  const textY = mapY.get(sharedLabel)!;

  const decodePart = (text: string) =>
    decodeDisguisedText(text, {
      mode: 'dense',
      tableShift: 0,
      useCheckDigits: true,
      perLineCheck: false,
    });

  const decSharedX = decodePart(textX);
  const decSharedY = decodePart(textY);

  if (!decSharedX.ok || !decSharedY.ok || !verifyLuhn(decSharedX.rawDigits) || !verifyLuhn(decSharedY.rawDigits)) {
    return {
      ok: false,
      secret: '',
      sharedLabel,
      sharedWordsMatch: false,
      error: `Check digit failed on shared Part ${sharedLabel} (${SHARE_THEME_MAP[sharedLabel].title}). Re-check your handwriting.`,
    };
  }

  const sharedWordsMatch =
    textX.toLowerCase().replace(/\s+/g, ' ') === textY.toLowerCase().replace(/\s+/g, ' ');
  if (decSharedX.secretDigits !== decSharedY.secretDigits) {
    return {
      ok: false,
      secret: '',
      sharedLabel,
      sharedWordsMatch: false,
      error: `Shared Part ${sharedLabel} does NOT match between the two holders! These notes come from different print runs or have a transcription error.`,
    };
  }

  const decoded: Partial<Record<ShareLabel, string>> = {
    [sharedLabel]: decSharedX.secretDigits,
  };

  for (const label of labels) {
    if (label === sharedLabel) continue;
    const text = mapX.get(label) ?? mapY.get(label);
    if (!text) {
      return { ok: false, secret: '', error: `Missing Part ${label}.` };
    }
    const res = decodePart(text);
    if (!res.ok) {
      return {
        ok: false,
        secret: '',
        sharedLabel,
        sharedWordsMatch,
        error: `Check digit failed on Part ${label} (${SHARE_THEME_MAP[label].title}).`,
      };
    }
    decoded[label] = res.secretDigits;
  }

  const a = decoded.A!;
  const b = decoded.B!;
  const c = decoded.C!;
  if (a.length !== b.length || b.length !== c.length) {
    return {
      ok: false,
      secret: '',
      sharedLabel,
      sharedWordsMatch,
      error: 'Parts A, B, and C have different digit lengths — check for missing words.',
    };
  }

  let secret = '';
  for (let i = 0; i < a.length; i += 1) {
    secret += String((Number(a[i]) + Number(b[i]) + Number(c[i])) % 10);
  }

  return {
    ok: true,
    secret,
    sharedLabel,
    sharedWordsMatch,
  };
}
