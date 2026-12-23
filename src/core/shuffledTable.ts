import { CONSONANTS, DIGIT_ORDER, type TableColumn } from './katapayadi.ts';

/**
 * A shuffled table is fully described by its table code, such as 7K2M9-QXBAX, which is printed on
 * the decoder card. The app stores nothing: the same code always gives the same table. Changing
 * anything here would make every printed table code useless.
 */
const SYMBOLS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const KEY_LENGTH = 8;
const CODE_LENGTH = KEY_LENGTH + 2;

/** Multiplies in GF(32), with x^5 + x^2 + 1. */
function multiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 0; bit < 5; bit += 1) if ((b >> bit) & 1) product ^= a << bit;
  for (let bit = 8; bit >= 5; bit -= 1) if ((product >> bit) & 1) product ^= 0b100101 << (bit - 5);
  return product;
}

/** Two check symbols (Reed-Solomon). Any one or two wrong symbols, or a swapped pair, always fail. */
function checkSymbols(key: number[]): number[] {
  let sum = 0;
  let weighted = 0;
  let power = 1;
  for (const symbol of key) {
    power = multiply(power, 2);
    sum ^= symbol;
    weighted ^= multiply(symbol, power);
  }
  return [sum, weighted];
}

const write = (symbols: number[]) => {
  const text = symbols.map((s) => SYMBOLS[s]).join('');
  return `${text.slice(0, 5)}-${text.slice(5)}`;
};

export function newTableCode(): string {
  const key = [...globalThis.crypto.getRandomValues(new Uint8Array(KEY_LENGTH))].map((n) => n % 32);
  return write([...key, ...checkSymbols(key)]);
}

/** The table code in its printed form, or null if it was not typed correctly. */
export function parseTableCode(typed: string): string | null {
  const clean = typed
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replaceAll('O', '0')
    .replace(/[IL]/g, '1');
  const symbols = [...clean].map((ch) => SYMBOLS.indexOf(ch));
  if (symbols.length !== CODE_LENGTH || symbols.includes(-1)) return null;
  const [c1, c2] = checkSymbols(symbols.slice(0, KEY_LENGTH));
  return c1 === symbols[KEY_LENGTH] && c2 === symbols[KEY_LENGTH + 1] ? write(symbols) : null;
}

interface Shuffled {
  columns: TableColumn[];
  page: number;
}
const made = new Map<string, Shuffled>();

function shuffled(tableCode: string): Shuffled {
  const code = parseTableCode(tableCode);
  if (!code) throw new Error('This is not a table code.');
  const known = made.get(code);
  if (known) return known;

  // SplitMix64, written out so that it can never change underneath printed cards.
  const mask = (1n << 64n) - 1n;
  let state = 0n;
  for (const ch of code.replace('-', '').slice(0, KEY_LENGTH)) {
    state = (state << 5n) | BigInt(SYMBOLS.indexOf(ch));
  }
  const below = (max: number): number => {
    state = (state + 0x9e3779b97f4a7c15n) & mask;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & mask;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & mask;
    return Number((z ^ (z >> 31n)) % BigInt(max));
  };
  const letters: string[] = [...CONSONANTS];
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = below(i + 1);
    [letters[i], letters[j]] = [letters[j]!, letters[i]!];
  }
  const columns = DIGIT_ORDER.map((digit, i) => {
    const [row1, row2] = letters.slice(i * 2, i * 2 + 2).sort() as [string, string];
    return { digit, row1, row2 };
  });
  const result = { columns, page: 11 + below(89) };
  made.set(code, result);
  return result;
}

export const shuffledColumns = (tableCode: string): readonly TableColumn[] => shuffled(tableCode).columns;

/** 11 to 99. Printed on the sheet and the decoder card, so people can see that they belong together. */
export const shuffledPage = (tableCode: string): number => shuffled(tableCode).page;
