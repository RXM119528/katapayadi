import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { solveDigitBookBackup, solveDisguise, THEMES } from '../src/core/dictionary.ts';
import {
  computeLuhnCheckDigit,
  decodeDisguisedText,
  isSinglePlainWord,
  secretToDigits,
  verifyLuhn,
  wordToDigitsDense,
} from '../src/core/katapayadi.ts';
import { pageMark, STANDARD_TABLE, TABLES, tableLetters } from '../src/core/tables.ts';
import { newTableCode, parseTableCode, shuffledColumns, shuffledPage } from '../src/core/shuffledTable.ts';
import { NO_ANSWER, tableFromAnswer } from '../src/components/TablePicker.tsx';
import { decodeSadratnamalaPi } from '../src/core/sanskritPi.ts';
import {
  buildCheckedLines,
  computeLineCheck,
  decodePaperBackup,
  SINGLE_LINE,
  verifyLineCheck,
} from '../src/core/paperFormat.ts';
import { checkCode, parseTypedPaper, printedDate, readsBackAs, readTwoCards, readTypedPaper, toCardDrafts, typedPage } from '../src/core/readPaper.ts';
import { createSplit2of3, MAX_SPLIT_DIGITS, recoverFromTwoCards, type HolderBundle } from '../src/core/split2of3.ts';

describe('Katapayadi v2.0 core cipher & strict validation (D2)', () => {
  it('maps English consonants accurately using the 2-row table', () => {
    expect(wordToDigitsDense('Fun house')).toBe('4165');
    expect(wordToDigitsDense('Peak line')).toBe('2891');
    expect(wordToDigitsDense('Bananas, Ripe, Tea, Ham')).toBe('111542660');
  });

  it('refuses unsupported characters instead of silently dropping them (Finding #1)', () => {
    const badDigits = secretToDigits('A3-7KQ9XZ-M2P', 'digits');
    expect(badDigits.error).toBeDefined();
    expect(badDigits.digits).toBe('');

    const spacedDigits = secretToDigits('4829-1037', 'digits');
    expect(spacedDigits.error).toBeUndefined();
    expect(spacedDigits.digits).toBe('48291037');
    expect(spacedDigits.notice).toContain('removed');

    const badLowerAlpha = secretToDigits('A3k9X', 'alpha36');
    expect(badLowerAlpha.error).toContain('Lowercase');

    const badSymbolAlpha = secretToDigits('A3K9X!', 'alpha36');
    expect(badSymbolAlpha.error).toContain('Unsupported');
  });

  it('round-trips 36-symbol alphanumeric keys (0-9, A-Z -> 00-35) with checked lines of 5 characters', () => {
    const onePasswordSample = 'A3-7KQ9XZ-M2P7Q-8R4T1-W6N5B';
    const enc = secretToDigits(onePasswordSample, 'alpha36');
    expect(enc.error).toBeUndefined();
    expect(enc.normalizedInput).toBe('A37KQ9XZM2P7Q8R4T1W6N5B');
    expect(enc.notice).toContain('Dashes');

    const backup = solveDigitBookBackup(enc.digits, 'alpha36', 'recipe', 77);
    expect(backup.lineTexts.length).toBe(5); // 23 chars -> 5 groups of up to 5 chars

    const decoded = decodePaperBackup(backup.plainText);
    expect(decoded.ok).toBe(true);
    expect(decoded.format).toBe('alpha36');
    expect(decoded.secret).toBe('A37KQ9XZM2P7Q8R4T1W6N5B');

    // Corrupt line 3 -> pinpoints line 3 and shows no code
    const lines = backup.plainText.split('\n');
    lines[2] = `Zebra ${lines[2]}`;
    const corrupted = decodePaperBackup(lines.join('\n'));
    expect(corrupted.ok).toBe(false);
    expect(corrupted.secret).toBe('');
    expect(corrupted.failedLines).toEqual([3]);
  });

  it('computes and verifies Luhn Mod-10 check digits', () => {
    const check = computeLuhnCheckDigit('2891');
    expect(check).toBe('0');
    expect(verifyLuhn('28910')).toBe(true);
    expect(verifyLuhn('28920')).toBe(false);
    expect(verifyLuhn('29810')).toBe(false);
  });

  it('reads Playground notes in every theme, mode, table shift and key', () => {
    const secret = '01234567894165';
    const key = '314';

    for (const theme of THEMES) {
      for (const mode of ['dense', 'natural'] as const) {
        for (let shift = 0; shift <= 9; shift += 1) {
          const solution = solveDisguise({
            digits: secret,
            mode,
            theme: theme.id,
            tableShift: shift,
            keyDigits: key,
            useCheckDigits: true,
            seed: 100 + shift,
          });

          const decoded = decodeDisguisedText(solution.plainText, {
            mode,
            tableShift: shift,
            keyDigits: key,
            useCheckDigits: true,
            perLineCheck: mode === 'natural',
          });

          expect(decoded.ok).toBe(true);
          expect(decoded.checkValid).toBe(true);
          expect(decoded.secretDigits).toBe(secret);
        }
      }
    }
  });

  it('decodes the authentic Kerala School Sadratnamala Sanskrit verse to exact pi (17 decimals)', () => {
    const pi = decodeSadratnamalaPi();
    expect(pi.forwardDigits).toBe('423979853562951413');
    expect(pi.formattedPi).toBe('3.14159265358979324');
  });
});

