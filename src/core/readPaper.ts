import {
  MAX_BACKUP_DIGITS,
  MAX_BACKUP_SYMBOLS,
  decodePaperBackup,
  type PaperDecodeResult,
} from './paperFormat.ts';
import { OLDER_TITLES, PAPER_LISTS } from './paperLists.ts';
import { STANDARD_TABLE, TABLES } from './tables.ts';
import {
  cleanSetNumber,
  MAX_SPLIT_DIGITS,
  MIN_SPLIT_DIGITS,
  readSection,
  recoverFromTwoCards,
  type CardsResult,
  type HolderBundle,
} from './split2of3.ts';
import { secretToDigits, type BackupFormat } from './katapayadi.ts';

/* ---------- Typing a code to save ---------- */

export type CodeCheck =
  | { status: 'empty' }
  | { status: 'ok'; code: string; digits: string; format: BackupFormat; canSplit: boolean; changed: boolean }
  /** Small letters cannot be kept on paper, so the person must agree to capitals first. */
  | { status: 'small-letters'; capitals: string }
  | { status: 'refused'; message: string };

/** Works out by itself whether a code is only numbers or has letters too. */
export function checkCode(input: string): CodeCheck {
  const code = input.replace(/[\s-]/g, '');
  if (!code) return { status: 'empty' };
  const bad = [...code].find((ch) => !/[0-9A-Za-z]/.test(ch));
  if (bad) {
    return {
      status: 'refused',
      message: `“${bad}” can’t be saved on paper. Only numbers and the letters A to Z can.`,
    };
  }
  const format: BackupFormat = /^\d+$/.test(code) ? 'digits' : 'alpha36';
  if (code.length > (format === 'digits' ? MAX_BACKUP_DIGITS : MAX_BACKUP_SYMBOLS)) {
    return {
      status: 'refused',
      message: `This code is too long. The most is ${MAX_BACKUP_DIGITS} numbers, or ${MAX_BACKUP_SYMBOLS} letters and numbers.`,
    };
  }
  // A mix of small letters and capitals nearly always matters, and paper would lose it.
  if (/[a-z]/.test(code) && /[A-Z]/.test(code)) {
    return {
      status: 'refused',
      message:
        'This code has both small letters and capitals. Paper can’t keep the difference, so it would not work when you need it. Please don’t save it here.',
    };
  }
  if (/[a-z]/.test(code)) return { status: 'small-letters', capitals: input.toUpperCase() };
  return {
    status: 'ok',
    code,
    digits: secretToDigits(code, format).digits,
    format,
    canSplit:
      format === 'digits' && code.length >= MIN_SPLIT_DIGITS && code.length <= MAX_SPLIT_DIGITS,
    changed: code !== input.trim(),
  };
}

/* ---------- Reading words typed from paper ---------- */

export interface TypedList {
  /** The heading as typed, if there was one. */
  heading: string;
  lines: string[];
}

export interface TypedPaper {
  /** The "No." printed at the top of a split card. A single sheet has none. */
  setNumber: string;
  /** The page number at the top, if that was typed too. It names the table. */
  page: number | null;
  lists: TypedList[];
}

const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const TITLES = [...PAPER_LISTS.map((l) => l.title), ...OLDER_TITLES];
const HEADINGS = TITLES.map(squash);
const isHeading = (line: string) => HEADINGS.includes(squash(line).replace(/ \d+$/, ''));
/** The top row of a page: "Notes & Lists", "Page 3" and "No. 3954", or any of them. */
const TOP_ROW =
  /^(?:notes (?:and )?lists)?(?: ?page (10|[1-9]))?(?: ?(?:no|number)? ?(\d{4}))?(?: ?page (10|[1-9]))?$/;

/** The date under the title, as printedDate writes it. The first pages also had the time. */
const DATE =
  /(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day,\s+)?(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}(?:,\s+\d{1,2}:\d{2}\s+[AP]M)?/gi;

export const printedDate = (when: Date): string =>
  when.toLocaleDateString('en-US', { dateStyle: 'full' });

/** The line at the bottom of the page, for the owner to fill in by hand. */
export const CHECKED_LINE = 'Checked on';
const CHECKED_ROW = /^checked on\b/;

