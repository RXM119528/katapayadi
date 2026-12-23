export type EncodingMode = 'dense' | 'natural';
export type BackupFormat = 'digits' | 'alpha36';

export interface TableColumn {
  digit: number;
  row1: string;
  row2: string;
}

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);
export const DIGIT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

const ROW_1_BASE = ['B', 'C', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'] as const;
const ROW_2_BASE = ['N', 'P', 'Q', 'R', 'S', 'T', 'V', 'W', 'X', 'Z'] as const;

export const CONSONANTS = [...ROW_1_BASE, ...ROW_2_BASE] as const;

export const ALPHA36_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const ALPHA36_GROUP_SIZE = 5; // 5 symbols = 10 digits per line, before check digits
export const DIGIT_GROUP_SIZE = 6; // 6 digits per line for long numeric backups, before check digits

export function normalizeShift(shift: number): number {
  const n = Math.trunc(shift) % 10;
  return n < 0 ? n + 10 : n;
}

/** How far the letters of the standard table moved, or the columns of a shuffled table. */
export type TableLetters = number | readonly TableColumn[];

export function getTableColumns(tableShift: TableLetters = 0): readonly TableColumn[] {
  if (typeof tableShift !== 'number') return tableShift;
  const s = normalizeShift(tableShift);
  return DIGIT_ORDER.map((digit, i) => ({
    digit,
    row1: ROW_1_BASE[(i + s) % 10]!,
    row2: ROW_2_BASE[(i + s) % 10]!,
  }));
}

export function buildConsonantMap(tableShift: TableLetters = 0): Record<string, string> {
  const cols = getTableColumns(tableShift);
  const map: Record<string, string> = {};
  for (const col of cols) {
    map[col.row1] = String(col.digit);
    map[col.row2] = String(col.digit);
  }
  return map;
}

export function isConsonant(ch: string): boolean {
  const upper = ch.toUpperCase();
  return upper >= 'A' && upper <= 'Z' && !VOWELS.has(upper);
}

export function wordToDigitsDense(word: string, tableShift: TableLetters = 0): string {
  const map = buildConsonantMap(tableShift);
  let out = '';
  for (const ch of word.toUpperCase()) {
    const d = map[ch];
    if (d !== undefined) out += d;
  }
  return out;
}

export function wordToDigitNatural(word: string, tableShift: TableLetters = 0): string {
  const map = buildConsonantMap(tableShift);
  for (const ch of word.toUpperCase()) {
    const d = map[ch];
    if (d !== undefined) return d;
  }
  return '';
}

export function wordToDigits(word: string, mode: EncodingMode, tableShift: TableLetters = 0): string {
  return mode === 'dense'
    ? wordToDigitsDense(word, tableShift)
    : wordToDigitNatural(word, tableShift);
}

export interface LetterAnnotation {
  char: string;
  role: 'digit' | 'vowel' | 'ignored';
  digit?: string;
}

export function annotateWord(
  word: string,
  mode: EncodingMode,
  tableShift: TableLetters = 0,
): LetterAnnotation[] {
  const map = buildConsonantMap(tableShift);
  const out: LetterAnnotation[] = [];
  let tookFirst = false;

  for (const ch of word) {
    const upper = ch.toUpperCase();
    if (upper >= 'A' && upper <= 'Z') {
      if (VOWELS.has(upper)) {
        out.push({ char: ch, role: 'vowel' });
      } else {
        const digit = map[upper];
        if (mode === 'dense' || !tookFirst) {
          tookFirst = true;
          out.push({ char: ch, role: 'digit', digit });
        } else {
          out.push({ char: ch, role: 'ignored' });
        }
      }
    } else {
      out.push({ char: ch, role: 'ignored' });
    }
  }
  return out;
}

/**
 * Standard Luhn (Mod-10) check digit: catches 100% of single-digit mistakes
 * and nearly all adjacent digit transpositions on paper.
 */
export function computeLuhnCheckDigit(digits: string): string {
  let sum = 0;
  let shouldDouble = true;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (Number.isNaN(d)) continue;
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return String((10 - (sum % 10)) % 10);
}

export function verifyLuhn(digitsWithCheck: string): boolean {
  if (digitsWithCheck.length < 2 || !/^\d+$/.test(digitsWithCheck)) return false;
  const payload = digitsWithCheck.slice(0, -1);
  const check = digitsWithCheck.slice(-1);
  return computeLuhnCheckDigit(payload) === check;
}

/**
 * Hand-computable Vigenere-mod-10 digit shift (Playground puzzle only).
 * Encode: (d + k) mod 10. Decode: (d - k + 10) mod 10.
 */
export function applyDigitKey(
  digits: string,
  keyDigits: string,
  direction: 'encode' | 'decode',
): string {
  const cleanKey = keyDigits.replace(/\D/g, '');
  if (!cleanKey) return digits;
  let out = '';
  for (let i = 0; i < digits.length; i += 1) {
    const d = Number(digits[i]);
    const k = Number(cleanKey[i % cleanKey.length]);
    const shifted = direction === 'encode' ? (d + k) % 10 : (d - k + 10) % 10;
    out += String(shifted);
  }
  return out;
}

export interface SecretEncodeResult {
  digits: string;
  normalizedInput: string;
  notice?: string;
  error?: string;
}

/**
 * Strict converter that NEVER silently drops unsupported characters (D2 Finding #1 fix).
 * - digits: allows 0-9 plus spaces/dashes (dropped with visible notice); refuses letters/symbols.
 * - alpha36: allows 0-9 and UPPERCASE A-Z (00..35) plus spaces/dashes (dropped with notice);
 *   strictly refuses lowercase and other symbols per D2 consensus.
 */
export function secretToDigits(input: string, format: BackupFormat): SecretEncodeResult {
  const trimmed = input.trim();
  if (!trimmed) return { digits: '', normalizedInput: '' };

  if (format === 'digits') {
    const hasSeparators = /[\s-]/.test(trimmed);
    const stripped = trimmed.replace(/[\s-]/g, '');
    const badMatch = stripped.match(/[^0-9]/);
    if (badMatch) {
      return {
        digits: '',
        normalizedInput: '',
        error: `Unsupported character "${badMatch[0]}" in Digits mode. Only 0–9 (plus spaces/dashes) are allowed — use Alphanumeric (0–9, A–Z) for recovery keys with letters.`,
      };
    }
    if (!stripped) {
      return { digits: '', normalizedInput: '', error: 'Enter at least one numeric digit (0–9).' };
    }
    return {
      digits: stripped,
      normalizedInput: stripped,
      notice: hasSeparators ? 'Spaces and dashes were removed before encoding.' : undefined,
    };
  }

  const hasSeparators = /[\s-]/.test(trimmed);
  const stripped = trimmed.replace(/[\s-]/g, '');
  if (!stripped) {
    return { digits: '', normalizedInput: '', error: 'Enter at least one character (0–9, A–Z).' };
  }
  const lowerMatch = stripped.match(/[a-z]/);
  if (lowerMatch) {
    return {
      digits: '',
      normalizedInput: '',
      error: `Lowercase "${lowerMatch[0]}" is not supported in 36-Symbol Alphanumeric mode. Use UPPERCASE A–Z and 0–9 only (dashes/spaces are allowed).`,
    };
  }
  const badMatch = stripped.match(/[^0-9A-Z]/);
  if (badMatch) {
    return {
      digits: '',
      normalizedInput: '',
      error: `Unsupported character "${badMatch[0]}" in 36-Symbol Alphanumeric mode. Only 0–9 and uppercase A–Z are supported.`,
    };
  }
  let digits = '';
  for (const ch of stripped) {
    const idx = ALPHA36_CHARS.indexOf(ch);
    digits += String(idx).padStart(2, '0');
  }
  return {
    digits,
    normalizedInput: stripped,
    notice: hasSeparators ? 'Dashes and spaces were dropped (will not appear when decoded).' : undefined,
  };
}

export function digitsToSecret(digits: string, format: BackupFormat): { value: string; error?: string } {
  if (!digits) return { value: '' };

  if (format === 'digits') {
    return { value: digits };
  }

  if (digits.length % 2 !== 0) {
    return {
      value: '',
      error: 'Decoded 36-symbol digit count must be even (2 digits per character).',
    };
  }
  let out = '';
  for (let i = 0; i < digits.length; i += 2) {
    const pair = digits.slice(i, i + 2);
    const val = Number(pair);
    if (Number.isNaN(val) || val > 35) {
      return {
        value: '',
        error: `Invalid 36-symbol pair "${pair}" (valid range is 00–35). Check for a transcription typo.`,
      };
    }
    out += ALPHA36_CHARS[val]!;
  }
  return { value: out };
}

export interface LineDecodeResult {
  lineNumber: number;
  text: string;
  rawDigits: string;
  payloadDigits: string;
  checkValid: boolean | null;
}

export interface DecodeResult {
  ok: boolean;
  rawDigits: string;
  encodedPayloadDigits: string;
  secretDigits: string;
  checkValid: boolean | null;
  lineResults: LineDecodeResult[];
  failedLines: number[];
}

export interface DecodeOptions {
  mode: EncodingMode;
  tableShift?: TableLetters;
  keyDigits?: string;
  useCheckDigits?: boolean;
  perLineCheck?: boolean;
}

export function extractWordsFromLine(line: string): string[] {
  return line
    .split(/[^A-Za-z']+/)
    .map((w) => w.replace(/'/g, '').trim())
    .filter((w) => w.length > 0);
}

/**
 * A custom word must be one plain word: spaces, hyphens and accents split it in two when
 * the note is read back, which adds an extra digit in Natural mode.
 */
export function isSinglePlainWord(word: string): boolean {
  return /^[A-Za-z]+(?:'[A-Za-z]+)*$/.test(word);
}

/**
 * Decodes disguised text back to digits. The optional check digits and key are the
 * Playground's; printed sheets carry their own checks, see paperFormat.ts.
 */
export function decodeDisguisedText(text: string, options: DecodeOptions): DecodeResult {
  const {
    mode,
    tableShift = 0,
    keyDigits = '',
    useCheckDigits = true,
    perLineCheck = mode === 'natural',
  } = options;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const rawLineDigitsList: { lineNumber: number; text: string; rawDigits: string }[] = [];
  for (let idx = 0; idx < lines.length; idx += 1) {
    const lineText = lines[idx]!;
    const words = extractWordsFromLine(lineText);
    const rawLineDigits = words.map((w) => wordToDigits(w, mode, tableShift)).join('');
    if (rawLineDigits) {
      rawLineDigitsList.push({ lineNumber: idx + 1, text: lineText, rawDigits: rawLineDigits });
    }
  }

  const allRawDigits = rawLineDigitsList.map((l) => l.rawDigits).join('');
  if (!allRawDigits) {
    return {
      ok: false,
      rawDigits: '',
      encodedPayloadDigits: '',
      secretDigits: '',
      checkValid: null,
      lineResults: [],
      failedLines: [],
    };
  }

  // The check digit is computed before the puzzle key, so undo the key first.
  const cleanKey = keyDigits.replace(/\D/g, '');

  let keyCursor = 0;
  const lineResults: LineDecodeResult[] = [];
  const failedLines: number[] = [];

  for (const entry of rawLineDigitsList) {
    let working = entry.rawDigits;
    if (cleanKey) {
      let unshifted = '';
      for (let i = 0; i < working.length; i += 1) {
        const d = Number(working[i]);
        const k = Number(cleanKey[(keyCursor + i) % cleanKey.length]);
        unshifted += String((d - k + 10) % 10);
      }
      keyCursor += working.length;
      working = unshifted;
    }

    if (useCheckDigits && perLineCheck) {
      const valid = verifyLuhn(working);
      if (!valid) failedLines.push(entry.lineNumber);
      lineResults.push({
        lineNumber: entry.lineNumber,
        text: entry.text,
        rawDigits: entry.rawDigits,
        payloadDigits: working.slice(0, -1),
        checkValid: valid,
      });
    } else {
      lineResults.push({
        lineNumber: entry.lineNumber,
        text: entry.text,
        rawDigits: entry.rawDigits,
        payloadDigits: working,
        checkValid: null,
      });
    }
  }

  if (useCheckDigits && perLineCheck) {
    const combinedPayload = lineResults.map((l) => l.payloadDigits).join('');
    const secretDigits = combinedPayload;
    const allValid = failedLines.length === 0;
    return {
      ok: allValid,
      rawDigits: allRawDigits,
      encodedPayloadDigits: combinedPayload,
      secretDigits,
      checkValid: allValid,
      lineResults,
      failedLines,
    };
  }

  const combinedWorking = lineResults.map((l) => l.payloadDigits).join('');
  if (useCheckDigits) {
    const valid = verifyLuhn(combinedWorking);
    const payload = combinedWorking.slice(0, -1);
    const secretDigits = payload;
    return {
      ok: valid,
      rawDigits: allRawDigits,
      encodedPayloadDigits: payload,
      secretDigits,
      checkValid: valid,
      lineResults,
      failedLines: valid ? [] : [1],
    };
  }

  const secretDigits = combinedWorking;
  return {
    ok: true,
    rawDigits: allRawDigits,
    encodedPayloadDigits: combinedWorking,
    secretDigits,
    checkValid: null,
    lineResults,
    failedLines: [],
  };
}
