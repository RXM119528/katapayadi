import { THEMES } from './dictionary.ts';
import { MAX_BACKUP_DIGITS, MAX_BACKUP_SYMBOLS, decodePaperBackup, type PaperDecodeResult } from './paperFormat.ts';
import {
  cleanSetNumber,
  MAX_SPLIT_DIGITS,
  MIN_SPLIT_DIGITS,
  readSection,
  recoverFromTwoCards,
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
  lists: TypedList[];
}

const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const HEADINGS = THEMES.map((t) => squash(t.headerPreview));
const isHeading = (line: string) => HEADINGS.includes(squash(line).replace(/ \d+$/, ''));
/** The top row of a page: "Notes & Lists", "No. 3954", or both. */
const TOP_ROW = /^(?:notes (?:and )?lists)?(?: ?(?:no|number)? ?(\d{4}))?$/;

/**
 * Sorts typed text into pages and lists. Headings, page tops and line numbers are printed on
 * the paper, so people will copy them. They must never be read as part of the code.
 */
export function parseTypedPaper(text: string): TypedPaper[] {
  const papers: TypedPaper[] = [];
  let paper: TypedPaper = { setNumber: '', lists: [] };
  let list: TypedList | null = null;
  const closePaper = () => {
    if (paper.setNumber || paper.lists.length > 0) papers.push(paper);
    paper = { setNumber: '', lists: [] };
    list = null;
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const top = squash(line).match(TOP_ROW);
    if (top && squash(line)) {
      if (paper.lists.length > 0 || (top[1] && paper.setNumber)) closePaper();
      if (top[1]) paper.setNumber = top[1];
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

export type ReadResult =
  | { kind: 'empty' }
  | { kind: 'only-numbers' }
  /** Has a "No." at the top: one of three split cards. */
  | { kind: 'split-card' }
  /**
   * `couldBeSplit`: one section of a split card also reads as a correct short code. Only the
   * "No." at the top of the paper tells them apart, so ask before showing anything.
   */
  | { kind: 'lists'; lists: { heading: string; result: PaperDecodeResult }[]; couldBeSplit: boolean };

export function readTypedPaper(text: string): ReadResult {
  if (!text.trim()) return { kind: 'empty' };
  if (!/[A-Za-z]/.test(text)) return { kind: 'only-numbers' };
  const papers = parseTypedPaper(text);
  if (papers.some((p) => p.setNumber)) return { kind: 'split-card' };

  const typed = papers.flatMap((p) => p.lists);
  if (typed.length === 0) return { kind: 'empty' };
  const lists = typed.flatMap((l) => {
    const result = decodePaperBackup(l.lines.join('\n'));
    // Several short lists typed without their headings: each line stands on its own.
    if (!result.ok && l.lines.length > 1 && l.lines.every((line) => readSection(line) !== null)) {
      return l.lines.map((line) => ({ heading: '', result: decodePaperBackup(line) }));
    }
    return [{ heading: l.heading, result }];
  });
  const couldBeSplit = lists.some(
    ({ result }) =>
      result.ok &&
      result.lines.length === 1 &&
      result.format === 'digits' &&
      result.secret.length <= MAX_SPLIT_DIGITS,
  );
  return { kind: 'lists', lists, couldBeSplit };
}

/** Reads freshly made words back before they are printed, using every pair of split cards. */
export function readsBackAs(
  code: string,
  made: { lines: string[] } | { cards: readonly HolderBundle[] },
): boolean {
  if ('lines' in made) return decodePaperBackup(made.lines.join('\n')).secret === code;
  const typed = made.cards.map((c) => ({
    setNumber: c.setNumber,
    sections: [c.parts[0].disguisedText, c.parts[1].disguisedText] as [string, string],
  }));
  return typed.every((card, i) => {
    const result = recoverFromTwoCards(card, typed[(i + 1) % typed.length]!);
    return result.ok && result.secret === code;
  });
}
