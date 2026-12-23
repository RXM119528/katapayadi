import { Check } from 'lucide-react';

/** Numbered steps: a side panel on wide screens, a compact row on phones. */
export function Steps({ names, current }: { names: string[]; current: number }) {
  return (
    <nav aria-label="Steps" className="md:sticky md:top-6 md:self-start">
      <p className="mb-3 text-base font-bold text-amber-300 md:hidden">
        Step {current} of {names.length}: {names[current - 1]}
      </p>
      <ol className="flex gap-2 md:flex-col md:gap-0 md:rounded-2xl md:border md:border-stone-800 md:bg-[#1a1511] md:p-4">
        {names.map((name, i) => {
          const number = i + 1;
          const done = number < current;
          const now = number === current;
          return (
            <li
              key={name}
              aria-current={now ? 'step' : undefined}
              className={`flex items-center gap-3 rounded-xl md:px-3 md:py-3 ${now ? 'md:bg-amber-500/15' : ''}`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-base font-bold ${
                  now
                    ? 'border-amber-500 bg-amber-500 text-stone-950'
                    : done
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-stone-600 text-stone-400'
                }`}
              >
                {done ? <Check className="h-5 w-5" aria-hidden /> : number}
              </span>
              {/* Phones show only the current name, above. Screen readers always get all of them. */}
              <span
                className={`max-md:sr-only text-base ${
                  now ? 'font-bold text-amber-200' : done ? 'text-stone-200' : 'text-stone-400'
                }`}
              >
                {name}
                {done && <span className="sr-only"> (finished)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
