import { normalizeShift } from './katapayadi.ts';

/**
 * People can pick one of ten letter tables when they save a code. Table 1 is the standard one.
 * The others are the same table with its letters moved along, and they add no real protection.
 *
 * The paper says which table it needs: "Page 3" at the top means Table 3, and no page number
 * means Table 1, as on every sheet printed before there was a choice.
 */
export const STANDARD_TABLE = 1;
export const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const tableShift = (table: number): number => normalizeShift(table - 1);

/** What the paper shows at the top, or nothing for the standard table. */
export const pageMark = (table: number): string => (table === STANDARD_TABLE ? '' : `Page ${table}`);
