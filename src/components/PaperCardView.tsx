import { Printer } from 'lucide-react';
import { ALPHA36_CHARS, getTableColumns } from '../core/katapayadi.ts';

export function PaperCardView() {
  // D6 consensus: Digit Book Paper Decoder Card ALWAYS uses Standard Shift +0, Format v2.0.
  const columns = getTableColumns(0);

  return (
    <div className="space-y-4">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-800 bg-[#1a1511] p-4">
        <div>
          <h2 className="text-base font-bold text-stone-100">
            1-Page Self-Contained Paper Decoder Card (Format v2.0)
          </h2>
          <p className="text-xs text-stone-400">
            Contains EVERYTHING a person who has never seen this app needs to decode Digits,
            36-Symbol Alphanumeric keys, Luhn check digits, and 2-of-3 splits with pencil &amp;
            paper. Print separately from your Digit Book.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-amber-500 px-5 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
        >
          <Printer className="h-4 w-4" />
          Print 1-Page Card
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
            <div>FORMAT v2.0</div>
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

        {/* 2. Hand Luhn Check-Digit Verification + 3. 2-of-3 Split Recovery */}
        <section className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-400 bg-white p-3 text-[11px] leading-snug">
            <h3 className="font-bold uppercase tracking-wider text-stone-900">
              2. How to Verify Each Line’s Luhn Check Digit
            </h3>
            <p className="mt-1 text-stone-700">
              In a v2.0 Digit Book, the <strong>final digit</strong> of every line is a check digit:
            </p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-stone-800">
              <li>Starting from the <strong>rightmost digit</strong> (the check digit), move left.</li>
              <li>Keep the 1st, 3rd, 5th… digits as-is. <strong>Double</strong> every 2nd, 4th, 6th… digit (if ≥ 10, subtract 9).</li>
              <li>Add all results. Total MUST end in <strong>0</strong> (divisible by 10). If not, re-check that line!</li>
              <li>Drop the final check digit to keep your payload digits.</li>
            </ol>
            <p className="mt-1.5 rounded bg-stone-100 p-1.5 font-mono text-[10px] text-stone-800">
              Worked check: <strong>2 8 9 1 0</strong> → from right: 0, (1×2=2), 9, (8×2−9=7), 2 →
              sum = 20 (ends in 0 ✓) → payload <strong>2891</strong>.
            </p>
          </div>

          <div className="rounded-xl border border-stone-400 bg-white p-3 text-[11px] leading-snug">
            <h3 className="font-bold uppercase tracking-wider text-stone-900">
              3. Recovering a 2-of-3 Split Secret by Hand
            </h3>
            <p className="mt-1 text-stone-700">
              The 3 parts use their theme as their label:
            </p>
            <ul className="mt-1 space-y-0.5 font-mono text-[10px] text-stone-800">
              <li><strong>Part A</strong> = Weekend Market List (Grocery)</li>
              <li><strong>Part B</strong> = Sunday Pantry Soup (Recipe)</li>
              <li><strong>Part C</strong> = Coastline Field Notes (Travel)</li>
            </ul>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-stone-800">
              <li>Meet with any 1 other holder. One section appears on <strong>both</strong> cards—confirm the words match identically!</li>
              <li>Decode Parts A, B, and C using Section 1, verify &amp; drop each part’s final Luhn check digit.</li>
              <li>Stack A, B, and C vertically and <strong>add each column, keeping only the last digit</strong> (drop tens: e.g. 7+8+9=24 → <strong>4</strong>).</li>
            </ol>
          </div>
        </section>

        {/* 4. Complete 36-Symbol Alphanumeric Table (00-35) */}
        <section className="mt-4 rounded-xl border border-stone-400 bg-white p-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-stone-900">
            4. 36-Symbol Alphanumeric Table (For 1Password / Apple Recovery Keys — Pairs 00–35)
          </h2>
          <p className="mt-0.5 text-[10px] text-stone-600">
            After verifying &amp; dropping each line’s final Luhn check digit, split the remaining
            digits into 2-digit pairs and look up each symbol below (dashes/spaces were dropped on
            encoding):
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
          <span>Katapayadi Format v2.0 · Zero-software recovery card (keep separate from Digit Book)</span>
          <span>No personal key or table shift required</span>
        </footer>
      </article>
    </div>
  );
}
