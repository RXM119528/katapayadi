import { normalizeShift, type TableColumn } from './katapayadi.ts';
import { shuffledColumns, shuffledPage } from './shuffledTable.ts';

/**
 * Which letters stand for which digit. New sheets use the standard table, or a shuffled one that
 * is named by its table code. The paper says which: no page number means the standard table,
 * "Page 11" to "Page 99" a shuffled one.
 *
 * "Page 2" to "Page 10" are the standard table with its letters moved along. New sheets no longer
 * use those, but sheets printed on 23 December 2026 may, so they must stay readable.
 */
export type Table = number | string;

export const STANDARD_TABLE = 1;
export const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const isShuffled = (table: Table): table is string => typeof table === 'string';

/** What the letter functions need: how far the letters moved, or the shuffled columns. */
export const tableLetters = (table: Table): number | readonly TableColumn[] =>
  isShuffled(table) ? shuffledColumns(table) : normalizeShift(table - 1);

/** The page number on the paper, or null for the standard table. */
export const pageOf = (table: Table): number | null =>
  isShuffled(table) ? shuffledPage(table) : table === STANDARD_TABLE ? null : table;

/** What the paper shows at the top, or nothing for the standard table. */
export const pageMark = (table: Table): string => {
  const page = pageOf(table);
  return page === null ? '' : `Page ${page}`;
};
