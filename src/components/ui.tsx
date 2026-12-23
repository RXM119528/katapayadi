import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export const PRIMARY =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-base font-bold text-stone-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40';
export const SECONDARY =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-stone-600 bg-stone-900 px-5 py-3 text-base font-semibold text-stone-100 transition hover:border-amber-500/60 hover:text-amber-200';
export const LINK =
  'text-base text-stone-300 underline decoration-stone-600 underline-offset-4 hover:text-amber-300';
export const FIELD =
  'w-full rounded-xl border border-stone-600 bg-stone-950 px-4 py-3 text-lg text-stone-100 placeholder:text-stone-500 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20';

export function Panel({ children }: { children: ReactNode }) {
  return (
    <section className="space-y-5 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 sm:p-7">
      {children}
    </section>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <h1 className="font-editorial text-2xl font-bold text-stone-50 sm:text-3xl">{children}</h1>;
}

const NOTICE = {
  good: { box: 'border-emerald-500/40 bg-emerald-950/30 text-emerald-100', icon: CheckCircle2, tint: 'text-emerald-400' },
  bad: { box: 'border-rose-500/50 bg-rose-950/35 text-rose-100', icon: AlertCircle, tint: 'text-rose-400' },
  info: { box: 'border-amber-500/40 bg-amber-950/30 text-amber-50', icon: Info, tint: 'text-amber-400' },
};

export function Notice({ tone, children }: { tone: keyof typeof NOTICE; children: ReactNode }) {
  const { box, icon: Icon, tint } = NOTICE[tone];
  return (
    <div
      role={tone === 'bad' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border p-4 text-base leading-relaxed ${box}`}
    >
      <Icon className={`mt-1 h-5 w-5 shrink-0 ${tint}`} />
      <div className="min-w-0 flex-1 space-y-3">{children}</div>
    </div>
  );
}
