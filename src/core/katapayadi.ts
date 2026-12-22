export type EncodingMode = 'dense' | 'natural';
export type InputFormat = 'digits' | 'text' | 'hex';

export interface TableColumn {
  digit: number;
  row1: string;
  row2: string;
}

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);
export const DIGIT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

const ROW_1_BASE = ['B', 'C', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'] as const;
const ROW_2_BASE = ['N', 'P', 'Q', 'R', 'S', 'T', 'V', 'W', 'X', 'Z'] as const;

export function normalizeShift(shift: number): number {
  const n = Math.trunc(shift) % 10;
  return n < 0 ? n + 10 : n;
}

/**
 * Returns the 10-column English Katapayadi table ordered 1..9, 0.
 * Shifting rotates which pair of consonants maps to each digit while preserving
 * instant pen-and-paper readability on a printed decoder card.
 */
export function getTableColumns(tableShift = 0): TableColumn[] {
  const s = normalizeShift(tableShift);
  return DIGIT_ORDER.map((digit, i) => ({
    digit,
    row1: ROW_1_BASE[(i + s) % 10]!,
    row2: ROW_2_BASE[(i + s) % 10]!,
  }));
}

export function buildConsonantMap(tableShift = 0): Record<string, string> {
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

export function wordToDigitsDense(word: string, tableShift = 0): string {
  const map = buildConsonantMap(tableShift);
  let out = '';
  for (const ch of word.toUpperCase()) {
    const d = map[ch];
    if (d !== undefined) out += d;
  }
  return out;
}

export function wordToDigitNatural(word: string, tableShift = 0): string {
  const map = buildConsonantMap(tableShift);
  for (const ch of word.toUpperCase()) {
    const d = map[ch];
    if (d !== undefined) return d;
  }
  return '';
}

export function wordToDigits(word: string, mode: EncodingMode, tableShift = 0): string {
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
  tableShift = 0,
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
 * Hand-computable Vigenere-mod-10 digit shift.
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

/**
 * Converts user secret (digits, printable ASCII text, or hex key) to pure digits.
 */
export function secretToDigits(input: string, format: InputFormat): { digits: string; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) return { digits: '' };

  if (format === 'digits') {
    const digits = trimmed.replace(/\D/g, '');
    if (!digits) return { digits: '', error: 'Enter at least one numeric digit (0–9).' };
    return { digits };
  }

  if (format === 'hex') {
    const cleanHex = trimmed.replace(/^0x/i, '').replace(/[\s:-]/g, '').toLowerCase();
    if (!/^[0-9a-f]+$/.test(cleanHex)) {
      return { digits: '', error: 'Hex keys may only contain 0–9 and A–F.' };
    }
    // Prefix with '1' so leading hex zeros are preserved losslessly!
    const decimal = BigInt(`0x1${cleanHex}`).toString(10);
    return { digits: decimal };
  }

  // Printable ASCII text -> 2 digits per char (charCode - 32 => 00..94)
  let digits = '';
  for (const ch of trimmed) {
    const code = ch.charCodeAt(0);
    if (code < 32 || code > 126) {
      return {
        digits: '',
        error: `Character "${ch}" is outside standard printable ASCII (32–126).`,
      };
    }
    digits += String(code - 32).padStart(2, '0');
  }
  return { digits };
}

export function digitsToSecret(digits: string, format: InputFormat): { value: string; error?: string } {
  if (!digits) return { value: '' };

  if (format === 'digits') {
    return { value: digits };
  }

  if (format === 'hex') {
    try {
      const hexWithPrefix = BigInt(digits).toString(16);
      if (!hexWithPrefix.startsWith('1') || hexWithPrefix.length < 2) {
        return { value: '', error: 'Decoded digits do not represent a valid hex key.' };
      }
      return { value: hexWithPrefix.slice(1) };
    } catch {
      return { value: '', error: 'Could not convert decoded digits to hex.' };
    }
  }

  if (digits.length % 2 !== 0) {
    return { value: '', error: 'Decoded ASCII digit count must be even (2 digits per character).' };
  }
  let text = '';
  for (let i = 0; i < digits.length; i += 2) {
    const offset = Number(digits.slice(i, i + 2));
    if (offset > 94) {
      return { value: '', error: `Invalid ASCII offset "${digits.slice(i, i + 2)}" (max 94).` };
    }
    text += String.fromCharCode(offset + 32);
  }
  return { value: text };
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
  tableShift?: number;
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
 * Decodes disguised text back to digits, validating either per-line check digits
 * (Natural mode) or overall Luhn check digit (Dense mode), then reversing any personal key.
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

  const lineResults: LineDecodeResult[] = [];
  const failedLines: number[] = [];

  for (let idx = 0; idx < lines.length; idx += 1) {
    const lineText = lines[idx]!;
    const words = extractWordsFromLine(lineText);
    const rawLineDigits = words.map((w) => wordToDigits(w, mode, tableShift)).join('');

    if (!rawLineDigits) continue;

    if (useCheckDigits && perLineCheck) {
      const valid = verifyLuhn(rawLineDigits);
      if (!valid) failedLines.push(idx + 1);
      lineResults.push({
        lineNumber: idx + 1,
        text: lineText,
        rawDigits: rawLineDigits,
        payloadDigits: rawLineDigits.slice(0, -1),
        checkValid: valid,
      });
    } else {
      lineResults.push({
        lineNumber: idx + 1,
        text: lineText,
        rawDigits: rawLineDigits,
        payloadDigits: rawLineDigits,
        checkValid: null,
      });
    }
  }

  const allRawDigits = lineResults.map((l) => l.rawDigits).join('');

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

  if (useCheckDigits && perLineCheck) {
    const combinedPayload = lineResults.map((l) => l.payloadDigits).join('');
    const secretDigits = applyDigitKey(combinedPayload, keyDigits, 'decode');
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

  if (useCheckDigits) {
    const valid = verifyLuhn(allRawDigits);
    const payload = allRawDigits.slice(0, -1);
    const secretDigits = applyDigitKey(payload, keyDigits, 'decode');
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

  const secretDigits = applyDigitKey(allRawDigits, keyDigits, 'decode');
  return {
    ok: true,
    rawDigits: allRawDigits,
    encodedPayloadDigits: allRawDigits,
    secretDigits,
    checkValid: null,
    lineResults,
    failedLines: [],
  };
}
