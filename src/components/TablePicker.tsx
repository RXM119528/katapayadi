import { Shuffle } from 'lucide-react';
import type { ReactNode } from 'react';
import { getTableColumns } from '../core/katapayadi.ts';
import { newTableCode, parseTableCode } from '../core/shuffledTable.ts';
import { isShuffled, pageMark, pageOf, STANDARD_TABLE, tableLetters, TABLES, type Table } from '../core/tables.ts';
import { FIELD, SECONDARY } from './ui.tsx';

/** The letters behind each number, large enough to read on a phone. */
function LetterTable({ table }: { table: Table }) {
  return (
    <div className="grid grid-cols-5 gap-2 lg:grid-cols-10" aria-label="Letter table" role="group">
      {getTableColumns(tableLetters(table)).map((c) => (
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

function Option({
  name,
  checked,
  onSelect,
  title,
  children,
}: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  title: string;
  children?: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-4 rounded-2xl border-2 p-5 ${checked ? 'border-pen bg-pen-tint' : 'border-line hover:border-pen'}`}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
        className="mt-1.5 h-5 w-5 shrink-0 accent-pen"
      />
      <span className="min-w-0 space-y-1">
        <span className="block text-xl font-bold">{title}</span>
        {children && <span className="block text-lg leading-relaxed">{children}</span>}
      </span>
    </label>
  );
}

export function TablePicker({ table, onChange }: { table: Table; onChange: (table: Table) => void }) {
  const shuffled = isShuffled(table);
  return (
    <div className="space-y-6">
      <fieldset className="grid gap-4">
        <legend className="sr-only">Table</legend>
        <Option
          name="table"
          title="Standard"
          checked={!shuffled}
          onSelect={() => onChange(STANDARD_TABLE)}
        >
          Easiest to get back. The app always knows this table.
        </Option>
        <Option
          name="table"
          title="Shuffle my own"
          checked={shuffled}
          onSelect={() => onChange(newTableCode())}
        >
          Harder for a finder to read. You need the decoder card to get your code back.
        </Option>
      </fieldset>
      <LetterTable table={table} />
      {shuffled && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-lg">
            Table code: <strong className="font-mono text-xl">{table}</strong>
          </p>
          <button type="button" onClick={() => onChange(newTableCode())} className={SECONDARY}>
            <Shuffle className="h-5 w-5" />
            Shuffle again
          </button>
        </div>
      )}
    </div>
  );
}

/** What someone says about the top of their paper, while they are still typing. */
export interface PageAnswer {
  hasPage: boolean | null;
  page: string;
  tableCode: string;
}

export const NO_ANSWER: PageAnswer = { hasPage: null, page: '', tableCode: '' };

const isOlderPage = (page: number) => page >= 2 && page <= TABLES.length;
const needsCode = (answer: PageAnswer) =>
  answer.hasPage === true && Number(answer.page) > TABLES.length;

/** Turns the answer into a table, or says what is wrong with it. Never falls back to a guess. */
export function tableFromAnswer(answer: PageAnswer): { table: Table } | { problem: string } {
  if (answer.hasPage === null) return { problem: 'Look at the top of your paper and choose one.' };
  if (!answer.hasPage) return { table: STANDARD_TABLE };
  const page = Number(answer.page);
  if (!answer.page || page < 2) return { problem: 'Type the page number from the top of your paper.' };
  if (isOlderPage(page)) return { table: page };
  const table = parseTableCode(answer.tableCode);
  if (!table) {
    return {
      problem: answer.tableCode.trim()
        ? 'This table code has a mistake in it. Compare it with the decoder card.'
        : 'Type the table code from the decoder card.',
    };
  }
  if (pageOf(table) !== page) {
    return {
      problem: `This table code is for paper that says “${pageMark(table)}”, but yours says “Page ${page}”. Use the decoder card that belongs to this paper.`,
    };
  }
  return { table };
}

/** Asks what the paper says, not which table was used: anyone holding the paper can answer it. */
export function PageQuestion({
  answer,
  onChange,
}: {
  answer: PageAnswer;
  onChange: (answer: PageAnswer) => void;
}) {
  return (
    <div className="space-y-5">
      <fieldset className="grid gap-4">
        <legend className="mb-3 text-xl font-bold">
          Is there a page number at the top of your paper?
        </legend>
        <Option
          name="page"
          title="No page number"
          checked={answer.hasPage === false}
          onSelect={() => onChange({ ...answer, hasPage: false })}
        >
          It uses the standard table.
        </Option>
        <Option
          name="page"
          title="Yes, it says “Page” and a number"
          checked={answer.hasPage === true}
          onSelect={() => onChange({ ...answer, hasPage: true })}
        />
      </fieldset>
      {answer.hasPage && (
        <label className="block space-y-1.5">
          <span className="block text-lg">Page number</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={answer.page}
            onChange={(e) =>
              onChange({ ...answer, page: e.target.value.replace(/\D/g, '').slice(0, 2) })
            }
            className={`${FIELD} max-w-32`}
          />
        </label>
      )}
      {needsCode(answer) && (
        <TableCodeField
          value={answer.tableCode}
          onChange={(tableCode) => onChange({ ...answer, tableCode })}
        />
      )}
    </div>
  );
}

export function TableCodeField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-lg">
        Table code, from the top corner of the <strong>decoder card</strong>
      </span>
      <input
        type="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="For example 7K2M9-QXBAX"
        className={`${FIELD} max-w-md font-mono uppercase placeholder:font-sans placeholder:normal-case`}
      />
    </label>
  );
}

/** For printing another decoder card. Shuffled tables are not offered: only their own card has the code. */
export function PageSelect({
  table,
  onChange,
  label,
}: {
  table: number;
  onChange: (table: number) => void;
  label: string;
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
