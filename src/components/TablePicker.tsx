import type { ReactNode } from 'react';
import { pageMark, STANDARD_TABLE, TABLES } from '../core/tables.ts';
import { FIELD } from './ui.tsx';

function Option({
  checked,
  onSelect,
  title,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-4 rounded-2xl border-2 p-5 ${checked ? 'border-pen bg-pen-tint' : 'border-line hover:border-pen'}`}
    >
      <input
        type="radio"
        name="page"
        checked={checked}
        onChange={onSelect}
        className="mt-1.5 h-5 w-5 shrink-0 accent-pen"
      />
      <span className="min-w-0 space-y-1">
        <span className="block text-xl font-bold">{title}</span>
        <span className="block text-lg leading-relaxed">{children}</span>
      </span>
    </label>
  );
}

/** What someone says about the top of their paper, while they are still typing. */
export interface PageAnswer {
  hasPage: boolean;
  page: string;
}

/** Nearly all paper has no page number. A wrong answer never gives a code, see paperFormat.ts. */
export const NO_ANSWER: PageAnswer = { hasPage: false, page: '' };

/** Turns the answer into a table, or null if the page number is missing or impossible. */
export function tableFromAnswer({ hasPage, page }: PageAnswer): number | null {
  if (!hasPage) return STANDARD_TABLE;
  return TABLES.find((t) => t !== STANDARD_TABLE && String(t) === page) ?? null;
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
          title="No page number"
          checked={!answer.hasPage}
          onSelect={() => onChange({ ...answer, hasPage: false })}
        >
          It uses the standard table, like all new paper.
        </Option>
        <Option
          title="Yes, it says “Page” and a number"
          checked={answer.hasPage}
          onSelect={() => onChange({ ...answer, hasPage: true })}
        >
          Some paper printed on 23 December 2026 has one.
        </Option>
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
    </div>
  );
}

/** For printing another decoder card, also one for older paper with a page number. */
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
