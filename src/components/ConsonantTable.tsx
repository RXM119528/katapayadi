import { getTableColumns } from '../core/katapayadi.ts';

interface ConsonantTableProps {
  tableShift: number;
  highlightDigit?: string | null;
  highlightLetter?: string | null;
  compact?: boolean;
}

export function ConsonantTable({
  tableShift,
  highlightDigit = null,
  highlightLetter = null,
  compact = false,
}: ConsonantTableProps) {
  const columns = getTableColumns(tableShift);
  const activeLetter = highlightLetter ? highlightLetter.toUpperCase() : null;

  return (
    <div className="overflow-x-auto rounded-xl border border-stone-800 bg-[#181410]">
      <table className="w-full border-collapse text-center">
        <thead>
          <tr className="border-b border-stone-800 bg-stone-900/80">
            <th className="px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Digit
            </th>
            {columns.map((col) => {
              const active = highlightDigit === String(col.digit);
              return (
                <th
                  key={col.digit}
                  className={`px-1.5 py-2 font-mono text-sm font-bold transition-all duration-150 ${
                    active
                      ? 'bg-amber-500 text-stone-950 shadow-inner'
                      : 'text-amber-400'
                  }`}
                >
                  {col.digit}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-800/70 font-mono">
          <tr>
            <td className="px-2 py-1.5 text-left font-sans text-[11px] font-medium text-stone-500">
              Row 1
            </td>
            {columns.map((col) => {
              const colActive = highlightDigit === String(col.digit);
              const letterActive = activeLetter === col.row1;
              return (
                <td
                  key={`r1-${col.digit}`}
                  className={`px-1.5 ${compact ? 'py-1.5 text-xs' : 'py-2 text-sm'} font-bold transition-all duration-150 ${
                    letterActive
                      ? 'bg-amber-400/30 text-amber-200 ring-2 ring-inset ring-amber-400'
                      : colActive
                        ? 'bg-amber-500/15 text-white'
                        : 'text-stone-200'
                  }`}
                >
                  {col.row1}
                </td>
              );
            })}
          </tr>
          <tr>
            <td className="px-2 py-1.5 text-left font-sans text-[11px] font-medium text-stone-500">
              Row 2
            </td>
            {columns.map((col) => {
              const colActive = highlightDigit === String(col.digit);
              const letterActive = activeLetter === col.row2;
              return (
                <td
                  key={`r2-${col.digit}`}
                  className={`px-1.5 ${compact ? 'py-1.5 text-xs' : 'py-2 text-sm'} font-bold transition-all duration-150 ${
                    letterActive
                      ? 'bg-amber-400/30 text-amber-200 ring-2 ring-inset ring-amber-400'
                      : colActive
                        ? 'bg-amber-500/15 text-white'
                        : 'text-stone-200'
                  }`}
                >
                  {col.row2}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-800/80 bg-stone-950/50 px-3 py-1.5 text-[11px] text-stone-400">
        <span>
          Invisible Vowel Glue (ignored):{' '}
          <strong className="font-mono text-stone-300">A · E · I · O · U · Y</strong>
          {activeLetter && highlightDigit !== null && (
            <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-amber-300">
              {activeLetter} → {highlightDigit}
            </span>
          )}
        </span>
        {tableShift !== 0 && (
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-amber-300">
            Personal Shift +{tableShift}
          </span>
        )}
      </div>
    </div>
  );
}