describe('paper format v2.1: mistakes on paper never give a wrong code', () => {
  const digits48 = '123456789012345678901234567890123456789012345678';
  const lettersKey = 'A3K9XM2P7QZZ814B0';
  const sheets = [
    { secret: digits48, format: 'digits' as const },
    { secret: '987654321', format: 'digits' as const },
    { secret: '111111111111111111', format: 'digits' as const },
    { secret: lettersKey, format: 'alpha36' as const },
  ].map(({ secret, format }) => ({
    secret,
    lines: solveDigitBookBackup(secretToDigits(secret, format).digits, format, 'recipe', 5).lineTexts,
  }));

  it('matches the worked example on the Decoder Card', () => {
    expect(computeLineCheck('2891', SINGLE_LINE)).toBe('57');
  });

  it('reads correct sheets, with or without printed line numbers', () => {
    for (const { secret, lines } of sheets) {
      expect(decodePaperBackup(lines.join('\n')).secret).toBe(secret);
      expect(decodePaperBackup(lines.map((l, i) => `${i + 1}. ${l}`).join('\n')).secret).toBe(secret);
    }
    expect(decodePaperBackup(solveDigitBookBackup('7351', 'digits', 'grocery').plainText).secret).toBe('7351');
  });

  it('always notices any lost line and any two swapped lines', () => {
    for (const { lines } of sheets) {
      for (let i = 0; i < lines.length; i += 1) {
        expect(decodePaperBackup(lines.filter((_, k) => k !== i).join('\n')).ok).toBe(false);
        for (let j = i + 1; j < lines.length; j += 1) {
          const swapped = [...lines];
          [swapped[i], swapped[j]] = [swapped[j]!, swapped[i]!];
          expect(decodePaperBackup(swapped.join('\n')).ok).toBe(false);
        }
      }
    }
  });

  it('always notices one wrong digit, two swapped neighbours and lost leading zeros', () => {
    for (const payload of ['0042', '7351', '90817263', '0000', '1234567890123456']) {
      const good = payload + computeLineCheck(payload, SINGLE_LINE);
      for (let i = 0; i < payload.length; i += 1) {
        for (let d = 0; d < 10; d += 1) {
          const wrong = payload.slice(0, i) + d + payload.slice(i + 1);
          if (wrong !== payload) {
            expect(computeLineCheck(wrong, SINGLE_LINE)).not.toBe(good.slice(-2));
          }
        }
        const a = payload[i];
        const b = payload[i + 1];
        if (b !== undefined && a !== b) {
          const wrong = payload.slice(0, i) + b + a + payload.slice(i + 2);
          expect(computeLineCheck(wrong, SINGLE_LINE)).not.toBe(good.slice(-2));
        }
      }
      for (let k = 1; k < payload.length && /^0+$/.test(payload.slice(0, k)); k += 1) {
        expect(computeLineCheck(payload.slice(k), SINGLE_LINE)).not.toBe(good.slice(-2));
      }
    }
  });

  it('refuses backups with more lines than the check can tell apart', () => {
    expect(() => buildCheckedLines('1'.repeat(120), 'digits')).not.toThrow();
    expect(() => buildCheckedLines('1'.repeat(121), 'digits')).toThrow(/too long/);
  });

  it('accepts only one plain word as a custom word', () => {
    expect(isSinglePlainWord('cake')).toBe(true);
    expect(isSinglePlainWord("baker's")).toBe(true);
    for (const bad of ['cake shop', 'ice-cream', 'café', 'tea2', '', "'"]) {
      expect(isSinglePlainWord(bad)).toBe(false);
    }
  });
});

