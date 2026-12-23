import { Check } from 'lucide-react';

/** Numbered steps: a side panel on wide screens, a compact row on phones. */
export function Steps({ names, current }: { names: string[]; current: number }) {
  return (
    <nav aria-label="Steps" className="md:sticky md:top-8 md:self-start">
      <p className="mb-3 text-lg font-bold md:hidden">
        Step {current} of {names.length}: {names[current - 1]}
      </p>
      <ol className="flex items-center md:block md:rounded-2xl md:bg-marker-tint md:px-6 md:py-7">
        {names.map((name, i) => {
          const number = i + 1;
          const done = number < current;
          const now = number === current;
          const last = number === names.length;
          return (
            <li
              key={name}
              aria-current={now ? 'step' : undefined}
              className={`relative flex items-center gap-4 ${last ? '' : 'max-md:flex-1 md:pb-7'}`}
            >
              {/* The line that joins this step to the next one. */}
              {!last && (
                <span
                  aria-hidden
                  className={`absolute max-md:left-10 max-md:right-0 max-md:top-1/2 max-md:h-0.5 md:bottom-0 md:left-[1.1875rem] md:top-10 md:w-0.5 ${done ? 'bg-pen' : 'bg-ink/20'}`}
                />
              )}
              <span
                className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold ${
                  now
                    ? 'border-pen bg-pen text-white'
                    : done
                      ? 'border-pen bg-white text-pen'
                      : 'border-ink/25 bg-white text-soft'
                }`}
              >
                {done ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden /> : number}
              </span>
              {/* Phones show only the current name, above. Screen readers always get all of them. */}
              <span
                className={`max-md:sr-only text-lg leading-snug ${now ? 'font-bold' : done ? '' : 'text-soft'}`}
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
