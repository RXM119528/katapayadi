import {
  ALPHA36_GROUP_SIZE,
  decodeDisguisedText,
  DIGIT_GROUP_SIZE,
  digitsToSecret,
  type BackupFormat,
} from './katapayadi.ts';

/**
 * Paper format v2.1.
 *
 * Every line ends in two check digits, worked out by hand from the line's own digits AND
 * its place in the backup. Swapped lines, a lost line, or a lost last line therefore fail
 * the check without anything suspicious being printed on the sheet.
 *
 *   total = (each digit x its multiplier, multipliers counted from the right)
 *         + how many digits the line has
 *         + the line number
 *         + 50 if it is the last (or only) line
 *         + 30 if the code contains letters
 *   check digits = last two digits of total
 */
export const CHECK_MULTIPLIERS = [1, 3, 7, 9, 11, 13, 17, 19, 21, 23, 27, 29, 31, 33, 37, 39] as const;
export const CHECK_LENGTH = 2;
export const LAST_LINE_BONUS = 50;
export const LETTERS_BONUS = 30;
/** Above 20 lines the line-number, last-line and letters bonuses could collide. */
export const MAX_BACKUP_LINES = 20;
export const MAX_BACKUP_DIGITS = MAX_BACKUP_LINES * DIGIT_GROUP_SIZE;
export const MAX_BACKUP_SYMBOLS = MAX_BACKUP_LINES * ALPHA36_GROUP_SIZE;

export interface LinePosition {
  lineNumber: number;
  isLast: boolean;
  hasLetters: boolean;
}

/** A PIN or one part of a split: a single line that is both first and last. */
export const SINGLE_LINE: LinePosition = { lineNumber: 1, isLast: true, hasLetters: false };

export function computeLineCheck(payload: string, position: LinePosition): string {
  if (!/^\d+$/.test(payload) || payload.length > CHECK_MULTIPLIERS.length) {
    throw new Error(`A checked line holds 1 to ${CHECK_MULTIPLIERS.length} digits.`);
  }
  let total =
    payload.length +
    position.lineNumber +
    (position.isLast ? LAST_LINE_BONUS : 0) +
    (position.hasLetters ? LETTERS_BONUS : 0);
  for (let i = 0; i < payload.length; i += 1) {
    total += Number(payload[payload.length - 1 - i]) * CHECK_MULTIPLIERS[i]!;
  }
  return String(total % 100).padStart(CHECK_LENGTH, '0');
}

export function verifyLineCheck(digitsWithCheck: string, position: LinePosition): boolean {
  const payload = digitsWithCheck.slice(0, -CHECK_LENGTH);
  if (!/^\d+$/.test(payload) || payload.length > CHECK_MULTIPLIERS.length) return false;
  return computeLineCheck(payload, position) === digitsWithCheck.slice(-CHECK_LENGTH);
}

/** Splits a backup into lines, each carrying its own two check digits. */
export function buildCheckedLines(rawDigits: string, format: BackupFormat): string[] {
  const size =
    format === 'alpha36'
      ? ALPHA36_GROUP_SIZE * 2
      : rawDigits.length <= 8
        ? 8
        : DIGIT_GROUP_SIZE;
  const chunks: string[] = [];
  for (let i = 0; i < rawDigits.length; i += size) chunks.push(rawDigits.slice(i, i + size));
  if (chunks.length > MAX_BACKUP_LINES) {
    throw new Error(
      `That is too long for one backup. The limit is ${MAX_BACKUP_DIGITS} digits, or ${MAX_BACKUP_SYMBOLS} letters and numbers.`,
    );
  }
  return chunks.map(
    (chunk, i) =>
      chunk +
      computeLineCheck(chunk, {
        lineNumber: i + 1,
        isLast: i === chunks.length - 1,
        hasLetters: format === 'alpha36',
      }),
  );
}

export interface PaperLine {
  text: string;
  digits: string;
  valid: boolean;
}

export interface PaperDecodeResult {
  ok: boolean;
  /** Only filled in when every line passes, so a doubtful code is never shown as the answer. */
  secret: string;
  format: BackupFormat;
  lines: PaperLine[];
  failedLines: number[];
}

function lineDigits(text: string): string {
  return decodeDisguisedText(text, { mode: 'dense', useCheckDigits: false }).rawDigits;
}

/** Reads a v2.1 sheet. Works out by itself whether the code contains letters. */
export function decodePaperBackup(text: string): PaperDecodeResult {
  const source = text
    .split(/\r?\n/)
    .map((l) => ({ text: l.trim(), digits: lineDigits(l) }))
    .filter((l) => l.digits.length > 0);

  const attempt = (format: BackupFormat): PaperDecodeResult => {
    const lines = source.map((l, i) => ({
      ...l,
      valid: verifyLineCheck(l.digits, {
        lineNumber: i + 1,
        isLast: i === source.length - 1,
        hasLetters: format === 'alpha36',
      }),
    }));
    const failedLines = lines.flatMap((l, i) => (l.valid ? [] : [i + 1]));
    const decoded = digitsToSecret(
      lines.map((l) => l.digits.slice(0, -CHECK_LENGTH)).join(''),
      format,
    );
    const ok = lines.length > 0 && failedLines.length === 0 && !decoded.error;
    return { ok, secret: ok ? decoded.value : '', format, lines, failedLines };
  };

  const digits = attempt('digits');
  if (digits.ok) return digits;
  const letters = attempt('alpha36');
  if (letters.ok) return letters;
  return letters.failedLines.length < digits.failedLines.length ? letters : digits;
}