/** What a person types from one printed card. */
const typed = (h: HolderBundle) => ({
  setNumber: h.setNumber,
  sections: [h.parts[0].disguisedText, h.parts[1].disguisedText] as [string, string],
});

describe('2-of-3 hand-computable replicated mod-10 split (D4)', () => {
  it('recovers the exact secret from all 3 holder pairs with identical shared words', () => {
    const samples = ['507', '2891', '0000', '849201', '48291037', '1234567890123456'];
    for (const secret of samples) {
      const split = createSplit2of3(secret);
      const [h1, h2, h3] = split.holders;

      // Verify identical shared text on both holders carrying each part
      expect(h1.parts[1].disguisedText).toBe(h2.parts[0].disguisedText); // Part B
      expect(h2.parts[1].disguisedText).toBe(h3.parts[0].disguisedText); // Part C
      expect(h3.parts[1].disguisedText).toBe(h1.parts[0].disguisedText); // Part A

      for (const [x, y] of [
        [h1, h2],
        [h2, h3],
        [h3, h1],
      ] as const) {
        expect(recoverFromTwoCards(typed(x), typed(y))).toEqual({ ok: true, secret });
      }
    }
  });

  it('enforces numeric-only and <= 16 digit cap', () => {
    expect(() => createSplit2of3('12345678901234567')).toThrow(/16 digits/);
    expect(() => createSplit2of3('A123')).toThrow(/numeric/);
  });

  it('catches holders mixed from two different print runs', () => {
    const run1 = createSplit2of3('849201');
    let run2 = createSplit2of3('849201');
    while (run1.setNumber === run2.setNumber || run1.parts.B.digits === run2.parts.B.digits) {
      run2 = createSplit2of3('849201');
    }
    const [card, other] = [typed(run1.holders[0]), typed(run2.holders[1])];
    expect(recoverFromTwoCards(card, other)).toMatchObject({
      ok: false,
      error: expect.stringContaining('do not belong together'),
    });

    // Even if someone copies the wrong number, the lists still give it away.
    const relabelled = { ...other, setNumber: run1.setNumber };
    expect(recoverFromTwoCards(card, relabelled).ok).toBe(false);
  });

  it('accepts the lists of a card in either order, and never the same card twice', () => {
    const flip = (c: ReturnType<typeof typed>) => ({
      ...c,
      sections: [c.sections[1], c.sections[0]] as [string, string],
    });
    for (let n = 0; n < 60; n += 1) {
      const secret = String(1000 + n * 37);
      const [h1, h2] = createSplit2of3(secret).holders.map(typed) as [ReturnType<typeof typed>, ReturnType<typeof typed>];
      expect(recoverFromTwoCards(flip(h1), h2)).toEqual({ ok: true, secret });
      expect(recoverFromTwoCards(h1, flip(h2))).toEqual({ ok: true, secret });
      expect(recoverFromTwoCards(h1, h1).ok).toBe(false);
      expect(recoverFromTwoCards(h1, flip(h1)).ok).toBe(false);
    }
  });
});