/** The decoder card's title. PDF viewers can put spaces inside its words. */
const DECODER_TITLE = ['Offline Hand-Decoding Reference', 'Katapayadi Paper Decoder Card']
  .map((title) => [...title.replace(/[^A-Za-z]/g, '')].join('[^A-Za-z]*'))
  .join('|');
const DECODER_PAGE = new RegExp(`(?:${DECODER_TITLE})[\\s\\S]*?(?=Notes\\s*&\\s*Lists|$)`, 'gi');
/** Printed parts that always have a row of their own, also when a PDF viewer glues rows together. */
const OWN_ROW = new RegExp(
  `Notes\\s*&\\s*Lists|(?:${TITLES.map((t) => t.replaceAll(' ', '\\s+')).join('|')})(?:[ \\t]+\\d+(?![\\d.]))?`,
  'gi',
);
const ROW_START = /[ \t]+(?=\d{1,2}\. |Page (?:10|[1-9])\b|No\. \d{4}\b|Checked on\b)/g;

/** Turns a whole page pasted from a saved PDF into rows, without the decoder card or the date. */
const toRows = (text: string): string[] =>
  text
    .replace(DECODER_PAGE, '\n')
    .replace(DATE, '\n')
    .replace(OWN_ROW, '\n$&\n')
    .replace(ROW_START, '\n')
    .split(/\r?\n/);

/**
 * Sorts typed or pasted text into pages and lists. Headings, page tops, dates and line numbers
 * are printed on the paper, so people will copy them. They must never be read as part of the code.
 */
export function parseTypedPaper(text: string): TypedPaper[] {
  const papers: TypedPaper[] = [];
  let paper: TypedPaper = { setNumber: '', page: null, lists: [] };
  let list: TypedList | null = null;
  // PDF viewers can put the page number and "No." of a page after its lists.
  let numbersMayFollow = false;
  const closePaper = () => {
    if (paper.setNumber || paper.lists.length > 0) papers.push(paper);
    paper = { setNumber: '', page: null, lists: [] };
    list = null;
    numbersMayFollow = false;
  };

  for (const raw of toRows(text)) {
    const line = raw.trim();
    if (!line) continue;
    const words = squash(line);
    if (!/[\p{L}\d]/u.test(line) || CHECKED_ROW.test(words)) continue;
    const top = words && words.match(TOP_ROW);
    if (top) {
      const [, pageBefore, setNumber, pageAfter] = top;
      const page = pageBefore ?? pageAfter;
      const isTitle = words.startsWith('notes');
      const follows =
        numbersMayFollow &&
        !isTitle &&
        !(setNumber && paper.setNumber) &&
        !(page && paper.page !== null);
      if (!follows && (paper.lists.length > 0 || (setNumber && paper.setNumber))) closePaper();
      if (setNumber) paper.setNumber = setNumber;
      if (page) paper.page = Number(page);
      if (isTitle) numbersMayFollow = true;
      continue;
    }
    if (isHeading(line)) {
      list = { heading: line, lines: [] };
      paper.lists.push(list);
      continue;
    }
    if (!list) {
      list = { heading: '', lines: [] };
      paper.lists.push(list);
    }
    // A long numbered line may wrap on paper. The next number shows where a new line begins.
    const numbered = /^\d{1,2}\b/;
    if (list.lines.length > 0 && numbered.test(list.lines[0]!) && !numbered.test(line)) {
      list.lines[list.lines.length - 1] += ` ${line}`;
    } else {
      list.lines.push(line);
    }
  }
  closePaper();
  for (const p of papers) p.lists = p.lists.filter((l) => l.lines.length > 0);
  return papers.filter((p) => p.setNumber || p.lists.length > 0);
}

export interface CardDraft {
  setNumber: string;
  sections: [string, string];
}

export const EMPTY_CARD: CardDraft = { setNumber: '', sections: ['', ''] };

