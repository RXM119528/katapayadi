import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { solveDigitBookBackup, solveDisguise, THEMES } from '../src/core/dictionary.ts';
import {
  applyDigitKey,
  computeLuhnCheckDigit,
  decodeDisguisedText,
  digitsToSecret,
  isSinglePlainWord,
  secretToDigits,
  verifyLuhn,
  wordToDigitsDense,
} from '../src/core/katapayadi.ts';
import { decodeSadratnamalaPi } from '../src/core/sanskritPi.ts';
import {
  buildCheckedLines,
  computeLineCheck,
  decodePaperBackup,
  SINGLE_LINE,
} from '../src/core/paperFormat.ts';
import { createSplit2of3, recoverFromTwoHolders } from '../src/core/split2of3.ts';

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

  it('supports v2 pre-key check digits AND legacy v1 post-key notes', () => {
    const secret = '01234567894165';
    const key = '314';

    // v2 order (check computed BEFORE applying key) across all themes, modes & shifts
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
            checksumOrder: 'v2',
          });

          expect(decoded.ok).toBe(true);
          expect(decoded.checkValid).toBe(true);
          expect(decoded.secretDigits).toBe(secret);
        }
      }
    }

    // Legacy v1 note: key applied BEFORE check digit
    const v1Shifted = applyDigitKey('4165', '314', 'encode');
    const v1Note = solveDisguise({
      digits: v1Shifted,
      mode: 'dense',
      theme: 'grocery',
      tableShift: 2,
      useCheckDigits: true,
    });
    const decodedV1 = decodeDisguisedText(v1Note.plainText, {
      mode: 'dense',
      tableShift: 2,
      keyDigits: '314',
      useCheckDigits: true,
      perLineCheck: false,
      checksumOrder: 'v1',
    });
    expect(decodedV1.ok).toBe(true);
    expect(decodedV1.secretDigits).toBe('4165');
  });

  it('round-trips legacy v1 hex keys and ASCII text cleanly in Decoder', () => {
    const hexWithLeadingZeros = '009f86d081884c7d659a2feaa0c55ad0';
    const asDigits = secretToDigits(hexWithLeadingZeros, 'hex');
    expect(asDigits.error).toBeUndefined();
    expect(digitsToSecret(asDigits.digits, 'hex').value).toBe(hexWithLeadingZeros);

    const textSecret = 'Meet@9pm!';
    const textDigits = secretToDigits(textSecret, 'text');
    expect(textDigits.error).toBeUndefined();
    expect(digitsToSecret(textDigits.digits, 'text').value).toBe(textSecret);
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

describe('2-of-3 hand-computable replicated mod-10 split (D4)', () => {
  it('recovers the exact secret from all 3 holder pairs with identical shared words', () => {
    const samples = ['5', '2891', '0000', '849201', '48291037', '1234567890123456'];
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
        const res = recoverFromTwoHolders(x, y);
        expect(res.ok).toBe(true);
        expect(res.sharedWordsMatch).toBe(true);
        expect(res.secret).toBe(secret);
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
    const mixed = recoverFromTwoHolders(run1.holders[0], run2.holders[1]);
    expect(mixed.ok).toBe(false);
    expect(mixed.error).toContain('do not belong together');

    // Even if someone copies the wrong number, the shared section still gives it away.
    const relabelled = { ...run2.holders[1], setNumber: run1.setNumber };
    const mixedAgain = recoverFromTwoHolders(run1.holders[0], relabelled);
    expect(mixedAgain.ok).toBe(false);
    expect(mixedAgain.error).toContain('different on the two cards');
  });

  it('still reads older cards, including the r1 === r3 edge case', () => {
    // Construct manual edge case: secret=5, A=2, B=1, C=2 (check digits: 2->6, 1->8, 2->6)
    const partA = solveDisguise({ digits: '2', mode: 'dense', theme: 'grocery', useCheckDigits: true }).plainText;
    const partB = solveDisguise({ digits: '1', mode: 'dense', theme: 'recipe', useCheckDigits: true }).plainText;
    const partC = solveDisguise({ digits: '2', mode: 'dense', theme: 'travel', useCheckDigits: true }).plainText;

    const h1 = { parts: [{ label: 'A' as const, disguisedText: partA }, { label: 'B' as const, disguisedText: partB }] };
    const h2 = { parts: [{ label: 'B' as const, disguisedText: partB }, { label: 'C' as const, disguisedText: partC }] };

    const recovered = recoverFromTwoHolders(h1, h2, { olderCards: true });
    expect(recovered.ok).toBe(true);
    expect(recovered.sharedLabel).toBe('B');
    expect(recovered.secret).toBe('5');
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

  it('D7: keeps Digit Book strictly in memory with zero browser storage or URL state', () => {
    const forbidden = /\b(localStorage|sessionStorage|indexedDB)\s*\.|\bdocument\.cookie\b|\bhistory\.(pushState|replaceState)\b/;
    for (const file of collectTsFiles(srcDir)) {
      const stripped = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
      expect(stripped, `${file} must not persist data to browser storage or URL`).not.toMatch(forbidden);
    }
  });

  it('D8: shows glance-obscurity warning in-app only and never prints it on disguised sheets', () => {
    const digitBookSrc = readFileSync(join(srcDir, 'components', 'DigitBookView.tsx'), 'utf8');
    const printMarker = '{/* PRINT-ONLY SHEET 1:';
    const splitIdx = digitBookSrc.indexOf(printMarker);
    expect(splitIdx).toBeGreaterThan(0);

    const screenSection = digitBookSrc.slice(0, splitIdx);
    const printSection = digitBookSrc.slice(splitIdx).replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

    // Explicit warning appears in screen-only UI
    expect(screenSection).toContain('Glance-only obscurity, not cryptographic protection');
    // Printed disguised sheets NEVER mention Katapayadi or obscurity warnings
    expect(printSection.toLowerCase()).not.toContain('katapayadi');
    expect(printSection.toLowerCase()).not.toContain('obscurity');
    expect(printSection.toLowerCase()).not.toContain('cryptographic');
    // Nor anything else that hints a secret is hidden: the entry name, stamps, copy counts.
    expect(printSection).not.toMatch(/entry\.label|activeSplitPrint\.label|verified|drill|Format:|Copy \{/i);
  });
});