describe('typing a code to save', () => {
  it('tells numbers and letters apart by itself', () => {
    expect(checkCode('4829-1037')).toMatchObject({ status: 'ok', code: '48291037', format: 'digits', canSplit: true });
    expect(checkCode('A3K9X-M2P7Q')).toMatchObject({ status: 'ok', code: 'A3K9XM2P7Q', format: 'alpha36', canSplit: false });
    expect(checkCode('42')).toMatchObject({ status: 'ok', canSplit: false });
    expect(checkCode('1'.repeat(MAX_SPLIT_DIGITS + 1))).toMatchObject({ status: 'ok', canSplit: false });
  });

  it('never changes small letters or drops symbols without asking', () => {
    expect(checkCode('a3k9')).toEqual({ status: 'small-letters', capitals: 'A3K9' });
    for (const bad of ['12#4', 'Pass!', 'é12', '１２']) expect(checkCode(bad).status).toBe('refused');
    expect(checkCode('1'.repeat(121)).status).toBe('refused');
    expect(checkCode('A'.repeat(101)).status).toBe('refused');
    expect(checkCode(' - ').status).toBe('empty');
  });
});

describe('checking on screen before printing', () => {
  it('accepts only words that give exactly this code back', () => {
    const { lineTexts } = solveDigitBookBackup('48291037', 'digits', 'travel', 9);
    expect(readsBackAs('48291037', { lines: lineTexts })).toBe(true);
    expect(readsBackAs('48291038', { lines: lineTexts })).toBe(false);
    const { holders } = createSplit2of3('849201');
    expect(readsBackAs('849201', { cards: holders })).toBe(true);
    expect(readsBackAs('849202', { cards: holders })).toBe(false);
    const mixed = [holders[0], holders[1], createSplit2of3('849201').holders[2]];
    expect(readsBackAs('849201', { cards: mixed })).toBe(false);
  });
});