/** Fills in the two-card form from whatever was typed, so nothing has to be typed twice. */
export function toCardDrafts(text: string): [CardDraft, CardDraft] {
  const drafts = parseTypedPaper(text).map((paper): CardDraft => {
    const lists = paper.lists.map((l) => l.lines.join(' '));
    const only = paper.lists.length === 1 ? paper.lists[0]! : null;
    const parts = only && !only.heading && only.lines.length === 2 ? only.lines : lists;
    return { setNumber: cleanSetNumber(paper.setNumber), sections: [parts[0] ?? '', parts[1] ?? ''] };
  });
  return [drafts[0] ?? EMPTY_CARD, drafts[1] ?? EMPTY_CARD];
}

/** The page number in the typed text itself, which names the table. */
export function typedPage(text: string): number | null {
  return parseTypedPaper(text).find((p) => p.page !== null)?.page ?? null;
}

interface ReadList {
  heading: string;
  result: PaperDecodeResult;
}

export type ReadResult =
  | { kind: 'empty' }
  | { kind: 'only-numbers' }
  /** Has a "No." at the top: one of three split cards. */
  | { kind: 'split-card' }
  | {
      kind: 'lists';
      lists: ReadList[];
      /**
       * One section of a split card also reads as a correct short code. Only the "No." at the
       * top of the paper tells them apart, so ask before showing anything.
       */
      couldBeSplit: boolean;
      /**
       * Other tables that fit these words, when the chosen one does not. Never used to show a
       * code: the person has to find that page number on the paper first.
       */
      fits: number[];
    };

function readLists(typed: TypedList[], table: number): ReadList[] {
  return typed.flatMap((l) => {
    const result = decodePaperBackup(l.lines.join('\n'), table);
    // Several short lists typed without their headings: each line stands on its own.
    if (
      !result.ok &&
      l.lines.length > 1 &&
      l.lines.every((line) => readSection(line, table) !== null)
    ) {
      return l.lines.map((line) => ({ heading: '', result: decodePaperBackup(line, table) }));
    }
    return [{ heading: l.heading, result }];
  });
}

const allRead = (lists: ReadList[]) => lists.every((l) => l.result.ok);

export function readTypedPaper(text: string, table = STANDARD_TABLE): ReadResult {
  if (!text.trim()) return { kind: 'empty' };
  if (!/[A-Za-z]/.test(text)) return { kind: 'only-numbers' };
  const papers = parseTypedPaper(text);
  if (papers.some((p) => p.setNumber)) return { kind: 'split-card' };

  const typed = papers.flatMap((p) => p.lists);
  if (typed.length === 0) return { kind: 'empty' };
  const lists = readLists(typed, table);
  const couldBeSplit = lists.some(
    ({ result }) =>
      result.ok &&
      result.lines.length === 1 &&
      result.format === 'digits' &&
      result.secret.length <= MAX_SPLIT_DIGITS,
  );
  const fits = allRead(lists)
    ? []
    : TABLES.filter((t) => t !== table && allRead(readLists(typed, t)));
  return { kind: 'lists', lists, couldBeSplit, fits };
}

/** Like readTypedPaper, for two split cards. */
export function readTwoCards(
  cards: [CardDraft, CardDraft],
  table = STANDARD_TABLE,
): { result: CardsResult; fits: number[] } {
  const result = recoverFromTwoCards(...cards, table);
  const fits = result.ok
    ? []
    : TABLES.filter((t) => t !== table && recoverFromTwoCards(...cards, t).ok);
  return { result, fits };
}

export type MadePaper = { lines: string[] } | { cards: readonly HolderBundle[] };

/** Reads freshly made words back before they are printed, using every pair of split cards. */
export function readsBackAs(code: string, made: MadePaper, table = STANDARD_TABLE): boolean {
  if ('lines' in made) {
    const read = readTypedPaper(made.lines.join('\n'), table);
    return read.kind === 'lists' && read.lists.length === 1 && read.lists[0]!.result.secret === code;
  }
  const typed = made.cards.map((c): CardDraft => ({
    setNumber: c.setNumber,
    sections: [c.parts[0].disguisedText, c.parts[1].disguisedText],
  }));
  return typed.every((card, i) => {
    const { result } = readTwoCards([card, typed[(i + 1) % typed.length]!], table);
    return result.ok && result.secret === code;
  });
}
