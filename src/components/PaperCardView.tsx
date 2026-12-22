import { Printer, ShieldAlert } from 'lucide-react';
import { getTableColumns } from '../core/katapayadi.ts';
import type { SharedCipherConfig } from './DisguiseStudio.tsx';

interface PaperCardViewProps {
  config: SharedCipherConfig;
}

export function PaperCardView({ config }: PaperCardViewProps) {
  const columns = getTableColumns(config.tableShift);
  const exampleDigits = config.tableShift === 0 ? '4 1 6 5' : columns
    .filter((c) => ['F', 'N', 'H', 'S'].includes(c.row1) || ['F', 'N', 'H', 'S'].includes(c.row2))
    .slice(0, 4)
    .map((c) => c.digit)
    .join(' ');

  // Compute exact digits for "Fun house" under active tableShift
  const map: Record<string, number> = {};
  for (const col of columns) {
    map[col.row1] = col.digit;
    map[col.row2] = col.digit;
  }
  const funHouseDigits = `${map.F} ${map.N} ${map.H} ${map.S}`;

  return (
    <div className="space-y-4">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-800 bg-[#1a1511] p-4">
        <div>
          <h2 className="text-base font-bold text-stone-100">
            1-Page Printable Paper Decoder Card
          </h2>
          <p className="text-xs text-stone-400">
            Print this single sheet and keep it separate from your disguised note. Decodes your
            secret by hand in 2075 with zero software.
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

      {/* Heirloom Printable Card (styled cleanly for both screen preview AND @media print) */}
      <article className="print-only-card mx-auto max-w-2xl rounded-2xl border-2 border-stone-700 bg-[#faf7f0] p-6 text-stone-900 shadow-2xl sm:p-8">
        {/* Card Header */}
        <header className="flex items-start justify-between gap-4 border-b-2 border-stone-900 pb-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-600">
              Offline Hand-Decoding Reference · Adapted From 683 CE Indian Katapayadi
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-bold tracking-tight text-stone-950">
              KATAPAYADI PAPER DECODER CARD
            </h1>
          </div>
          <div className="shrink-0 rounded-lg border-2 border-stone-900 px-2.5 py-1 text-right font-mono text-xs font-bold">
            <div>SHIFT: +{config.tableShift}</div>
            <div className="text-[10px] font-normal text-stone-600">
              {config.mode === 'dense' ? 'DENSE MODE' : 'NATURAL MODE'}
            </div>
          </div>
        </header>

        {/* The 2-Row Consonant Table */}
        <section className="mt-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
            1. Consonant-to-Digit Table {config.tableShift !== 0 ? `(Personal Shift +${config.tableShift})` : '(Standard Alphabetical Table)'}
          </h2>
          <table className="mt-2 w-full border-collapse border-2 border-stone-900 text-center font-mono">
            <thead>
              <tr className="bg-stone-900 text-white">
                <th className="border border-stone-700 px-2 py-2 text-left font-sans text-[11px] uppercase">
                  Digit
                </th>
                {columns.map((c) => (
                  <th key={c.digit} className="border border-stone-700 px-2 py-2 text-base font-bold">
                    {c.digit}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-stone-400 bg-stone-200/70 px-2 py-2 text-left font-sans text-[11px] font-bold">
                  Row 1
                </td>
                {columns.map((c) => (
                  <td key={`p1-${c.digit}`} className="border border-stone-400 px-2 py-2 text-lg font-extrabold">
                    {c.row1}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="border border-stone-400 bg-stone-200/70 px-2 py-2 text-left font-sans text-[11px] font-bold">
                  Row 2
                </td>
                {columns.map((c) => (
                  <td key={`p2-${c.digit}`} className="border border-stone-400 px-2 py-2 text-lg font-extrabold">
                    {c.row2}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-xs text-stone-700">
            <strong>Invisible Vowel Glue (ALWAYS IGNORE):</strong>{' '}
            <span className="font-mono font-bold tracking-widest">A · E · I · O · U · Y</span> (plus
            spaces, punctuation, and bullets).
          </p>
        </section>

        {/* Decoding Rules */}
        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-400 bg-white p-3.5 text-xs leading-relaxed">
            <h3 className="font-bold uppercase tracking-wider text-stone-900">
              2. How to Decode by Hand
            </h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-stone-800">
              <li>
                <strong>Cross out vowels</strong> (<span className="font-mono">A, E, I, O, U, Y</span>).
              </li>
              <li>
                <strong>Dense Mode (Short PINs):</strong> Convert <em>every</em> remaining consonant
                left-to-right using the table above.
              </li>
              <li>
                <strong>Natural Mode (Long Keys):</strong> Convert only the <em>first consonant</em>{' '}
                of each word.
              </li>
              <li>
                <strong>Check Digit (if enabled):</strong> The final digit (or final word of each
                line in Natural Mode) is a Luhn Mod-10 check digit—drop it after verifying.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-stone-400 bg-white p-3.5 text-xs leading-relaxed">
            <h3 className="font-bold uppercase tracking-wider text-stone-900">
              3. Worked Example (Dense Mode)
            </h3>
            <p className="mt-2 text-stone-700">
              Disguised words: <strong className="font-editorial text-sm">“Fun house”</strong>
            </p>
            <div className="mt-2 rounded-lg bg-stone-100 p-2.5 font-mono text-xs">
              <div>F [u] n &nbsp; h [o u] s [e]</div>
              <div className="mt-1 text-stone-600">Keep consonants: F · N · H · S</div>
              <div className="mt-1 font-bold text-stone-950">
                Table lookup → {funHouseDigits || exampleDigits}
              </div>
            </div>
            {config.keyDigits ? (
              <p className="mt-2 text-[11px] text-stone-700">
                <strong>Personal Mod-10 Key:</strong> Subtract your {config.keyDigits.length}-digit
                key digit-by-digit (add 10 if negative) after removing check digits.
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-stone-600">
                <em>Tip:</em> If you ever lose this card (with Shift +0), just write the 20
                consonants A–Z (skipping A E I O U Y) in two rows of 10 and number them 1–9, 0.
              </p>
            )}
          </div>
        </section>

        {/* Handwritten Personal Reminder Box */}
        <section className="mt-5 rounded-xl border border-dashed border-stone-500 bg-white p-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800">
              4. Personal Note / Shift Reminder (Write by Hand — Never Store Next to Your Disguise)
            </h3>
            <ShieldAlert className="h-4 w-4 text-stone-500" />
          </div>
          <div className="mt-3 space-y-4">
            <div className="border-b border-stone-300 pb-2 text-[11px] text-stone-400">
              Mode / Theme / Location hint:
            </div>
            <div className="border-b border-stone-300 pb-2 text-[11px] text-stone-400">
              Personal Mod-10 Key hint (optional):
            </div>
          </div>
        </section>

        <footer className="mt-4 flex items-center justify-between border-t border-stone-300 pt-2.5 text-[10px] text-stone-500">
          <span>Katapayadi Studio · Zero-software hand-decodable steganography</span>
          <span>Keep separate from disguised text</span>
        </footer>
      </article>
    </div>
  );
}
