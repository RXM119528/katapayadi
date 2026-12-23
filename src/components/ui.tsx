import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export const PRIMARY =
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-xl bg-pen px-7 py-3 text-lg font-bold text-white transition-colors hover:bg-pen-dark disabled:cursor-not-allowed disabled:bg-line disabled:text-soft max-sm:w-full';
export const SECONDARY =
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-xl border-2 border-pen bg-white px-6 py-3 text-lg font-bold text-pen transition-colors hover:bg-pen-tint max-sm:w-full';
export const LINK =
  'inline-flex min-h-11 items-center text-left text-lg font-medium text-pen underline decoration-pen/40 decoration-2 underline-offset-4 hover:decoration-pen';
export const FIELD =
  'w-full rounded-xl border-2 border-line bg-white px-4 py-3.5 text-xl text-ink placeholder:text-soft/80 outline-none transition-colors focus:border-pen focus:ring-4 focus:ring-pen/15';

/** One screen of the app: a heading and what belongs to it, with room to breathe. */
export function Panel({ children }: { children: ReactNode }) {
  return <section className="min-w-0 max-w-3xl space-y-7">{children}</section>;
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
      {children}
    </h1>
  );
}

const NOTICE = {
  good: { box: 'bg-good-tint', icon: CheckCircle2, tint: 'text-good' },
  bad: { box: 'bg-bad-tint', icon: AlertCircle, tint: 'text-bad' },
  info: { box: 'bg-marker-tint', icon: Info, tint: 'text-ink' },
};

export function Notice({ tone, children }: { tone: keyof typeof NOTICE; children: ReactNode }) {
  const { box, icon: Icon, tint } = NOTICE[tone];
  return (
    <div
      role={tone === 'bad' ? 'alert' : 'status'}
      className={`flex items-start gap-3.5 rounded-2xl p-5 text-lg leading-relaxed ${box}`}
    >
      <Icon className={`mt-1 h-6 w-6 shrink-0 ${tint}`} aria-hidden />
      <div className="min-w-0 flex-1 space-y-4">{children}</div>
    </div>
  );
}

/** Looks like the printed page, so people recognise it when it comes out of the printer. */
export function PaperSlip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-sm border border-line bg-white font-editorial text-ink shadow-[0_10px_24px_-10px_rgb(27_33_64/0.35)] ${className}`}
    >
      {children}
    </div>
  );
}
