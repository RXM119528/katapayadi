import {
  AlertCircle,
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  EyeOff,
  FileText,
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
  /** Kept strictly in React memory (D7: zero localStorage, IndexedDB, cookies, or URL state). */
  normalizedSecret: string;
  notice?: string;
  /** Standard (digits / alpha36) output */
  lineTexts?: string[];
  groups?: string[];
  /** 2-of-3 split output */
  split?: Split2of3Result;
  /** D7: Tracks whether the user printed or transcribed the sheet before running the paper drill */
  printed: boolean;
  /** D5: Unverified until paper recovery drill passes */
  verified: boolean;
  /** Date & time string recorded when the Paper Recovery Drill passes */
  verifiedAt?: string;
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

  // Paper-Only Recovery Drill state (D5 + D7)
  const [drillingId, setDrillingId] = useState<string | null>(null);
  const [drillPair, setDrillPair] = useState<PairKey>('1+2');
  const [drillInput, setDrillInput] = useState('');
  const [drillSharedChecked, setDrillSharedChecked] = useState(false);
  const [drillPaperConfirmed, setDrillPaperConfirmed] = useState(false);
  const [drillFeedback, setDrillFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [drillRetesting, setDrillRetesting] = useState(false);
  // D7: On-screen reference tables stay collapsed by default so user decodes from printed paper!
  const [showPracticeTables, setShowPracticeTables] = useState(false);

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
          printed: false,
          verified: false,
          verifiedPairs: { '1+2': false, '2+3': false, '3+1': false },
        };
        onEntriesChange([...entries, entry]);
        setLabel('');
        setSecretInput('');
        setFormNotice(check.notice ?? null);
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
      printed: false,
      verified: false,
      verifiedPairs: { '1+2': false, '2+3': false, '3+1': false },
    };

    onEntriesChange([...entries, entry]);
    setLabel('');
    setSecretInput('');
    setFormNotice(encoded.notice ?? null);
  };

  const handleRerollEntry = (id: string) => {
    onEntriesChange(
      entries.map((entry) => {
        if (entry.id !== id) return entry;
        if (entry.kind === 'split2of3') {
          return {
            ...entry,
            split: createSplit2of3(entry.normalizedSecret),
            printed: false,
            verified: false,
            verifiedAt: undefined,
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
          printed: false,
          verified: false,
          verifiedAt: undefined,
        };
      }),
    );
    if (drillingId === id) {
      setDrillingId(null);
      setDrillInput('');
      setDrillFeedback(null);
    }
  };

  const handleDeleteEntry = (id: string) => {
    onEntriesChange(entries.filter((e) => e.id !== id));
    if (drillingId === id) setDrillingId(null);
  };

  const handleClearAllFromMemory = () => {
    onEntriesChange([]);
    setDrillingId(null);
    setDrillInput('');
    setDrillFeedback(null);
    setSecretInput('');
    setLabel('');
    setFormError(null);
    setFormNotice(null);
  };

  const startPaperDrill = (entry: DigitBookEntry) => {
    setDrillingId(entry.id);
    setDrillPair('1+2');
    setDrillInput('');
    setDrillSharedChecked(false);
    setDrillPaperConfirmed(entry.printed);
    setDrillFeedback(null);
    setDrillRetesting(entry.verified);
    setShowPracticeTables(false);
  };

  const handleVerifyDrill = (entry: DigitBookEntry) => {
    if (!drillPaperConfirmed) {
      setDrillFeedback({
        ok: false,
        text: 'D7 rule: Confirm you are reading from your printed (or handwritten) sheet — not the screen — before verifying.',
      });
      return;
    }

    const cleaned = drillInput.trim().replace(/[\s-]/g, '');
    if (!cleaned) {
      setDrillFeedback({
        ok: false,
        text:
          entry.kind === 'alpha36'
            ? 'Type the letters/numbers you decoded from your printed sheet into the box first.'
            : 'Type the digits you decoded from your printed sheet into the box first.',
      });
      return;
    }

    if (entry.kind === 'split2of3') {
      if (!drillSharedChecked) {
        setDrillFeedback({
          ok: false,
          text: 'First compare the shared theme on both printed holder cards and confirm the words match identically.',
        });
        return;
      }
      if (cleaned === entry.normalizedSecret) {
        const nextPairs = { ...entry.verifiedPairs, [drillPair]: true };
        const allPassed = nextPairs['1+2'] && nextPairs['2+3'] && nextPairs['3+1'];
        const verifiedTimestamp = allPassed
          ? new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
          : entry.verifiedAt;
        onEntriesChange(
          entries.map((e) =>
            e.id === entry.id
              ? {
                  ...e,
                  printed: true,
                  verifiedPairs: nextPairs,
                  verified: allPassed,
                  verifiedAt: verifiedTimestamp,
                }
              : e,
          ),
        );
        setDrillInput('');
        setDrillSharedChecked(false);
        if (allPassed) {
          setDrillRetesting(false);
          setDrillFeedback({
            ok: true,
            text: 'All 3 printed holder pairs (1+2, 2+3, 3+1) verified from paper! Entry is marked VERIFIED ✓.',
          });
        } else {
          const nextUnverified = (['1+2', '2+3', '3+1'] as PairKey[]).find((p) => !nextPairs[p]);
          if (nextUnverified) setDrillPair(nextUnverified);
          setDrillFeedback({
            ok: true,
            text: `Pair ${drillPair} verified from paper! Now verify the remaining holder pair(s).`,
          });
        }
      } else {
        setDrillFeedback({
          ok: false,
          text: 'Does not match the original secret. Re-check each printed part’s Luhn digit and (Grocery + Recipe + Travel) mod 10.',
        });
      }
      return;
    }

    const isMatch =
      entry.kind === 'alpha36'
        ? cleaned.toUpperCase() === entry.normalizedSecret
        : cleaned === entry.normalizedSecret;

    if (isMatch) {
      const verifiedTimestamp = new Date().toLocaleString([], {
        dateStyle: 'short',
        timeStyle: 'short',
      });
      onEntriesChange(
        entries.map((e) =>
          e.id === entry.id
            ? { ...e, printed: true, verified: true, verifiedAt: verifiedTimestamp }
            : e,
        ),
      );
      setDrillRetesting(false);
      setDrillFeedback({
        ok: true,
        text: `Exact match from paper! "${entry.label}" is now marked VERIFIED ✓.`,
      });
      setDrillInput('');
    } else if (
      entry.kind === 'digits' &&
      entry.groups &&
      cleaned === entry.groups.join('')
    ) {
      setDrillFeedback({
        ok: false,
        text: 'Almost! You included the extra check digit at the end — drop the last check digit on each line and enter only your original secret.',
      });
    } else {
      setDrillFeedback({
        ok: false,
        text:
          entry.kind === 'alpha36'
            ? `Does not match "${entry.label}". On your printed page: decode each line, drop the final check digit, then look up 2-digit pairs (00–35).`
            : `Does not match "${entry.label}". On your printed page: verify & drop the final Luhn check digit at the end of each line.`,
      });
    }
  };

  const triggerPrint = (target: 'book' | { splitEntryId: string }) => {
    setPrintMode(target);
    // Mark printed entries so D7 paper-drill flow knows the sheet has been printed
    onEntriesChange(
      entries.map((entry) => {
        if (target === 'book' && entry.kind !== 'split2of3') {
          return { ...entry, printed: true };
        }
        if (typeof target === 'object' && entry.id === target.splitEntryId) {
          return { ...entry, printed: true };
        }
        return entry;
      }),
    );
    window.setTimeout(() => window.print(), 60);
  };

  const activeDrillEntry = entries.find((e) => e.id === drillingId) ?? null;
  const nextUnverifiedEntry = activeDrillEntry
    ? entries.find((e) => e.id !== activeDrillEntry.id && !e.verified) ?? null
    : null;
  const isDrillCompleteView = Boolean(activeDrillEntry && activeDrillEntry.verified && !drillRetesting);
  const standardEntries = entries.filter((e) => e.kind !== 'split2of3');
  const splitEntries = entries.filter((e) => e.kind === 'split2of3');
  const verifiedCount = entries.filter((e) => e.verified).length;
  const activeSplitPrint =
    typeof printMode === 'object'
      ? entries.find((e) => e.id === printMode.splitEntryId && e.split) ?? null
      : null;

  // Explicit 1-click helper when strict D2 validation rejects letters in Digits mode or lowercase in Alphanumeric mode
  const upperSecretCandidate = secretInput.toUpperCase();
  const alpha36Check =
    formError && secretInput.trim() ? secretToDigits(upperSecretCandidate, 'alpha36') : null;
  const canSwitchBookToAlpha36 =
    Boolean(formError) &&
    kind === 'digits' &&
    Boolean(alpha36Check && !alpha36Check.error);
  const canUppercaseBookAlpha36 =
    Boolean(formError) &&
    kind === 'alpha36' &&
    upperSecretCandidate !== secretInput &&
    Boolean(alpha36Check && !alpha36Check.error);
  const previewBookUpper =
    upperSecretCandidate.trim().length > 16
      ? `${upperSecretCandidate.trim().slice(0, 16)}…`
      : upperSecretCandidate.trim();

  return (
    <div className="space-y-5">
      {/* Honest D6, D7 & D4 Scope Banner (Screen only — NEVER printed) */}
      <div className="no-print flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-[#1a1511] p-4">
        <div className="max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <BookMarked className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-stone-100">
              Verified Digit Book (v2.0) — Memory-Only &amp; Paper-Drilled
            </h2>
            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              Memory-Only · Zero Disk Storage
            </span>
          </div>
          <p className="text-xs leading-relaxed text-stone-300">
            <strong>D6:</strong> Standard Shift +0 only (no personal key/shift).{' '}
            <strong>D7:</strong> Entries live strictly in RAM (no <code>localStorage</code>,{' '}
            <code>IndexedDB</code>, cookies, or URL state—closing this tab wipes everything), and
            the <strong>Recovery Drill hides on-screen words</strong> so you prove you can decode
            from your <em>printed paper page</em>.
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
          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllFromMemory}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 text-xs font-semibold text-rose-200 transition hover:bg-rose-950/60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Wipe Memory
            </button>
          )}
        </div>
      </div>

      {/* Add Entry Form (Screen only) */}
      <section className="no-print rounded-2xl border border-stone-800 bg-[#1a1511] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-stone-100">
            1. Add Backup Entry ({entries.length}/{MAX_BOOK_ENTRIES})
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
              <span className="block text-xs font-bold">Numeric Secret (Unsplit)</span>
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
              <span className="block text-xs font-bold">36-Symbol Key (Unsplit)</span>
              <span className="mt-0.5 block text-[11px] opacity-80">
                1Password / Apple keys (0–9, UPPERCASE A–Z, per-5-char check)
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

          {/* D8 Explicit In-App-Only Warning for Unsplit Entries (NEVER printed on disguised sheet!) */}
          {kind !== 'split2of3' && (
            <div
              role="note"
              data-testid="unsplit-obscurity-warning"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-950/35 p-3 text-xs text-amber-100"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p className="leading-relaxed">
                <strong>Glance-only obscurity, not cryptographic protection:</strong> Unsplit Digit
                Book entries use the public Shift +0 table. Anyone who recognizes Katapayadi can
                decode the sheet if they find it. Store the printed sheet apart from the Paper
                Decoder Card—or choose <strong>2-of-3 Hand Split</strong> above for real secrecy.{' '}
                <span className="text-amber-300/80">(This warning is never printed on your sheet.)</span>
              </p>
            </div>
          )}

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
              <div className="space-y-2">
                <p>{formError}</p>
                {canSwitchBookToAlpha36 && (
                  <button
                    type="button"
                    onClick={() => {
                      setKind('alpha36');
                      if (upperSecretCandidate !== secretInput) {
                        setSecretInput(upperSecretCandidate);
                      }
                      setFormError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
                  >
                    {upperSecretCandidate !== secretInput
                      ? `Switch to 36-Symbol Key (${previewBookUpper})`
                      : 'Switch to 36-Symbol Key (0–9, A–Z)'}
                  </button>
                )}
                {canUppercaseBookAlpha36 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSecretInput(upperSecretCandidate);
                      setFormError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
                  >
                    Convert to UPPERCASE ({previewBookUpper})
                  </button>
                )}
              </div>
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
            Add Entry to Digit Book
          </button>
        </form>
      </section>

      {/* Active Paper-Only Recovery Drill Panel (D5 + D7: hides BOTH original secret AND on-screen words!) */}
      {activeDrillEntry && (
        <section
          aria-label="Paper Recovery Drill"
          className="no-print space-y-4 rounded-2xl border-2 border-amber-500/60 bg-[#1d1711] p-5 shadow-xl"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                <EyeOff className="h-3.5 w-3.5" />
                Paper-Only Recovery Drill (D7) — Screen Preview Hidden
              </div>
              <h3 className="mt-1.5 text-base font-bold text-white">
                Decode “{activeDrillEntry.label}” From Your Printed Page
              </h3>
              <p className="mt-0.5 text-xs text-stone-300">
                Both the original secret and the on-screen disguised words are hidden while this
                drill is open so you prove your actual printed (or handwritten) sheet is legible
                and error-free.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerPrint(
                    activeDrillEntry.kind === 'split2of3'
                      ? { splitEntryId: activeDrillEntry.id }
                      : 'book',
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <Printer className="h-3.5 w-3.5" />
                {activeDrillEntry.kind === 'split2of3' ? 'Print 3 Holder Cards' : 'Print Digit Book'}
              </button>
              <button
                type="button"
                onClick={() => setDrillingId(null)}
                className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-stone-300 hover:text-white"
              >
                Close Drill
              </button>
            </div>
          </div>

          {/* Paper-read confirmation (D7) */}
          <div className="rounded-xl border border-stone-700 bg-stone-950/80 p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="space-y-2">
                <p className="text-stone-200">
                  {activeDrillEntry.kind === 'split2of3'
                    ? 'Take any two printed Holder Cards, confirm their shared theme section matches word-for-word, decode Parts A, B, and C from paper using your printed Paper Decoder Card (dropping each part’s final Luhn check digit), and add (A + B + C) mod 10.'
                    : activeDrillEntry.kind === 'alpha36'
                      ? 'Read your printed Digit Book sheet, decode each line using your printed Paper Decoder Card, verify & drop each line’s final Luhn check digit, and convert 2-digit pairs (00–35) to UPPERCASE A–Z / 0–9.'
                      : 'Read your printed Digit Book sheet, decode each line using your printed Paper Decoder Card, verify & drop each line’s final Luhn check digit, and enter the recovered digits below.'}
                </p>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-amber-200">
                  <input
                    type="checkbox"
                    checked={drillPaperConfirmed}
                    onChange={(e) => setDrillPaperConfirmed(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  I am decoding from my printed (or handwritten) sheet, not from the screen.
                </label>
              </div>
            </div>
          </div>

          {/* Pair Selector for 2-of-3 Split (still hides on-screen words!) */}
          {activeDrillEntry.kind === 'split2of3' && (
            <div className="space-y-3">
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
                      Printed Holders {pk} {passed ? '✓' : '(untested)'}
                    </button>
                  );
                })}
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-800 bg-stone-950/60 px-3 py-2 text-xs text-stone-200">
                <input
                  type="checkbox"
                  checked={drillSharedChecked}
                  onChange={(e) => setDrillSharedChecked(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                I compared the shared theme section on printed Holders {drillPair} by eye and
                confirmed the words match identically.
              </label>
            </div>
          )}

          {/* Once verified, show clear completion + 1-click Next Entry button so you never type the next secret into the wrong box */}
          {isDrillCompleteView ? (
            <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4">
              <div className="flex items-start gap-2.5 text-sm text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-bold">
                    “{activeDrillEntry.label}” is verified from paper!
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-200/80">
                    {nextUnverifiedEntry
                      ? `Next up: verify “${nextUnverifiedEntry.label}” from your printed page.`
                      : 'Every entry in your Digit Book is now verified and ready to store safely.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {nextUnverifiedEntry ? (
                  <button
                    type="button"
                    onClick={() => startPaperDrill(nextUnverifiedEntry)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Next: Verify “{nextUnverifiedEntry.label}” →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDrillingId(null)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-stone-950 transition hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    All Verified — Close Drill
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDrillRetesting(true);
                    setDrillFeedback(null);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3.5 text-xs font-semibold text-stone-300 hover:text-white"
                >
                  Test “{activeDrillEntry.label}” Again
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Type Recovered Secret */}
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={drillInput}
                  onChange={(e) => setDrillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleVerifyDrill(activeDrillEntry);
                    }
                  }}
                  placeholder={
                    activeDrillEntry.kind === 'alpha36'
                      ? `Type decoded key for "${activeDrillEntry.label}"...`
                      : `Type decoded digits for "${activeDrillEntry.label}"...`
                  }
                  className="h-11 flex-1 rounded-xl border border-stone-700 bg-stone-950 px-3.5 font-mono text-base text-amber-200 placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => handleVerifyDrill(activeDrillEntry)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-stone-950 transition hover:bg-emerald-400"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Verify Paper Decode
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
            </>
          )}

          {/* Collapsed by default — encourage using the printed Paper Decoder Card */}
          <div>
            <button
              type="button"
              onClick={() => setShowPracticeTables((s) => !s)}
              className="text-xs font-medium text-stone-400 underline underline-offset-2 hover:text-amber-300"
            >
              {showPracticeTables
                ? 'Hide on-screen tables (use your printed Paper Decoder Card)'
                : 'Need a peek? Show reference tables on screen'}
            </button>
            {showPracticeTables && (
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

      {/* Entries List (Screen view — masks the entry currently under Paper Drill!) */}
      <section className="no-print space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-200">
            2. Print Sheet, Then Run Paper Drill ({verifiedCount}/{entries.length} verified)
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
            No entries in memory yet. Add a numeric PIN, a 36-symbol recovery key, or a 2-of-3 hand
            split above—then print and prove you can decode it from paper.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {entries.map((entry) => {
              const isBeingDrilled = drillingId === entry.id;
              return (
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
                          {entry.verified ? 'Verified From Paper ✓' : 'Unverified Draft'}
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
                        title="Remove entry from memory"
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* D8 In-app-only glance-obscurity warning badge on every unsplit card */}
                  {entry.kind !== 'split2of3' && (
                    <p className="mt-2 rounded-lg border border-amber-500/25 bg-amber-950/25 px-2.5 py-1.5 text-[11px] text-amber-200/90">
                      <strong>Unsplit (glance-only obscurity):</strong> Public table offers no
                      cryptographic protection—keep sheet separate from Paper Card.
                    </p>
                  )}

                  {/* D7: Hide on-screen disguised preview while this entry is in Paper Recovery Drill! */}
                  {isBeingDrilled ? (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-amber-500/40 bg-stone-950/80 p-3 text-xs text-amber-200/90">
                      <EyeOff className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>
                        Disguised words hidden during Paper Recovery Drill — read from your printed
                        sheet!
                      </span>
                    </div>
                  ) : entry.kind === 'split2of3' && entry.split ? (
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
                      onClick={() => startPaperDrill(entry)}
                      className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                        entry.verified
                          ? 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                          : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {entry.verified ? 'Re-Run Paper Drill' : 'Run Paper Drill'}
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
              );
            })}
          </div>
        )}
      </section>

      {/* PRINT-ONLY SHEET 1: Consolidated Digit Book (D8: NEVER prints any Katapayadi/obscurity warning!) */}
      {printMode === 'book' && standardEntries.length > 0 && (
        <article className="print-only-card hidden rounded-2xl bg-white p-6 text-stone-900">
          <header className="flex items-start justify-between border-b-2 border-stone-900 pb-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-600">
                Personal Notebook · v2.0
              </p>
              <h1 className="mt-0.5 font-editorial text-2xl font-bold text-stone-950">
                NOTES &amp; LISTS
              </h1>
            </div>
            <div className="text-right font-mono text-[11px] text-stone-600">
              <div>{new Date().toLocaleDateString()}</div>
            </div>
          </header>

          <div className="mt-5 space-y-5">
            {standardEntries.map((entry, idx) => (
              <section key={entry.id} className="rounded-xl border border-stone-400 p-4">
                <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2">
                  <h2 className="font-editorial text-base font-bold text-stone-950">
                    {idx + 1}. {entry.label}
                  </h2>
                  <span className="font-mono text-[11px] font-bold uppercase">
                    {entry.verified
                      ? '[VERIFIED ✓]'
                      : '[UNVERIFIED DRAFT — COMPLETE PAPER DRILL]'}
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5 font-editorial text-lg leading-relaxed text-stone-900">
                  {(entry.lineTexts ?? []).map((line, li) => (
                    <p key={li}>{line}</p>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-stone-500">
                  <span>{entry.kind === 'alpha36' ? 'Format: A36' : 'Format: N10'}</span>
                  <span>
                    {entry.verified
                      ? `[✓] Paper drill checked: ${entry.verifiedAt ?? new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}`
                      : '[ ] Paper drill checked: ____/____/______'}
                  </span>
                </div>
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
                    {activeSplitPrint.label} · Copy {holder.holderNumber} of 3
                  </p>
                  <h1 className="mt-0.5 font-editorial text-2xl font-bold text-stone-950">
                    {holder.name} — Personal Notes
                  </h1>
                </div>
                <div className="font-mono text-[11px] font-bold uppercase">
                  {activeSplitPrint.verified
                    ? '[ALL 3 PAIRS VERIFIED ✓]'
                    : '[UNVERIFIED DRAFT — COMPLETE PAPER DRILL]'}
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

              <footer className="mt-6 flex items-center justify-between border-t border-stone-300 pt-2.5 text-[10px] text-stone-600">
                <span>Copy {holder.holderNumber} of 3</span>
                <span>
                  {activeSplitPrint.verified
                    ? `[✓] Pair drill checked: ${activeSplitPrint.verifiedAt ?? new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}`
                    : '[ ] Pair drill checked: ____/____/______'}
                </span>
              </footer>
            </article>
          ))}
        </div>
      )}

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
