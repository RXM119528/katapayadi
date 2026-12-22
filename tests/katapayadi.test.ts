import { describe, expect, it } from 'vitest';
import { solveDisguise, THEMES } from '../src/core/dictionary.ts';
import {
  applyDigitKey,
  computeLuhnCheckDigit,
  decodeDisguisedText,
  digitsToSecret,
  secretToDigits,
  verifyLuhn,
  wordToDigitsDense,
} from '../src/core/katapayadi.ts';
import { decodeSadratnamalaPi } from '../src/core/sanskritPi.ts';

describe('Katapayadi core cipher', () => {
  it('maps English consonants accurately using the 2-row table', () => {
    expect(wordToDigitsDense('Fun house')).toBe('4165');
    expect(wordToDigitsDense('Rents')).toBe('4165');
    expect(wordToDigitsDense('Bananas, Ripe, Tea, Ham')).toBe('111542660');
  });

  it('computes and verifies Luhn Mod-10 check digits', () => {
    const check = computeLuhnCheckDigit('4165');
    expect(verifyLuhn(`4165${check}`)).toBe(true);
    // Flip a digit -> fails
    expect(verifyLuhn(`4166${check}`)).toBe(false);
    // Transpose adjacent digits -> fails
    expect(verifyLuhn(`4615${check}`)).toBe(false);
  });

  it('round-trips hex keys (preserving leading zeros) and printable ASCII text', () => {
    const hexWithLeadingZeros = '009f86d081884c7d659a2feaa0c55ad0';
    const asDigits = secretToDigits(hexWithLeadingZeros, 'hex');
    expect(asDigits.error).toBeUndefined();
    expect(digitsToSecret(asDigits.digits, 'hex').value).toBe(hexWithLeadingZeros);

    const textSecret = 'Meet@9pm!';
    const textDigits = secretToDigits(textSecret, 'text');
    expect(textDigits.error).toBeUndefined();
    expect(digitsToSecret(textDigits.digits, 'text').value).toBe(textSecret);
  });

  it('encodes and decodes across all 4 themes, both modes, all 10 table shifts, and personal mod-10 key', () => {
    const secret = '01234567894165';
    const key = '314';
    const shiftedSecret = applyDigitKey(secret, key, 'encode');

    for (const theme of THEMES) {
      for (const mode of ['dense', 'natural'] as const) {
        for (let shift = 0; shift <= 9; shift += 1) {
          const solution = solveDisguise({
            digits: shiftedSecret,
            mode,
            theme: theme.id,
            tableShift: shift,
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

  it('pinpoints the exact corrupted line when a typo occurs in Natural Mode', () => {
    const secret = '123456789012345'; // 3 lines of 5 digits + 1 check digit each
    const solution = solveDisguise({
      digits: secret,
      mode: 'natural',
      theme: 'recipe',
      tableShift: 0,
      useCheckDigits: true,
    });

    const lines = solution.plainText.split('\n');
    expect(lines.length).toBe(3);

    // Deliberately corrupt first consonant of the first word on Line 2
    lines[1] = `Zebra ${lines[1]!.split(' ').slice(1).join(' ')}`;
    // Ensure Zebra actually changed the first digit of line 2
    const originalFirstDigit = solution.lines[1]![0]!.digits;
    if (originalFirstDigit === '0') {
      lines[1] = `Basil ${lines[1]!.split(' ').slice(1).join(' ')}`;
    }

    const decoded = decodeDisguisedText(lines.join('\n'), {
      mode: 'natural',
      tableShift: 0,
      useCheckDigits: true,
      perLineCheck: true,
    });

    expect(decoded.ok).toBe(false);
    expect(decoded.failedLines).toEqual([2]);
  });

  it('decodes the authentic Kerala School Sadratnamala Sanskrit verse to exact pi (17 decimals)', () => {
    const pi = decodeSadratnamalaPi();
    expect(pi.forwardDigits).toBe('423979853562951413');
    expect(pi.formattedPi).toBe('3.14159265358979324');
  });
});
