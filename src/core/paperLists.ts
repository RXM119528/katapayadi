import { wordToDigitsDense, type BackupFormat } from './katapayadi.ts';
import { HOME_WORDS, MARKET_WORDS, TRAVEL_WORDS, type ListWords } from './listWords.ts';
import { buildCheckedLines } from './paperFormat.ts';
import { STANDARD_TABLE, tableShift } from './tables.ts';

export type PaperListId = 'market' | 'home' | 'travel';

export interface PaperList {
  id: PaperListId;
  title: string;
}

/** The lists that new paper can look like. Titles on paper must stay readable, see OLDER_TITLES. */
export const PAPER_LISTS: readonly PaperList[] = [
  { id: 'market', title: 'Weekend Market List' },
  { id: 'home', title: 'Kitchen and Home' },
  { id: 'travel', title: 'Coastline Field Notes' },
];

/** Printed on 23 December 2026 only. Their words had to run on, which never looked natural. */
export const OLDER_TITLES = ['Sunday Pantry Soup', 'Evening Notebook'];

const WORDS: Record<PaperListId, ListWords> = {
  market: MARKET_WORDS,
  home: HOME_WORDS,
  travel: TRAVEL_WORDS,
};

/** One plain word for every consonant, for tables that the lists were not written for. */
const LAST_RESORT = 'bay one ice pie day quay fee rye age soy hay tea joy ivy oak way oil axe yam zoo'.split(' ');

interface Choice {
  text: string;
  cost: number;
}

/** Fewer and plainer items look best, so every item costs something and odd ones cost more. */
const ITEM = 10;
const PHRASE = 13;
const FILLER = 40;
const OUT_OF_PLACE = 150;
/** Added each time an item was already used on the same paper. */
const REPEAT = 25;
const TRIES = 12;

const indexes = new Map<string, Map<string, Choice[]>>();

function indexFor(list: PaperListId, table: number): Map<string, Choice[]> {
  const words = WORDS[list];
  const key = `${list} ${table}`;
  const known = indexes.get(key);
  if (known) return known;
  const index = new Map<string, Choice[]>();
  const seen = new Set<string>();
  const add = (text: string, cost: number) => {
    if (seen.has(text)) return;
    seen.add(text);
    const digits = wordToDigitsDense(text, tableShift(table));
    const bucket = index.get(digits);
    if (bucket) bucket.push({ text, cost });
    else index.set(digits, [{ text, cost }]);
  };
  for (const w of words.fillers) add(w, FILLER);
  // One-digit items make choppy lists, so they cost a little more.
  for (const w of words.items) add(w, wordToDigitsDense(w).length === 1 ? ITEM + 6 : ITEM);
  for (const [first, second] of words.phrases) {
    for (const a of first) for (const b of second) add(`${a} ${b}`, PHRASE);
  }
  for (const w of LAST_RESORT) add(w, OUT_OF_PLACE);
  indexes.set(key, index);
  return index;
}

/** Repeatable random numbers, so the same seed gives the same words. */
function makeRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Turns lines of digits into lines of ordinary list items. For each line it finds the cheapest way
 * to cut the digits into items; a random extra cost gives other words for every seed. Items to avoid
 * are only used again when nothing better fits.
 */
export function writeLines(
  digitLines: readonly string[],
  list: PaperListId,
  seed: number,
  table = STANDARD_TABLE,
  avoid: readonly string[] = [],
): string[] {
  const index = indexFor(list, table);
  const longest = Math.max(...[...index.keys()].map((k) => k.length));
  const random = makeRandom(seed);
  const used = new Map(avoid.map((text) => [text.toLowerCase(), 1]));

  const writeOnce = (digits: string): Choice[] => {
    const cost = new Array<number>(digits.length + 1).fill(Infinity);
    const best: { choice: Choice; end: number }[] = [];
    cost[digits.length] = 0;
    for (let i = digits.length - 1; i >= 0; i -= 1) {
      for (let end = i + 1; end <= Math.min(digits.length, i + longest); end += 1) {
        for (const choice of index.get(digits.slice(i, end)) ?? []) {
          const total = cost[end]! + choice.cost + repeats(choice.text) + random() * 24;
          if (total < cost[i]!) {
            cost[i] = total;
            best[i] = { choice, end };
          }
        }
      }
    }
    const choices: Choice[] = [];
    for (let i = 0; i < digits.length; i = best[i]!.end) choices.push(best[i]!.choice);
    return choices;
  };
  const repeats = (text: string) => REPEAT * (used.get(text.toLowerCase()) ?? 0);
  const repeated = (choices: Choice[]) =>
    choices.filter(({ text }, i) => used.has(text.toLowerCase()) || choices.findIndex((c) => c.text === text) < i)
      .length;

  return digitLines.map((digits) => {
    // One search can't see that it uses a word twice, so try again.
    let line = writeOnce(digits);
    for (let n = 1; n < TRIES && repeated(line) > 0; n += 1) {
      const other = writeOnce(digits);
      if (repeated(other) < repeated(line)) line = other;
    }
    for (const { text } of line) used.set(text.toLowerCase(), (used.get(text.toLowerCase()) ?? 0) + 1);
    return line.map(({ text }) => text.charAt(0).toUpperCase() + text.slice(1)).join(', ');
  });
}

/** The numbered lines of a sheet, each with its two check digits. */
export function makeSheetLines(
  digits: string,
  format: BackupFormat,
  list: PaperListId,
  seed: number,
  table = STANDARD_TABLE,
  avoid: readonly string[] = [],
): string[] {
  return writeLines(buildCheckedLines(digits, format, table), list, seed, table, avoid);
}

/** Whether an item was used only because nothing on the list fits, for tests. */
export function isOutOfPlace(item: string, list: PaperListId): boolean {
  const { items, phrases, fillers } = WORDS[list];
  const text = item.toLowerCase();
  const has = (group: readonly string[], word: string) => group.some((w) => w.toLowerCase() === word);
  return !(
    has(items, text) ||
    has(fillers, text) ||
    phrases.some(([a, b]) => a.some((x) => text.startsWith(`${x} `) && has(b, text.slice(x.length + 1))))
  );
}
