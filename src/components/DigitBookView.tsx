import {
  AlertCircle,
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Plus,
  Printer,
  ShieldCheck,
  Shuffle,
  Split,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  solveDigitBookBackup,
  THEMES,
  type DisguiseTheme,
} from '../core/dictionary.ts';
import {
  ALPHA36_CHARS,
  secretToDigits,
  type BackupFormat,
} from '../core/katapayadi.ts';
import {
  createSplit2of3,
  MAX_SPLIT_DIGITS,
  type Split2of3Result,
} from '../core/split2of3.ts';
import { ConsonantTable } from './ConsonantTable.tsx';

const MAX_BOOK_ENTRIES = 6;

type EntryKind = 'digits' | 'alpha36' | 'split2of3';
type PairKey = '1+2' | '2+3' | '3+1';

export interface DigitBookEntry {
  id: string;
  label: string;
  kind: EntryKind;
  theme: DisguiseTheme;
  /** Normalized secret (kept only in React memory for drill verification, NEVER printed!) */
  normalizedSecret: string;
  notice?: string;
  /** Standard (digits / alpha36) output */
  lineTexts?: string[];
  groups?: string[];
  /** 2-of-3 split output */
  split?: Split2of3Result;
  /** Drill verification state (D5: unverified until drill passes!) */
  verified: boolean;
  verifiedPairs: Record<PairKey, boolean>;
}

const SAMPLE_ENTRIES: { label: string; kind: EntryKind; secret: string; theme: DisguiseTheme }[] = [
  { label: 'Phone Unlock PIN', kind: 'digits', secret: '2891', theme: 'travel' },
  { label: 'Google 8-Digit Backup', kind: 'digits', secret: '4829-1037', theme: 'grocery' },
  { label: 'Alphanumeric Key Sample', kind: 'alpha36', secret: 'A3K9X-M2P7Q', theme: 'recipe' },
  { label: 'Home Safe (2-of-3 Split)', kind: 'split2of3', secret: '849201', theme: 'grocery' },
];

interface DigitBookViewProps {
  entries: DigitBookEntry[];
  onEntriesChange: (entries: DigitBookEntry[]) => void;
  onOpenPaperCard: () => void;
}