describe('choosing one of the ten tables', () => {
  const codesOf = (text: string, table: number) => {
    const r = readTypedPaper(text, table);
    return r.kind === 'lists' ? r.lists.map((l) => l.result.secret) : [r.kind];
  };

  it('makes every line fail when it is read with the wrong table', () => {
    // Straight on the digits, for every length a line can have.
    const surprises: string[] = [];
    for (let length = 1; length <= 16; length += 1) {
      for (let n = 0; n < 60; n += 1) {
        const payload = Array.from({ length }, (_, i) => (n * 7 + i * i * 3 + (n >> 2)) % 10).join('');
        for (const table of TABLES) {
          const line = payload + computeLineCheck(payload, { ...SINGLE_LINE, table });
          for (const other of TABLES) {
            const seen = [...line].map((d) => (Number(d) + table - other + 10) % 10).join('');
            const passes = verifyLineCheck(seen, { ...SINGLE_LINE, table: other });
            if (passes !== (table === other)) surprises.push(`${payload}: ${table} as ${other}`);
          }
        }
      }
    }
    expect(surprises).toEqual([]);
  });

  it('gives no code for a real sheet with the wrong page number, and asks about the right one', () => {
    const pins = Array.from({ length: 120 }, (_, i) => String(i * 83).padStart(4, '0'));
    const more = ['7', '757', '35109', '3315924', '48291037', '123456789012', 'A3K9XM2P7Q', 'Z'];
    for (const [n, code] of [...pins, ...more].entries()) {
      const format = /^\d+$/.test(code) ? 'digits' : 'alpha36';
      const table = TABLES[n % 10]!;
      const { digits } = secretToDigits(code, format);
      const { lineTexts } = solveDigitBookBackup(digits, format, THEMES[n % 4]!.id, n, table);
      expect(readsBackAs(code, { lines: lineTexts }, table)).toBe(true);
      for (const other of TABLES) {
        if (other === table) continue;
        expect(readTypedPaper(lineTexts.join('\n'), other)).toMatchObject({ fits: [table] });
        expect(codesOf(lineTexts.join('\n'), other).join('')).toBe('');
      }
    }
  });

  it('reads split cards only with their own table', () => {
    for (const table of TABLES) {
      const { holders } = createSplit2of3('849201', table);
      expect(readsBackAs('849201', { cards: holders }, table)).toBe(true);
      const cards = [typed(holders[0]), typed(holders[2])] as Parameters<typeof readTwoCards>[0];
      for (const other of TABLES) {
        if (other === table) continue;
        expect(readTwoCards(cards, other)).toMatchObject({ result: { ok: false }, fits: [table] });
      }
    }
  });

  it('finds the page number in typed text, and the paper beats the screen', () => {
    expect(pageMark(1)).toBe('');
    expect(typedPage('Notes & Lists\nWeekend Market List\n1. Cake, Lean, Guava')).toBeNull();
    for (const table of [2, 10]) {
      const { lineTexts } = solveDigitBookBackup('48291037', 'digits', 'grocery', 4, table);
      const text = [`Notes & Lists ${pageMark(table)}`, 'Weekend Market List', ...lineTexts].join('\n');
      expect(typedPage(text)).toBe(table);
      expect(codesOf(text, table)).toEqual(['48291037']);
      const { holders } = createSplit2of3('849201', table);
      for (const top of [`Notes & Lists ${pageMark(table)} No. ${holders[0].setNumber}`, `No. ${holders[0].setNumber}\n${pageMark(table)}`]) {
        const card = `${top}\nWeekend Market List\n${holders[0].parts[0].disguisedText}`;
        expect(typedPage(card)).toBe(table);
        expect(toCardDrafts(card)[0].setNumber).toBe(holders[0].setNumber);
      }
    }
  });

  it('matches the pencil rule on the decoder card for paper with another page number', () => {
    for (const card of TABLES) {
      for (const page of TABLES) {
        const written = wordToDigitsDense('Peakline Guava', tableLetters(page));
        const withThisCard = wordToDigitsDense('Peakline Guava', tableLetters(card));
        const corrected = [...withThisCard].map((d) => (Number(d) - (page - card) + 20) % 10).join('');
        expect(corrected).toBe(written);
      }
    }
  });
});

