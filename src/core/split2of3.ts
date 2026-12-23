import { solveDisguise, type DisguiseSolution, type DisguiseTheme } from './dictionary.ts';
import { decodeDisguisedText } from './katapayadi.ts';
import { STANDARD_TABLE, tableLetters, type Table } from './tables.ts';
import { CHECK_LENGTH, computeLineCheck, SINGLE_LINE, verifyLineCheck } from './paperFormat.ts';

export const MAX_SPLIT_DIGITS = 16;
/** Shorter codes are not offered a split: there are too few words to keep the cards distinct. */
export const MIN_SPLIT_DIGITS = 3;

export type ShareLabel = 'A' | 'B' | 'C';

/**
 * The theme acts as the implicit label so no suspicious "Part A" heading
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

/** Words without their vowels, so a harmless slip such as "bay" for "boy" still counts as equal. */
const skeletons = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z']+/)
    .map((w) => w.replace(/[aeiouy']/g, ''))
    .filter(Boolean);
const sameWords = (a: string, b: string) => skeletons(a).join(' ') === skeletons(b).join(' ');

/**
 * Replicated additive mod-10 2-of-3 secret sharing (D4 consensus):
 * - Pick uniform random r1 (Part A) and r2 (Part B) via crypto.getRandomValues.
 * - Compute r3 (Part C) = (secret - r1 - r2) mod 10 digit-by-digit.
 * - Holder 1 gets (A, B), Holder 2 gets (B, C), Holder 3 gets (C, A).
 * - Any 1 holder learns 0 bits (all 10^n secrets remain equally likely).
 * - Any 2 holders verify the set number and shared part match, then add A + B + C (mod 10).
 */
export function createSplit2of3(rawSecret: string, table: Table = STANDARD_TABLE): Split2of3Result {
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
    const digitsWithCheck = digits + computeLineCheck(digits, { ...SINGLE_LINE, table });
    const solution = solveDisguise({
      digits: digitsWithCheck,
      mode: 'dense',
      theme: meta.theme,
      tableShift: tableLetters(table),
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

  // Short parts can hold the same digits by chance. Their words must still differ, or two
  // different cards would look like one card typed twice. Only words are redrawn, never digits.
  const makeDistinctPart = (label: ShareLabel, digits: string, others: SplitPart[]): SplitPart => {
    const twins = others.filter((o) => o.digits === digits);
    let part = makePart(label, digits);
    for (
      let tries = 0;
      tries < 60 && twins.some((t) => sameWords(t.disguisedText, part.disguisedText));
      tries += 1
    ) {
      part = makePart(label, digits);
    }
    return part;
  };

  const partA = makePart('A', r1);
  const partB = makeDistinctPart('B', r2, [partA]);
  const partC = makeDistinctPart('C', r3, [partA, partB]);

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

export interface TypedCard {
  setNumber: string;
  /** The words of the two sections, in any order and without their headings. */
  sections: [string, string];
}

export type CardsResult = { ok: true; secret: string } | { ok: false; error: string };

/** The digits of one section, or null when its check digits do not fit. */
export function readSection(text: string, table: Table = STANDARD_TABLE): string | null {
  const { rawDigits } = decodeDisguisedText(text.replace(/\s+/g, ' '), {
    mode: 'dense',
    tableShift: tableLetters(table),
    useCheckDigits: false,
  });
  return verifyLineCheck(rawDigits, { ...SINGLE_LINE, table }) ? rawDigits.slice(0, -CHECK_LENGTH) : null;
}

export function cleanSetNumber(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Gets a split number back from any two of the three cards. The person never has to say which
 * section is which: the section on both cards is found by its content, and adding is the same
 * in any order.
 */
export function recoverFromTwoCards(
  first: TypedCard,
  second: TypedCard,
  table: Table = STANDARD_TABLE,
): CardsResult {
  const fail = (error: string): CardsResult => ({ ok: false, error });

  const x = cleanSetNumber(first.setNumber);
  const y = cleanSetNumber(second.setNumber);
  if (x.length !== 4 || y.length !== 4) {
    return fail('Type the 4-digit number printed at the top of each card.');
  }
  if (x !== y) {
    return fail(
      'These two cards do not belong together: the numbers at the top are different. Find two cards with the same number.',
    );
  }

  const decoded: string[][] = [];
  for (const [card, name] of [
    [first, 'first'],
    [second, 'second'],
  ] as const) {
    const parts = card.sections.map((words) => readSection(words, table));
    const bad = parts.indexOf(null);
    if (bad !== -1) {
      return fail(
        `The ${bad === 0 ? 'first' : 'second'} list on the ${name} card has a mistake. Compare it with the paper, word by word.`,
      );
    }
    decoded.push(parts as string[]);
  }
  const [a, b] = decoded as [string[], string[]];

  // Pairs of sections, one from each card, that hold the same digits.
  let shared = ([[0, 0], [0, 1], [1, 0], [1, 1]] as const).filter(([i, j]) => a[i] === b[j]);
  if (shared.length === 0) {
    return fail(
      'One list should be the same on both cards, but these are all different. The cards may come from different printings, or a list was copied wrongly.',
    );
  }
  // Two different lists can happen to hold the same digits. Then the words tell them apart.
  const matchingWords = shared.filter(([i, j]) => sameWords(first.sections[i], second.sections[j]));
  if (matchingWords.length > 0) shared = matchingWords;
  const isSameCard = shared.some(([i, j]) => {
    const [p, q] = [1 - i, 1 - j] as [0 | 1, 0 | 1];
    return a[p] === b[q] && sameWords(first.sections[p], second.sections[q]);
  });
  if (isSameCard) {
    return fail('This looks like the same card typed twice. Type two different cards. If they are different, try the third one.');
  }

  const totals = new Set<string>();
  for (const [i, j] of shared) {
    const three = [a[i]!, a[1 - i]!, b[1 - j]!];
    if (three.some((d) => d.length !== three[0]!.length)) {
      return fail('The lists have different lengths. Check for a missing word.');
    }
    totals.add(
      [...three[0]!]
        .map((_, k) => three.reduce((sum, d) => sum + Number(d[k]), 0) % 10)
        .join(''),
    );
  }
  // Never guess between two possible answers.
  if (totals.size !== 1) {
    return fail('Check that the list found on both cards has exactly the same words on each.');
  }
  return { ok: true, secret: [...totals][0]! };
}
