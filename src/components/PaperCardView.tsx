import { Printer } from 'lucide-react';
import { ALPHA36_CHARS, getTableColumns } from '../core/katapayadi.ts';
import { CHECK_MULTIPLIERS, computeLineCheck, SINGLE_LINE } from '../core/paperFormat.ts';
import { SHARE_THEME_MAP } from '../core/split2of3.ts';

export function PaperCardView() {
  // The Digit Book always uses the standard table, so this card never needs a shift or key.
  const columns = getTableColumns(0);

  return (
    <div className="space-y-4">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-800 bg-[#1a1511] p-4">
        <div>
          <h2 className="text-base font-bold text-stone-100">
            Decoder Card
          </h2>
          <p className="text-xs text-stone-400">
            Everything a person needs to read your sheet with a pencil, even without this app. Print it
            and keep it apart from the sheet.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-amber-500 px-5 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
        >
          <Printer className="h-4 w-4" />
          Print Decoder Card
        </button>
      </div>

      {/* Heirloom Printable Card — Self-contained v2.0 */}
      <article className="print-only-card mx-auto max-w-3xl rounded-2xl border-2 border-stone-700 bg-[#faf7f0] p-5 text-stone-900 shadow-2xl sm:p-7">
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
          <div className="shrink-0 rounded-lg border-2 border-stone-900 px-2.5 py-1 text-right font-mono text-[11px] font-bold">
            <div>FORMAT v2.1</div>
            <div className="text-[10px] font-normal text-stone-600">STANDARD SHIFT +0</div>
          </div>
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
            <span className="font-mono font-bold">P K L N → 2 8 9 1</span>.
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
          <span>No personal key or table shift required</span>
        </footer>
      </article>
    </div>
  );
}