export function DigitBookView({
  entries,
  onEntriesChange,
  onOpenPaperCard,
}: DigitBookViewProps) {
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<EntryKind>('digits');
  const [theme, setTheme] = useState<DisguiseTheme>('grocery');
  const [secretInput, setSecretInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Recovery Drill state (D5)
  const [drillingId, setDrillingId] = useState<string | null>(null);
  const [drillPair, setDrillPair] = useState<PairKey>('1+2');
  const [drillInput, setDrillInput] = useState('');
  const [drillSharedChecked, setDrillSharedChecked] = useState(false);
  const [drillFeedback, setDrillFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showDrillHelp, setShowDrillHelp] = useState(true);

  // Print target: either the consolidated Digit Book OR a specific 2-of-3 split's 3 Holder Cards
  const [printMode, setPrintMode] = useState<'book' | { splitEntryId: string }>('book');

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormNotice(null);

    if (entries.length >= MAX_BOOK_ENTRIES) {
      setFormError(`A single Digit Book page holds up to ${MAX_BOOK_ENTRIES} entries.`);
      return;
    }

    const cleanLabel = label.trim() || `Entry #${entries.length + 1}`;
    if (!secretInput.trim()) {
      setFormError('Enter the secret you want to back up.');
      return;
    }

    const id = `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (kind === 'split2of3') {
      const check = secretToDigits(secretInput, 'digits');
      if (check.error) {
        setFormError(check.error);
        return;
      }
      if (check.digits.length > MAX_SPLIT_DIGITS) {
        setFormError(
          `2-of-3 hand split is capped at ${MAX_SPLIT_DIGITS} digits (you entered ${check.digits.length}) so each holder's note stays decodable by hand.`,
        );
        return;
      }
      try {
        const split = createSplit2of3(check.digits);
        const entry: DigitBookEntry = {
          id,
          label: cleanLabel,
          kind: 'split2of3',
          theme: 'grocery',
          normalizedSecret: split.secret,
          notice: check.notice,
          split,
          verified: false,
          verifiedPairs: { '1+2': false, '2+3': false, '3+1': false },
        };
        onEntriesChange([...entries, entry]);
        setLabel('');
        setSecretInput('');
        setFormNotice(check.notice ?? null);
        // Immediately prompt the recovery drill for the new entry!
        setDrillingId(id);
        setDrillPair('1+2');
        setDrillInput('');
        setDrillSharedChecked(false);
        setDrillFeedback(null);
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Could not split secret.');
      }
      return;
    }

    const format: BackupFormat = kind;
    const encoded = secretToDigits(secretInput, format);
    if (encoded.error) {
      setFormError(encoded.error);
      return;
    }

    const solved = solveDigitBookBackup(encoded.digits, format, theme, Date.now() % 100_000);
    const entry: DigitBookEntry = {
      id,
      label: cleanLabel,
      kind,
      theme,
      normalizedSecret: encoded.normalizedInput,
      notice: encoded.notice,
      lineTexts: solved.lineTexts,
      groups: solved.groups,
      verified: false,
      verifiedPairs: { '1+2': false, '2+3': false, '3+1': false },
    };

    onEntriesChange([...entries, entry]);
    setLabel('');
    setSecretInput('');
    setFormNotice(encoded.notice ?? null);
    setDrillingId(id);
    setDrillInput('');
    setDrillFeedback(null);
  };

  const handleRerollEntry = (id: string) => {
    onEntriesChange(
      entries.map((entry) => {
        if (entry.id !== id) return entry;
        if (entry.kind === 'split2of3') {
          return {
            ...entry,
            split: createSplit2of3(entry.normalizedSecret),
            verified: false,
            verifiedPairs: { '1+2': false, '2+3': false, '3+1': false },
          };
        }
        const enc = secretToDigits(entry.normalizedSecret, entry.kind);
        const solved = solveDigitBookBackup(
          enc.digits,
          entry.kind,
          entry.theme,
          (Date.now() + Math.floor(Math.random() * 1000)) % 100_000,
        );
        return {
          ...entry,
          lineTexts: solved.lineTexts,
          groups: solved.groups,
          verified: false,
        };
      }),
    );
    if (drillingId === id) {
      setDrillInput('');
      setDrillFeedback(null);
    }
  };

  const handleDeleteEntry = (id: string) => {
    onEntriesChange(entries.filter((e) => e.id !== id));
    if (drillingId === id) setDrillingId(null);
  };

  const handleVerifyDrill = (entry: DigitBookEntry) => {
    const cleaned = drillInput.trim().replace(/[\s-]/g, '');
    if (entry.kind === 'split2of3') {
      if (!drillSharedChecked) {
        setDrillFeedback({
          ok: false,
          text: 'First compare the shared theme on both holder cards and confirm the words match identically.',
        });
        return;
      }
      if (cleaned === entry.normalizedSecret) {
        const nextPairs = { ...entry.verifiedPairs, [drillPair]: true };
        const allPassed = nextPairs['1+2'] && nextPairs['2+3'] && nextPairs['3+1'];
        onEntriesChange(
          entries.map((e) =>
            e.id === entry.id ? { ...e, verifiedPairs: nextPairs, verified: allPassed } : e,
          ),
        );
        setDrillInput('');
        setDrillSharedChecked(false);
        if (allPassed) {
          setDrillFeedback({
            ok: true,
            text: 'All 3 holder pairs (1+2, 2+3, 3+1) verified! This 2-of-3 split is marked VERIFIED.',
          });
        } else {
          const nextUnverified = (['1+2', '2+3', '3+1'] as PairKey[]).find((p) => !nextPairs[p]);
          if (nextUnverified) setDrillPair(nextUnverified);
          setDrillFeedback({
            ok: true,
            text: `Pair ${drillPair} verified! Complete the remaining pair(s) so every combination is proven.`,
          });
        }
      } else {
        setDrillFeedback({
          ok: false,
          text: 'Does not match the original secret. Re-check each part’s Luhn digit and (Grocery + Recipe + Travel) mod 10.',
        });
      }
      return;
    }

    if (cleaned === entry.normalizedSecret) {
      onEntriesChange(
        entries.map((e) => (e.id === entry.id ? { ...e, verified: true } : e)),
      );
      setDrillFeedback({
        ok: true,
        text: 'Exact match! Entry is now marked VERIFIED ✓ and ready to print.',
      });
      setDrillInput('');
    } else {
      setDrillFeedback({
        ok: false,
        text:
          entry.kind === 'alpha36'
            ? 'Does not match. Remember: uppercase A–Z and 0–9 only, drop the final Luhn check digit on each line, then look up 2-digit pairs (00–35).'
            : 'Does not match. Remember to drop the final Luhn check digit at the end of each line.',
      });
    }
  };

  const triggerPrint = (target: 'book' | { splitEntryId: string }) => {
    setPrintMode(target);
    window.setTimeout(() => window.print(), 60);
  };

  const activeDrillEntry = entries.find((e) => e.id === drillingId) ?? null;
  const standardEntries = entries.filter((e) => e.kind !== 'split2of3');
  const splitEntries = entries.filter((e) => e.kind === 'split2of3');
  const verifiedCount = entries.filter((e) => e.verified).length;
  const activeSplitPrint =
    typeof printMode === 'object'
      ? entries.find((e) => e.id === printMode.splitEntryId && e.split) ?? null
      : null;

  return (
    <div className="space-y-5">
      {/* Honest D6 & D4 Scope Banner (Screen only) */}
      <div className="no-print flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-[#1a1511] p-4">
        <div className="max-w-2xl space-y-1">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-stone-100">
              Verified Digit Book (v2.0) — Standard Table, Mandatory Drills
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-stone-300">
            Built per our security audit: <strong>no personal key or table shift</strong> (standard
            Shift +0 only so your family never loses an extra secret),{' '}
            <strong>mandatory per-line Luhn check digits</strong>, and{' '}
            <strong>no entry counts as backed up until it passes the recovery drill</strong>. Store
            your printed Digit Book apart from the Paper Decoder Card, or split numeric codes{' '}
            <strong>2-of-3 across trusted holders</strong>.
          </p>
          <p className="text-[11px] text-stone-400">
            Backing up a Bitcoin / crypto wallet seed? Use{' '}
            <a
              href="https://en.bitcoin.it/wiki/BIP_0093"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-200"
            >
              codex32 (BIP-93)
              <ExternalLink className="h-3 w-3" />
            </a>{' '}
            which is purpose-built for pen-and-paper wallet seed splitting.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={standardEntries.length === 0}
            onClick={() => triggerPrint('book')}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-stone-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Printer className="h-4 w-4" />
            Print Digit Book ({standardEntries.length})
          </button>
          <button
            type="button"
            onClick={onOpenPaperCard}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3.5 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200"
          >
            <Printer className="h-3.5 w-3.5" />
            Separate Decoder Card
          </button>
        </div>
      </div>

      {/* Add Entry Form (Screen only) */}
      <section className="no-print rounded-2xl border border-stone-800 bg-[#1a1511] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-stone-100">
            Add Backup Entry ({entries.length}/{MAX_BOOK_ENTRIES})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_ENTRIES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setLabel(s.label);
                  setKind(s.kind);
                  setTheme(s.theme);
                  setSecretInput(s.secret);
                  setFormError(null);
                }}
                className="rounded-lg border border-stone-800 bg-stone-900 px-2 py-1 text-[11px] font-medium text-stone-300 transition hover:border-amber-500/50 hover:text-amber-200"
              >
                Sample: {s.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddEntry} autoComplete="off" className="mt-4 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setKind('digits');
                setFormError(null);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                kind === 'digits'
                  ? 'border-amber-500 bg-amber-500/15 text-amber-100'
                  : 'border-stone-800 bg-stone-950/60 text-stone-400 hover:border-stone-700'
              }`}
            >
              <span className="block text-xs font-bold">Numeric Secret</span>
              <span className="mt-0.5 block text-[11px] opacity-80">
                Phone PIN, Google 8-digit code, 48-digit BitLocker key
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setKind('alpha36');
                setFormError(null);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                kind === 'alpha36'
                  ? 'border-amber-500 bg-amber-500/15 text-amber-100'
                  : 'border-stone-800 bg-stone-950/60 text-stone-400 hover:border-stone-700'
              }`}
            >
              <span className="block text-xs font-bold">36-Symbol Key (0–9, A–Z)</span>
              <span className="mt-0.5 block text-[11px] opacity-80">
                1Password / Apple recovery keys (uppercase, per-5-char check)
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setKind('split2of3');
                setFormError(null);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                kind === 'split2of3'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-100'
                  : 'border-stone-800 bg-stone-950/60 text-stone-400 hover:border-stone-700'
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <Split className="h-3.5 w-3.5" />
                2-of-3 Hand Split (≤16 digits)
              </span>
              <span className="mt-0.5 block text-[11px] opacity-80">
                3 holder cards; any 2 recover via (A+B+C) mod 10; 1 leaks 0 bits
              </span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label htmlFor="bk-label" className="mb-1 block text-xs font-medium text-stone-300">
                Innocent Label / Memo
              </label>
              <input
                id="bk-label"
                type="text"
                maxLength={48}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Pantry Check #1 or Phone PIN"
                className="h-11 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 text-sm text-stone-100 placeholder:text-stone-600 outline-none focus:border-amber-500"
              />
            </div>

            <div className={kind === 'split2of3' ? 'sm:col-span-8' : 'sm:col-span-5'}>
              <label htmlFor="bk-secret" className="mb-1 block text-xs font-medium text-stone-300">
                {kind === 'alpha36'
                  ? 'Secret (UPPERCASE A–Z & 0–9; dashes allowed)'
                  : kind === 'split2of3'
                    ? `Numeric Secret (1–${MAX_SPLIT_DIGITS} digits only)`
                    : 'Numeric Secret (0–9; dashes/spaces allowed)'}
              </label>
              <input
                id="bk-secret"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={secretInput}
                onChange={(e) => {
                  setSecretInput(e.target.value);
                  setFormError(null);
                }}
                placeholder={
                  kind === 'alpha36'
                    ? 'e.g. A3K9X-M2P7Q'
                    : kind === 'split2of3'
                      ? 'e.g. 849201 (up to 16 digits)'
                      : 'e.g. 4829-1037'
                }
                className="h-11 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 font-mono text-sm text-amber-200 placeholder:font-sans placeholder:text-stone-600 outline-none focus:border-amber-500"
              />
            </div>

            {kind !== 'split2of3' && (
              <div className="sm:col-span-3">
                <label htmlFor="bk-theme" className="mb-1 block text-xs font-medium text-stone-300">
                  Disguise Theme
                </label>
                <select
                  id="bk-theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as DisguiseTheme)}
                  className="h-11 w-full rounded-xl border border-stone-700 bg-stone-950 px-3 text-sm text-stone-200 outline-none focus:border-amber-500"
                >
                  {THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/50 bg-rose-950/35 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p>{formError}</p>
            </div>
          )}

          {formNotice && !formError && (
            <p className="text-xs text-amber-300/90">Note: {formNotice}</p>
          )}

          <button
            type="submit"
            disabled={entries.length >= MAX_BOOK_ENTRIES}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-stone-950 transition hover:bg-amber-400 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add Entry &amp; Start Recovery Drill
          </button>
        </form>
      </section>

      {/* Active Masked Recovery Drill Panel (D5) */}
      {activeDrillEntry && (
        <section
          aria-label="Recovery Drill"
          className="no-print space-y-4 rounded-2xl border-2 border-amber-500/60 bg-[#1d1711] p-5 shadow-xl"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                <EyeOff className="h-3.5 w-3.5" />
                Recovery Drill — Original Secret Hidden
              </div>
              <h3 className="mt-1.5 text-base font-bold text-white">
                Prove You Can Decode “{activeDrillEntry.label}” From Paper
              </h3>
              <p className="text-xs text-stone-400">
                {activeDrillEntry.kind === 'split2of3'
                  ? 'Verify all 3 holder pairs (1+2, 2+3, 3+1): check the shared theme words match identically, decode Parts A, B, C (dropping each Luhn check digit), then add (A + B + C) mod 10.'
                  : activeDrillEntry.kind === 'alpha36'
                    ? 'Decode each line using the 2-row table, drop the final Luhn check digit on every line, and convert 2-digit pairs (00–35) back to 0–9, A–Z.'
                    : 'Decode each line using the 2-row table, drop the final Luhn check digit on every line, and type your recovered number below.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrillingId(null)}
              className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-stone-300 hover:text-white"
            >
              Close Drill
            </button>
          </div>

          {activeDrillEntry.kind === 'split2of3' && activeDrillEntry.split ? (
            <div className="space-y-3">
              {/* Pair Selector Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {(['1+2', '2+3', '3+1'] as PairKey[]).map((pk) => {
                  const passed = activeDrillEntry.verifiedPairs[pk];
                  return (
                    <button
                      key={pk}
                      type="button"
                      onClick={() => {
                        setDrillPair(pk);
                        setDrillInput('');
                        setDrillSharedChecked(false);
                        setDrillFeedback(null);
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        drillPair === pk
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : passed
                            ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                            : 'border-stone-800 bg-stone-950 text-stone-400'
                      }`}
                    >
                      Holders {pk} {passed ? '✓' : '(untested)'}
                    </button>
                  );
                })}
              </div>

              {/* Show the two chosen Holder Cards side-by-side */}
              {(() => {
                const [hAIdx, hBIdx] =
                  drillPair === '1+2' ? [0, 1] : drillPair === '2+3' ? [1, 2] : [2, 0];
                const hA = activeDrillEntry.split.holders[hAIdx]!;
                const hB = activeDrillEntry.split.holders[hBIdx]!;
                return (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[hA, hB].map((holder) => (
                      <div
                        key={holder.holderNumber}
                        className="rounded-xl border border-stone-700 bg-stone-950/80 p-3.5"
                      >
                        <p className="text-xs font-bold text-amber-300">{holder.name}’s Card</p>
                        <div className="mt-2 space-y-2">
                          {holder.parts.map((p) => (
                            <div
                              key={p.label}
                              className="rounded-lg border border-stone-800 bg-stone-900/70 p-2.5"
                            >
                              <p className="text-[11px] font-semibold text-stone-400">
                                {THEMES.find((t) => t.id === p.theme)?.headerPreview} (Part {p.label})
                              </p>
                              <p className="mt-1 font-editorial text-base text-stone-100">
                                {p.disguisedText}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-800 bg-stone-950/60 px-3 py-2 text-xs text-stone-200">
                <input
                  type="checkbox"
                  checked={drillSharedChecked}
                  onChange={(e) => setDrillSharedChecked(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                I compared the shared theme section on both cards and confirmed the words match
                identically.
              </label>
            </div>
          ) : (
            <div className="rounded-xl border border-stone-700 bg-stone-950/90 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Disguised Note to Decode ({THEMES.find((t) => t.id === activeDrillEntry.theme)?.name})
              </p>
              <div className="mt-2 space-y-1.5 font-editorial text-lg text-amber-100">
                {(activeDrillEntry.lineTexts ?? []).map((line, i) => (
                  <p key={i}>
                    <span className="mr-2 font-mono text-xs text-stone-500">L{i + 1}</span>
                    {line}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Type Recovered Secret */}
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={drillInput}
              onChange={(e) => setDrillInput(e.target.value)}
              placeholder={
                activeDrillEntry.kind === 'alpha36'
                  ? 'Type decoded UPPERCASE key (e.g. A3K9XM2P7Q)...'
                  : 'Type decoded digits (e.g. 2891)...'
              }
              className="h-11 flex-1 rounded-xl border border-stone-700 bg-stone-950 px-3.5 font-mono text-base text-amber-200 placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => handleVerifyDrill(activeDrillEntry)}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-stone-950 transition hover:bg-emerald-400"
            >
              <ShieldCheck className="h-4 w-4" />
              Verify Decoded Secret
            </button>
          </div>

          {drillFeedback && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                drillFeedback.ok
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                  : 'border-rose-500/45 bg-rose-950/35 text-rose-200'
              }`}
            >
              {drillFeedback.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              )}
              <p>{drillFeedback.text}</p>
            </div>
          )}

          {/* Collapsible On-Screen Reference Tables for Doing the Drill */}
          <div>
            <button
              type="button"
              onClick={() => setShowDrillHelp((s) => !s)}
              className="text-xs font-semibold text-amber-300 underline underline-offset-2"
            >
              {showDrillHelp ? 'Hide reference tables' : 'Show 2-row & 36-symbol tables'}
            </button>
            {showDrillHelp && (
              <div className="mt-2.5 space-y-2.5">
                <ConsonantTable tableShift={0} compact />
                {activeDrillEntry.kind === 'alpha36' && (
                  <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3">
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      36-Symbol Table (00–35)
                    </p>
                    <div className="grid grid-cols-6 gap-1 font-mono text-[11px] sm:grid-cols-12">
                      {ALPHA36_CHARS.split('').map((ch, idx) => (
                        <span
                          key={ch}
                          className="rounded border border-stone-800 bg-stone-900 px-1.5 py-0.5 text-center text-stone-200"
                        >
                          <strong className="text-amber-300">{String(idx).padStart(2, '0')}</strong>
                          ={ch}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Entries List (Screen view) */}
      <section className="no-print space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-200">
            Your Digit Book Entries ({verifiedCount}/{entries.length} verified)
          </h3>
          {entries.length > 0 && verifiedCount < entries.length && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Unverified entries print with an UNVERIFIED stamp
            </span>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-800 bg-stone-950/40 p-8 text-center text-sm text-stone-500">
            No entries yet. Add a numeric PIN, a 36-symbol recovery key, or a 2-of-3 hand split
            above—or click a quick sample to try the Recovery Drill.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-2xl border p-4 ${
                  entry.verified
                    ? 'border-emerald-500/40 bg-[#151a16]'
                    : 'border-amber-500/40 bg-[#1a1511]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-stone-100">{entry.label}</h4>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          entry.verified
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {entry.verified ? 'Verified ✓' : 'Unverified Draft'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      {entry.kind === 'split2of3'
                        ? `2-of-3 Replicated Mod-10 Split · Pairs verified: ${
                            Object.values(entry.verifiedPairs).filter(Boolean).length
                          }/3`
                        : entry.kind === 'alpha36'
                          ? `36-Symbol (0–9, A–Z) · ${entry.lineTexts?.length ?? 0} check-digited line(s)`
                          : `Numeric · ${entry.lineTexts?.length ?? 0} check-digited line(s)`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleRerollEntry(entry.id)}
                      title="Generate new disguised words (resets verification)"
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-amber-300"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(entry.id)}
                      title="Remove entry"
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Disguised Preview */}
                {entry.kind === 'split2of3' && entry.split ? (
                  <div className="mt-3 space-y-1.5 rounded-xl border border-stone-800 bg-stone-950/70 p-3 text-xs">
                    {(['A', 'B', 'C'] as const).map((partKey) => {
                      const p = entry.split!.parts[partKey];
                      return (
                        <div key={partKey}>
                          <span className="font-semibold text-amber-300">{p.title}:</span>{' '}
                          <span className="font-editorial text-stone-200">{p.disguisedText}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-3 space-y-1 rounded-xl border border-stone-800 bg-stone-950/70 p-3 font-editorial text-sm text-stone-100">
                    {(entry.lineTexts ?? []).map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDrillingId(entry.id);
                      setDrillPair('1+2');
                      setDrillInput('');
                      setDrillSharedChecked(false);
                      setDrillFeedback(null);
                    }}
                    className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                      entry.verified
                        ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {entry.verified ? 'Re-Run Drill' : 'Run Recovery Drill'}
                  </button>
                  {entry.kind === 'split2of3' && (
                    <button
                      type="button"
                      onClick={() => triggerPrint({ splitEntryId: entry.id })}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 text-xs font-semibold text-stone-200 hover:border-amber-500/50 hover:text-amber-200"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print 3 Holder Cards
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PRINT-ONLY SHEET 1: Consolidated Digit Book (separate from Decoder Card!) */}
      {printMode === 'book' && standardEntries.length > 0 && (
        <article className="print-only-card hidden rounded-2xl bg-white p-6 text-stone-900">
          <header className="flex items-start justify-between border-b-2 border-stone-900 pb-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-600">
                Personal Notebook · Katapayadi Format v2.0 (Standard Table · Shift +0)
              </p>
              <h1 className="mt-0.5 font-editorial text-2xl font-bold text-stone-950">
                NOTES &amp; LISTS
              </h1>
            </div>
            <div className="text-right font-mono text-[11px] text-stone-600">
              <div>{new Date().toLocaleDateString()}</div>
              <div>Keep separate from Decoder Card</div>
            </div>
          </header>

          <div className="mt-5 space-y-5">
            {standardEntries.map((entry, idx) => (
              <section
                key={entry.id}
                className="rounded-xl border border-stone-400 p-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2">
                  <h2 className="font-editorial text-base font-bold text-stone-950">
                    {idx + 1}. {entry.label}
                  </h2>
                  <span className="font-mono text-[11px] font-bold uppercase">
                    {entry.verified
                      ? '[VERIFIED ✓]'
                      : '[UNVERIFIED DRAFT — DO NOT RELY ON BEFORE DRILL]'}
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5 font-editorial text-lg leading-relaxed text-stone-900">
                  {(entry.lineTexts ?? []).map((line, li) => (
                    <p key={li}>{line}</p>
                  ))}
                </div>
                <p className="mt-2 font-mono text-[10px] text-stone-500">
                  Format: {entry.kind === 'alpha36' ? '36-Symbol (00–35)' : 'Digits'} · Dense Mode
                  · Per-line Luhn check digit
                </p>
              </section>
            ))}
          </div>
        </article>
      )}

      {/* PRINT-ONLY SHEET 2: 3 Separate 2-of-3 Holder Cards (Themes as implicit labels!) */}
      {activeSplitPrint && activeSplitPrint.split && (
        <div className="hidden print:block">
          {activeSplitPrint.split.holders.map((holder) => (
            <article
              key={holder.holderNumber}
              className="print-only-card print-page-break mb-6 rounded-2xl bg-white p-6 text-stone-900"
            >
              <header className="flex items-start justify-between border-b-2 border-stone-900 pb-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-600">
                    {activeSplitPrint.label} · Copy {holder.holderNumber} of 3 (Any 2 Copies Recover)
                  </p>
                  <h1 className="mt-0.5 font-editorial text-2xl font-bold text-stone-950">
                    {holder.name} — Personal Notes
                  </h1>
                </div>
                <div className="font-mono text-[11px] font-bold uppercase">
                  {activeSplitPrint.verified
                    ? '[ALL 3 PAIRS VERIFIED ✓]'
                    : '[UNVERIFIED DRAFT — COMPLETE DRILL FIRST]'}
                </div>
              </header>

              <div className="mt-5 space-y-5">
                {holder.parts.map((part) => (
                  <section key={part.label} className="rounded-xl border border-stone-400 p-4">
                    <h2 className="font-editorial text-lg font-bold italic text-stone-900">
                      {THEMES.find((t) => t.id === part.theme)?.headerPreview}
                    </h2>
                    <p className="mt-2 font-editorial text-xl leading-relaxed text-stone-950">
                      {part.disguisedText}
                    </p>
                  </section>
                ))}
              </div>

              <footer className="mt-6 border-t border-stone-300 pt-2.5 text-[10px] text-stone-600">
                Alone, this page reveals zero digits of the secret. Meet with any other holder,
                verify your shared section matches word-for-word, then decode using the Katapayadi
                v2.0 Paper Decoder Card.
              </footer>
            </article>
          ))}
        </div>
      )}

      {/* Helpful empty-print hint for split entries */}
      {splitEntries.length > 0 && (
        <p className="no-print text-center text-xs text-stone-500">
          Tip: Use <strong>Print 3 Holder Cards</strong> on each 2-of-3 split entry to print one
          dedicated sheet per holder (using Grocery List, Kitchen Recipe, and Travel Diary as
          implicit Part A / B / C labels).
        </p>
      )}
    </div>
  );
}
