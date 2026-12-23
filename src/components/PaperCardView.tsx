import { Printer } from 'lucide-react';
import { useState } from 'react';
import { ALPHA36_CHARS, getTableColumns, wordToDigitsDense } from '../core/katapayadi.ts';
import { CHECK_MULTIPLIERS, computeLineCheck, SINGLE_LINE } from '../core/paperFormat.ts';
import { SHARE_THEME_MAP } from '../core/split2of3.ts';
import { isShuffled, pageMark, STANDARD_TABLE, tableLetters, type Table } from '../core/tables.ts';
import { PageSelect } from './TablePicker.tsx';
import { PRIMARY } from './ui.tsx';

/** The printable card. It goes out with every backup, on a page of its own. */
export function DecoderCard({
  printOnly = false,
  table = STANDARD_TABLE,
}: {
  printOnly?: boolean;
  table?: Table;
}) {
  const columns = getTableColumns(tableLetters(table));
  const shuffledTable = isShuffled(table) ? table : null;
  const example = wordToDigitsDense('Peakline', tableLetters(table)).split('').join(' ');

  return (
    <article className={`print-only-card mx-auto max-w-3xl rounded-2xl border-2 border-stone-700 bg-white p-5 text-stone-900 sm:p-7 ${printOnly ? 'hidden' : ''}`}>
      {/* Card Header */}
      <header className="flex items-start justify-between gap-4 border-b-2 border-stone-900 pb-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-600">
            Offline Hand-Decoding Reference · Adapted From 683 CE Indian Katapayadi
          </p>
          <h1 className="mt-0.5 font-editorial text-xl font-bold tracking-tight text-stone-950 sm:text-2xl">
            KATAPAYADI PAPER DECODER CARD
          </h1>
        </div>
        {shuffledTable && (
          <div className="shrink-0 rounded-lg border-2 border-stone-900 px-3 py-1.5 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider">
              Table code · for {pageMark(shuffledTable)}
            </p>
            <p className="font-mono text-xl font-bold">{shuffledTable}</p>
          </div>
        )}
      </header>

      {/* 1. The 2-Row Consonant Table */}
      <section className="mt-4">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
          1. Consonant-to-Digit Table (Always Ignore Vowels: A · E · I · O · U · Y)
        </h2>
        <table className="mt-1.5 w-full border-collapse border-2 border-stone-900 text-center font-mono">
          <thead>
            <tr className="bg-stone-900 text-white">
              <th className="border border-stone-700 px-1.5 py-1.5 text-left font-sans text-[10px] uppercase">
                Digit
              </th>
              {columns.map((c) => (
                <th key={c.digit} className="border border-stone-700 px-1.5 py-1.5 text-sm font-bold">
                  {c.digit}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-stone-400 bg-stone-200/70 px-1.5 py-1.5 text-left font-sans text-[10px] font-bold">
                Row 1
              </td>
              {columns.map((c) => (
                <td key={`p1-${c.digit}`} className="border border-stone-400 px-1.5 py-1.5 text-base font-extrabold">
                  {c.row1}
                </td>
              ))}
            </tr>
            <tr>
              <td className="border border-stone-400 bg-stone-200/70 px-1.5 py-1.5 text-left font-sans text-[10px] font-bold">
                Row 2
              </td>
              {columns.map((c) => (
                <td key={`p2-${c.digit}`} className="border border-stone-400 px-1.5 py-1.5 text-base font-extrabold">
                  {c.row2}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="mt-1 text-[11px] text-stone-700">
          <strong>Rule:</strong> Cross out vowels (<span className="font-mono font-bold">A E I O U Y</span>),
          spaces, and punctuation. Convert every remaining consonant left-to-right using the
          table. <em>Example:</em> <strong className="font-editorial">Peak line</strong> →{' '}
          <span className="font-mono font-bold">P K L N → {example}</span>.
          </p>
          <p className="mt-1 text-[11px] text-stone-700">
            {shuffledTable ? (
              <strong>
                This table is only for the paper that says “{pageMark(shuffledTable)}” at the top.
                Without this card, that paper can’t be read. Keep two copies, away from the paper.
              </strong>
            ) : (
              <>
                <strong>
                  {table === STANDARD_TABLE
                    ? 'This table is for paper with no page number at the top (that counts as Page 1).'
                    : `This table is for paper that says “Page ${table}” at the top. No page number counts as Page 1.`}
                </strong>{' '}
                Page 2 to Page 10? For each page <strong>higher</strong> than {table}, take 1 away
                from every digit (0 becomes 9). For each page <strong>lower</strong>, add 1 (9 becomes
                0). Page 11 and up need their own card.
              </>
            )}
        </p>
      </section>

      {/* 2. Checking a line + 3. Combining split cards */}
      <section className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-400 bg-white p-3 text-[11px] leading-snug">
          <h3 className="font-bold uppercase tracking-wider text-stone-900">
            2. Check Each Line for Mistakes
          </h3>
          <p className="mt-1 text-stone-700">
            The <strong>last two digits</strong> of every numbered line are check digits. Set them
            aside. The rest of the line is part of your code. To check it:
          </p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-stone-800">
            <li>
              Write these under the rest, starting from the <strong>right</strong>:{' '}
              <span className="font-mono">{CHECK_MULTIPLIERS.join(' ')}</span>
            </li>
            <li>Multiply each pair and add the results.</li>
            <li>
              Add how many digits there are, then the line number (1 if there is only one line).
            </li>
            <li>
              Add <strong>50</strong> on the last or only line. Add <strong>30</strong> on every
              line if the code has letters. Not sure? Try without 30 first.
            </li>
            {!shuffledTable && (
              <li>
                Only if the paper has a page number and the count of digits is odd: add the page
                number minus 1.
              </li>
            )}
            <li>
              The last two digits of the total must equal the two you set aside. If not, a word or
              line is wrong, missing or out of order.
            </li>
          </ol>
          <p className="mt-1.5 rounded bg-stone-100 p-1.5 font-mono text-[10px] text-stone-800">
            Example: 2 8 9 1 {computeLineCheck('2891', SINGLE_LINE).split('').join(' ')} → 1×1 + 9×3
            + 8×7 + 2×9 = 102. Then 102 + 4 digits + line 1 + 50 = 157 → 57 ✓ → code{' '}
            <strong>2891</strong>.
          </p>
        </div>

        {/* Split cards always use the standard table. */}
        {!shuffledTable && (
          <div className="rounded-xl border border-stone-400 bg-white p-3 text-[11px] leading-snug">
            <h3 className="font-bold uppercase tracking-wider text-stone-900">
              3. Combine Two Split Cards
            </h3>
            <p className="mt-1 text-stone-700">
              A split number is spread over three cards. Any two bring it back.
            </p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-stone-800">
              <li>
                Both cards must have the same <strong>No.</strong> at the top. If not, they do not
                belong together.
              </li>
              <li>One section is on both cards. Its words must be exactly the same.</li>
              <li>
                You now have three sections: {SHARE_THEME_MAP.A.title}, {SHARE_THEME_MAP.B.title} and{' '}
                {SHARE_THEME_MAP.C.title}. Turn each into digits and check it as in part 2. Each
                section counts as one only line, even if it wraps.
              </li>
              <li>
                Set aside the check digits, write the three numbers under each other and{' '}
                <strong>add each column, keeping only the last digit</strong> (7+8+9=24 →{' '}
                <strong>4</strong>).
              </li>
            </ol>
          </div>
        )}
      </section>

      {/* 4. Complete 36-Symbol Alphanumeric Table (00-35) */}
      <section className="mt-4 rounded-xl border border-stone-400 bg-white p-3">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-stone-900">
          4. Codes With Letters (Pairs 00–35)
        </h2>
        <p className="mt-0.5 text-[10px] text-stone-600">
          Set aside the check digits, join the lines, split the digits into pairs and look up each
          pair. Dashes and spaces were left out when the sheet was made.
        </p>
        <div className="mt-2 grid grid-cols-6 gap-1 font-mono text-[10px] sm:grid-cols-9">
          {ALPHA36_CHARS.split('').map((ch, idx) => (
            <div
              key={ch}
              className="rounded border border-stone-300 bg-stone-50 px-1 py-0.5 text-center"
            >
              <span className="font-bold text-stone-950">{String(idx).padStart(2, '0')}</span>
              <span className="text-stone-500">=</span>
              <span className="font-extrabold text-stone-900">{ch}</span>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-3 flex items-center justify-between border-t border-stone-300 pt-2 text-[10px] text-stone-500">
        <span>Katapayadi Format v2.1 · Keep apart from the sheets it decodes</span>
      </footer>
    </article>
  );
}

export function PaperCardView() {
  const [table, setTable] = useState<number>(STANDARD_TABLE);
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-5">
        <p className="max-w-xl text-lg leading-relaxed text-soft">
          With this card, anyone can read your sheets with a pencil, even without this app. It
          prints with every code you save. Keep it apart from the sheets.
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className={PRIMARY}
        >
          <Printer className="h-5 w-5" />
          Print another card
        </button>
      </div>
      <div className="no-print">
        <PageSelect
          table={table}
          onChange={setTable}
          label="Which paper is the card for?"
        />
      </div>
      <DecoderCard table={table} />
    </div>
  );
}
