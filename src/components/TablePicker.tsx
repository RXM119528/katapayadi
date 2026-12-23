import { getTableColumns } from '../core/katapayadi.ts';
import { pageMark, STANDARD_TABLE, TABLES, tableShift } from '../core/tables.ts';
import { FIELD } from './ui.tsx';

/** The letters behind each number, large enough to read on a phone. */
export function LetterTable({ table }: { table: number }) {
  return (
    <div className="grid grid-cols-5 gap-2 lg:grid-cols-10" aria-label={`Table ${table}`} role="group">
      {getTableColumns(tableShift(table)).map((c) => (
        <div key={c.digit} className="overflow-hidden rounded-xl border-2 border-line text-center">
          <p className="bg-marker-tint py-1.5 font-mono text-2xl font-bold">{c.digit}</p>
          <p className="py-2 font-mono text-xl">
            {c.row1} {c.row2}
          </p>
        </div>
      ))}
    </div>
  );
}

export function TablePicker({
  table,
  onChange,
}: {
  table: number;
  onChange: (table: number) => void;
}) {
  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="sr-only">Table</legend>
        <div className="grid grid-cols-5 gap-2 lg:grid-cols-10">
          {TABLES.map((t) => (
            <label key={t} className="relative">
              <input
                type="radio"
                name="table"
                value={t}
                checked={table === t}
                onChange={() => onChange(t)}
                className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              <span className="flex h-14 items-center justify-center rounded-xl border-2 border-line text-xl font-bold peer-checked:border-pen peer-checked:bg-pen peer-checked:text-white peer-hover:border-pen peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-pen">
                {t}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-3">
        <p className="text-xl font-bold">
          Table {table}
          {table === STANDARD_TABLE && ', the standard one'}
        </p>
        <LetterTable table={table} />
      </div>
    </div>
  );
}

/** Asks what the paper says, not which table was used: anyone holding the paper can answer it. */
export function PageSelect({
  table,
  onChange,
  label = 'Is there a page number at the top of your paper?',
}: {
  table: number;
  onChange: (table: number) => void;
  label?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="block text-xl font-bold">{label}</span>
      <select
        value={table}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`${FIELD} max-w-sm`}
      >
        {TABLES.map((t) => (
          <option key={t} value={t}>
            {pageMark(t) || 'No page number'}
          </option>
        ))}
      </select>
    </label>
  );
}