describe('shuffled tables', () => {
  const symbols = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

  it('always makes the same table from the same table code', () => {
    // Printed decoder cards depend on this. If this test fails, do not change the expected values.
    const table = shuffledColumns('7K2M9-QXBAX').map((c) => `${c.digit}${c.row1}${c.row2}`).join(' ');
    expect(`${table} page ${shuffledPage('7K2M9-QXBAX')}`).toMatchInlineSnapshot(`"1SV 2FL 3CJ 4DK 5MX 6HP 7BZ 8NW 9RT 0GQ page 39"`);
  });

  it('puts every consonant in the table once, two for each digit', () => {
    const pages = new Set<number>();
    for (let n = 0; n < 500; n += 1) {
      const code = newTableCode();
      const columns = shuffledColumns(code);
      expect(columns.map((c) => c.digit).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(columns.flatMap((c) => [c.row1, c.row2]).sort().join('')).toBe('BCDFGHJKLMNPQRSTVWXZ');
      pages.add(shuffledPage(code));
    }
    expect(Math.min(...pages)).toBeGreaterThanOrEqual(11);
    expect(Math.max(...pages)).toBeLessThanOrEqual(99);
  });

  it('refuses every table code with one or two wrong characters or a swapped pair', () => {
    const code = newTableCode();
    expect(parseTableCode(code.toLowerCase().replace('-', ' '))).toBe(code);
    const plain = code.replace('-', '');
    const swap = (text: string, i: number, ch: string) => text.slice(0, i) + ch + text.slice(i + 1);
    let accepted = 0;
    for (let i = 0; i < plain.length; i += 1) {
      for (const x of symbols) {
        if (x === plain[i]) continue;
        const one = swap(plain, i, x);
        if (parseTableCode(one)) accepted += 1;
        for (let j = i + 1; j < plain.length; j += 1) {
          for (const y of symbols) if (y !== plain[j] && parseTableCode(swap(one, j, y))) accepted += 1;
        }
      }
      if (plain[i + 1] && plain[i + 1] !== plain[i]) {
        const swapped = swap(swap(plain, i, plain[i + 1]!), i + 1, plain[i]!);
        if (parseTableCode(swapped)) accepted += 1;
      }
    }
    expect(accepted).toBe(0);
    for (const bad of ['', plain.slice(1), `${plain}0`, plain.replace(/.$/, 'U')]) {
      expect(parseTableCode(bad)).toBeNull();
    }
  });

  it('reads sheets and split cards back with their own table', () => {
    for (let n = 0; n < 150; n += 1) {
      const table = newTableCode();
      const code = ['0', '4829', '35109', '123456789012', 'A3K9XM2P7Q'][n % 5]!;
      const format = /^\d+$/.test(code) ? 'digits' : 'alpha36';
      const { digits } = secretToDigits(code, format);
      const { lineTexts } = solveDigitBookBackup(digits, format, THEMES[n % 4]!.id, n, table);
      expect(readsBackAs(code, { lines: lineTexts }, table)).toBe(true);
      expect(readsBackAs('849201', { cards: createSplit2of3('849201', table).holders }, table)).toBe(true);
      const page = `Notes & Lists\n${pageMark(table)}\n${lineTexts.join('\n')}`;
      expect(typedPage(page)).toBe(shuffledPage(table));
    }
  });

  it('needs the table code that belongs to the page number, and never guesses', () => {
    const table = newTableCode();
    const page = String(shuffledPage(table));
    const other = Number(page) === 11 ? '12' : '11';
    const yes = { ...NO_ANSWER, hasPage: true, page };
    expect(tableFromAnswer({ ...yes, tableCode: table.toLowerCase() })).toEqual({ table });
    expect(tableFromAnswer({ ...yes, page: other, tableCode: table })).toHaveProperty('problem');
    expect(tableFromAnswer({ ...yes, tableCode: table.slice(1) })).toHaveProperty('problem');
    expect(tableFromAnswer(yes)).toHaveProperty('problem');
    expect(tableFromAnswer(NO_ANSWER)).toHaveProperty('problem');
    expect(tableFromAnswer({ ...yes, page: '' })).toHaveProperty('problem');
    expect(tableFromAnswer({ ...NO_ANSWER, hasPage: false })).toEqual({ table: STANDARD_TABLE });
    expect(tableFromAnswer({ ...yes, page: '7' })).toEqual({ table: 7 });
  });
});

describe('typing words from paper', () => {
  const codes = (text: string) => {
    const r = readTypedPaper(text);
    return r.kind === 'lists' ? r.lists.map((l) => l.result.secret) : r.kind;
  };

  // Copied from pages printed by the version published on 23 December 2026 (9eacd2c).
  // These must keep working for good.
  const PIN_SHEET = [
    'Weekend Market List',
    '1. Cake, Lean, Guava',
  ].join('\n');
  const LETTERS_SHEET = [
    'Weekend Market List',
    '1. Name, Yam, Dip, Yuzu, Yam, Lid, Donut',
    '2. Cocoa, Yam, Cocoa, Gum, Juice, Tomato',
    '3. Day, Aged, Steady',
  ].join('\n');
  const CARD_1 = [
    'Notes & Lists No. 3434',
    'Weekend Market List',
    'Nut, Jade, Day, Aioli, Dew',
    'Sunday Pantry Soup',
    'Way peel seal ounce Ivy',
  ].join('\n');
  const CARD_2 = [
    'Notes & Lists No. 3434',
    'Sunday Pantry Soup',
    'Way peel seal ounce Ivy',
    'Coastline Field Notes',
    'Late dark ounce zoo',
  ].join('\n');

  it('reads sheets printed by the version of 23 December 2026', () => {
    expect(codes(PIN_SHEET)).toEqual(['2891']);
    expect(codes(LETTERS_SHEET)).toEqual(['A3K9XM2P7QZZ']);
    expect(codes(`${PIN_SHEET}\n${LETTERS_SHEET}`)).toEqual(['2891', 'A3K9XM2P7QZZ']);
    expect(codes(CARD_1)).toBe('split-card');
    expect(recoverFromTwoCards(...toCardDrafts(`${CARD_1}\n${CARD_2}`))).toEqual({ ok: true, secret: '849201' });
  });

  it('ignores headings and page tops, and joins a wrapped numbered line', () => {
    const body = LETTERS_SHEET.split('\n').slice(1);
    expect(codes(body.join('\n'))).toEqual(['A3K9XM2P7QZZ']);
    expect(codes(['Notes & Lists', ...LETTERS_SHEET.split('\n')].join('\n'))).toEqual(['A3K9XM2P7QZZ']);
    expect(codes(body.join('\n').replaceAll(', ', ',\n'))).toEqual(['A3K9XM2P7QZZ']);
  });

  // Copied from saved PDFs with the "select all" of Chrome, and with a program that puts the
  // page number last. The third is the page as it is printed since 23 December 2026.
  const DECODER = [
    'O F F L I N E H A N D - D E C O D I N G RE F ERE N C E · A DA PTE D FR O M 683 C E',
    'KATAPAYADI PAPER DECODER CARD',
    'Row 1 D F G H J K L M B C',
    'This table is for paper that says “Page 9” at the top.',
  ].join('\n');
  const SHEET_LINES = '1. Dip, Peas, Rye, Pecan, Sage, Dew\n2. Afar, Curry, Juice, Loaf, Oak, View';
  const PASTED_SHEETS = [
    `Notes & Lists Page 3\nWeekend Market List\n${SHEET_LINES}\n${DECODER}`,
    `Notes & Lists\n\nWeekend Market List\n${SHEET_LINES}\n\nPage 3\n\n\f${DECODER}`,
    `Notes & Lists\nPage 3\nWednesday, December 23, 2026, 8:05\u202fPM\nWeekend Market List\n${SHEET_LINES}\nChecked on\n${DECODER}`,
    `Notes & Lists\nPage 3\nWednesday, December 23, 2026, 8:05 PM\nWeekend Market List\n${SHEET_LINES}\nChecked on Dec 24`,
  ];

  it('reads a whole page pasted from a saved PDF, with or without the decoder card', () => {
    const [plain] = PASTED_SHEETS;
    const expected = readTypedPaper(SHEET_LINES, 3);
    expect(expected).toMatchObject({ kind: 'lists', lists: [{ result: { ok: true } }] });
    const code = expected.kind === 'lists' ? expected.lists[0]!.result.secret : '';
    for (const page of [...PASTED_SHEETS, ...PASTED_SHEETS.map((p) => p.replace(/\s+/g, ' '))]) {
      expect(typedPage(page)).toBe(3);
      const read = readTypedPaper(page, 3);
      expect(read.kind === 'lists' && read.lists.map((l) => l.result.secret)).toEqual([code]);
      // A wrong word or a lost line still fails.
      for (const damage of [page.replace('Pecan', 'Cake'), page.replace(/2\. Afar.*?View/, '')]) {
        expect(damage).not.toBe(page);
        const bad = readTypedPaper(damage, 3);
        expect(bad.kind === 'lists' && bad.lists.some((l) => l.result.ok)).toBe(false);
      }
    }
    expect(parseTypedPaper(`${plain}\n${plain}`)).toHaveLength(2);
  });

  it('reads split cards pasted from a saved PDF, also with the numbers after the lists', () => {
    const { holders } = createSplit2of3('849201', 7);
    const date = printedDate(new Date(2026, 4, 3, 9, 5));
    const lists = (h: HolderBundle) => h.parts.map((p) => `${p.title}\n${p.disguisedText}`).join('\n');
    const layouts = [
      (h: HolderBundle) => `Notes & Lists\nPage 7 · No. ${h.setNumber}\n${date}\n${lists(h)}\nChecked on`,
      (h: HolderBundle) => `Notes & Lists\n${lists(h)}\nPage 7 No. ${h.setNumber}`,
      (h: HolderBundle) => `Notes & Lists\n${lists(h)}\nNo. ${h.setNumber}\nPage 7`,
    ];
    for (const layout of layouts) {
      const pasted = `${holders.map(layout).join('\n')}\n${DECODER}`;
      for (const text of [pasted, pasted.replace(/\s+/g, ' ')]) {
        expect(parseTypedPaper(text)).toHaveLength(3);
        expect(typedPage(text)).toBe(7);
        expect(readTypedPaper(text, 7).kind).toBe('split-card');
        expect(recoverFromTwoCards(...toCardDrafts(text), 7)).toEqual({ ok: true, secret: '849201' });
      }
    }
  });

  it('asks about the "No." before trusting anything that could be part of a split card', () => {
    for (const line of CARD_1.split('\n').filter((_, i) => i === 2 || i === 4)) {
      expect(readTypedPaper(line)).toMatchObject({ kind: 'lists', couldBeSplit: true });
    }
    const wordsOnly = CARD_1.split('\n').filter((_, i) => i === 2 || i === 4).join('\n');
    expect(readTypedPaper(wordsOnly)).toMatchObject({ kind: 'lists', couldBeSplit: true });
    expect(toCardDrafts(wordsOnly)[0].sections).toEqual(wordsOnly.split('\n'));
    expect(readTypedPaper(LETTERS_SHEET)).toMatchObject({ couldBeSplit: false });
  });

  it('gives no code for a plain word, a bare number or a damaged sheet', () => {
    expect(codes('MAREEDU')).toEqual(['']);
    expect(codes('242891')).toBe('only-numbers');
    expect(codes(LETTERS_SHEET.split('\n').slice(0, -1).join('\n'))).toEqual(['']);
  });
});

describe('D7 & D8 security and privacy guardrails', () => {
  const srcDir = resolve(process.cwd(), 'src');

  function collectTsFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) out.push(...collectTsFiles(full));
      else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) out.push(full);
    }
    return out;
  }

  it('D7: keeps codes strictly in memory with zero browser storage or URL state', () => {
    const forbidden = /\b(localStorage|sessionStorage|indexedDB)\s*\.|\bdocument\.cookie\b|\bhistory\.(pushState|replaceState)\b/;
    for (const file of collectTsFiles(srcDir)) {
      const stripped = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
      expect(stripped, `${file} must not persist data to browser storage or URL`).not.toMatch(forbidden);
    }
  });

  it('D8: warns on screen that a sheet can be read, and never prints a hint on it', () => {
    const source = readFileSync(join(srcDir, 'components', 'SaveView.tsx'), 'utf8');
    const splitAt = source.indexOf('function PrintedPages');
    expect(splitAt).toBeGreaterThan(0);
    expect(source.slice(0, splitAt)).toContain('knows this method could read it');
    // The decoder card is a separate page, so its own words are not part of this source.
    const printed = source.slice(splitAt).replace(/<DecoderCard printOnly [^>]*\/>/, '');
    expect(printed).not.toMatch(/katapayadi|secret|code|decode|verified|format|version/i);
  });
});
