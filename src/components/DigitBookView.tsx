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
import { CHECK_LENGTH } from '../core/paperFormat.ts';
import {
  createSplit2of3,
  MAX_SPLIT_DIGITS,
  SHARE_THEME_MAP,
  type Split2of3Result,
} from '../core/split2of3.ts';
import { ConsonantTable } from './ConsonantTable.tsx';

const MAX_BOOK_ENTRIES = 6;

type EntryKind = 'digits' | 'alpha36' | 'split2of3';

export interface DigitBookEntry {
  id: string;
  /** Shown on screen only: a name like "Phone PIN" on paper would give the secret away. */
  label: string;
  /** Harmless heading printed above the words, so the owner can tell entries apart. */
  paperTitle: string;
  kind: EntryKind;
  theme: DisguiseTheme;
  /** Kept strictly in React memory (no localStorage, IndexedDB, cookies, or URL state). */
  normalizedSecret: string;
  notice?: string;
  /** Standard (digits / alpha36) output */
  lineTexts?: string[];
  groups?: string[];
  /** 2-of-3 split output */
  split?: Split2of3Result;
  /** Whether this entry has been sent to the printer since its words were made */
  printed: boolean;
  /** True once the paper check passes; printing again resets it, because that is a new sheet. */
  verified: boolean;
}

const CODE_ONLY = /[\s-]/g;

/** The check digits of every line, in reading order. They exist only on the sheet. */
function expectedCheckDigits(entry: DigitBookEntry): string {
  const lines = entry.split
    ? (['A', 'B', 'C'] as const).map((l) => entry.split!.parts[l].digitsWithCheck)
    : (entry.groups ?? []);
  return lines.map((l) => l.slice(-CHECK_LENGTH)).join('');
}

function uniquePaperTitle(theme: DisguiseTheme, entries: DigitBookEntry[]): string {
  const base = THEMES.find((t) => t.id === theme)!.headerPreview;
  const used = new Set(entries.map((e) => e.paperTitle));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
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
  /** Clears the Playground and Decode pages too. */
  onWipeEverything: () => void;
}

export function DigitBookView({
  entries,
  onEntriesChange,
  onOpenPaperCard,
  onWipeEverything,
}: DigitBookViewProps) {
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<EntryKind>('digits');
  const [theme, setTheme] = useState<DisguiseTheme>('grocery');
  const [secretInput, setSecretInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Paper check state
  const [drillingId, setDrillingId] = useState<string | null>(null);
  const [drillInput, setDrillInput] = useState('');
  const [drillChecks, setDrillChecks] = useState('');
  const [drillSharedChecked, setDrillSharedChecked] = useState(false);
  const [drillPaperConfirmed, setDrillPaperConfirmed] = useState(false);
  const [drillFeedback, setDrillFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [drillRetesting, setDrillRetesting] = useState(false);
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
          paperTitle: `Number ${split.setNumber}`,
          normalizedSecret: split.secret,
          notice: check.notice,
          split,
          printed: false,
          verified: false,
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

    let solved: ReturnType<typeof solveDigitBookBackup>;
    try {
      solved = solveDigitBookBackup(encoded.digits, format, theme, Date.now() % 100_000);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create this backup.');
      return;
    }
    const entry: DigitBookEntry = {
      id,
      label: cleanLabel,
      kind,
      theme,
      paperTitle: uniquePaperTitle(theme, entries),
      normalizedSecret: encoded.normalizedInput,
      notice: encoded.notice,
      lineTexts: solved.lineTexts,
      groups: solved.groups,
      printed: false,
      verified: false,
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
          const split = createSplit2of3(entry.normalizedSecret);
          return {
            ...entry,
            split,
            paperTitle: `Number ${split.setNumber}`,
            printed: false,
            verified: false,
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
        };
      }),
    );
    if (drillingId === id) {
      setDrillingId(null);
      setDrillInput('');
      setDrillChecks('');
      setDrillFeedback(null);
    }
  };

  const handleDeleteEntry = (id: string) => {
    onEntriesChange(entries.filter((e) => e.id !== id));
    if (drillingId === id) setDrillingId(null);
  };

  const handleClearAllFromMemory = () => {
    onWipeEverything();
    setDrillingId(null);
    setDrillInput('');
    setDrillChecks('');
    setDrillFeedback(null);
    setSecretInput('');
    setLabel('');
    setFormError(null);
    setFormNotice(null);
  };

  const startPaperDrill = (entry: DigitBookEntry) => {
    setDrillingId(entry.id);
    setDrillInput('');
    setDrillChecks('');
    setDrillSharedChecked(false);
    setDrillPaperConfirmed(false);
    setDrillFeedback(null);
    setDrillRetesting(entry.verified);
    setShowPracticeTables(false);
  };

  const handleVerifyDrill = (entry: DigitBookEntry) => {
    const fail = (text: string) => setDrillFeedback({ ok: false, text });
    if (!drillPaperConfirmed) {
      fail('Tick the box to confirm you are reading from paper, not from the screen.');
      return;
    }
    if (entry.kind === 'split2of3' && !drillSharedChecked) {
      fail('Compare the three cards first, then tick the second box.');
      return;
    }
    const code = drillInput.replace(CODE_ONLY, '').toUpperCase();
    const checks = drillChecks.replace(/\D/g, '');
    if (!code || !checks) {
      fail('Fill in both boxes from your paper.');
      return;
    }
    if (code !== entry.normalizedSecret) {
      fail(
        entry.groups && code === entry.groups.join('')
          ? 'Almost! Leave the last two digits of each line out of the code. They go in the second box.'
          : 'That is not the right code. Work through your paper again, one line at a time.',
      );
      return;
    }
    // The code alone proves nothing, because the owner may know it by heart.
    if (checks !== expectedCheckDigits(entry)) {
      fail(
        'The code is right, but the last two digits do not match. Read them from your paper again, line by line.',
      );
      return;
    }
    onEntriesChange(entries.map((e) => (e.id === entry.id ? { ...e, verified: true } : e)));
    setDrillRetesting(false);
    setDrillInput('');
    setDrillChecks('');
    setDrillFeedback(null);
  };

  const triggerPrint = (target: 'book' | { splitEntryId: string }) => {
    setPrintMode(target);
    // Every printout is a new sheet that nobody has checked yet.
    onEntriesChange(
      entries.map((entry) => {
        if (target === 'book' && entry.kind !== 'split2of3') {
          return { ...entry, printed: true, verified: false };
        }
        if (typeof target === 'object' && entry.id === target.splitEntryId) {
          return { ...entry, printed: true, verified: false };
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

  // Explicit 1-click helper when strict validation rejects letters in Digits mode or lowercase in Alphanumeric mode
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
      {/* Banner (screen only) */}
      <div className="no-print flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-[#1a1511] p-4">
        <div className="max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <BookMarked className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-stone-100">
              Digit Book
            </h2>
            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              Nothing is saved
            </span>
          </div>
          <p className="text-xs leading-relaxed text-stone-300">
            Add a code, print it, then check that you can get the code back from the paper. Your
            codes stay on this page only and are gone when you close it.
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
            Decoder Card
          </button>
            <button
              type="button"
              onClick={handleClearAllFromMemory}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 text-xs font-semibold text-rose-200 transition hover:bg-rose-950/60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Wipe Everything
            </button>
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
                1Password / Apple keys (0–9, UPPERCASE A–Z, checked line by line)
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
                3 cards; any 2 give the number back; 1 alone reveals only its length
              </span>
            </button>
          </div>

          {/* Screen-only warning for unsplit entries */}
          {kind !== 'split2of3' && (
            <div
              role="note"
              data-testid="unsplit-obscurity-warning"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-950/35 p-3 text-xs text-amber-100"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p className="leading-relaxed">
                <strong>Glance-only obscurity, not cryptographic protection:</strong> anyone who
                finds this sheet and knows the method can read it. Keep it apart from the Decoder
                Card, or choose <strong>2-of-3 Hand Split</strong> above.{' '}
                <span className="text-amber-300/80">(This warning is never printed.)</span>
              </p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label htmlFor="bk-label" className="mb-1 block text-xs font-medium text-stone-300">
                Name (shown on this screen only)
              </label>
              <input
                id="bk-label"
                type="text"
                maxLength={48}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Phone PIN"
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

      {/* Paper check: hides both the code and the words on screen */}
      {activeDrillEntry && (
        <section
          aria-label="Check your paper"
          className="no-print space-y-4 rounded-2xl border-2 border-amber-500/60 bg-[#1d1711] p-5 shadow-xl"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                <EyeOff className="h-3.5 w-3.5" />
                Words hidden on screen
              </div>
              <h3 className="mt-1.5 text-base font-bold text-white">
                Get “{activeDrillEntry.label}” back from your paper
              </h3>
              <p className="mt-0.5 text-xs text-stone-300">
                Use only your printed (or handwritten) sheet and the Decoder Card. This proves the
                paper works before you rely on it.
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
                Close
              </button>
            </div>
          </div>

          {/* Paper-read confirmation */}
          <div className="rounded-xl border border-stone-700 bg-stone-950/80 p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="space-y-2">
                <p className="text-stone-200">
                  {activeDrillEntry.kind === 'split2of3'
                    ? 'Lay out all three cards. Turn each of the three sections into digits and set aside the last two digits of each. Then add the three numbers column by column, keeping only the last digit of each sum.'
                    : `Find “${activeDrillEntry.paperTitle}” on your sheet. Turn each line into digits and set aside the last two digits of each line. ${
                        activeDrillEntry.kind === 'alpha36'
                          ? 'Then turn the rest into letters and numbers, two digits at a time.'
                          : 'The rest is your code.'
                      }`}
                </p>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-amber-200">
                  <input
                    type="checkbox"
                    checked={drillPaperConfirmed}
                    onChange={(e) => setDrillPaperConfirmed(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  I am reading from my paper, not from the screen.
                </label>
              </div>
            </div>
          </div>

          {activeDrillEntry.kind === 'split2of3' && (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-800 bg-stone-950/60 px-3 py-2 text-xs text-stone-200">
              <input
                type="checkbox"
                checked={drillSharedChecked}
                onChange={(e) => setDrillSharedChecked(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              All three cards have the same number at the top, and each section has exactly the same
              words on both cards that carry it.
            </label>
          )}

          {/* Finished: offer the next unchecked entry */}
          {isDrillCompleteView ? (
            <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4">
              <div className="flex items-start gap-2.5 text-sm text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-bold">
                    “{activeDrillEntry.label}” works from paper!
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-200/80">
                    {nextUnverifiedEntry
                      ? `Tick the small box on that sheet. Next: “${nextUnverifiedEntry.label}”.`
                      : 'Tick the small box on that sheet. Every entry now works from paper.'}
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
                    Next: check “{nextUnverifiedEntry.label}” →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDrillingId(null)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-stone-950 transition hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Done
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
                  Check again
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-56 flex-1">
                  <label htmlFor="drill-code" className="mb-1 block text-xs font-medium text-stone-300">
                    The code you worked out
                  </label>
                  <input
                    id="drill-code"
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
                    placeholder="From paper"
                    className="h-11 w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 font-mono text-base text-amber-200 placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 outline-none focus:border-amber-500"
                  />
                </div>
                <div className="min-w-56 flex-1">
                  <label htmlFor="drill-checks" className="mb-1 block text-xs font-medium text-stone-300">
                    {activeDrillEntry.kind === 'split2of3'
                      ? 'Last two digits of Market List, Soup, Field Notes'
                      : 'Last two digits of each line, in order'}
                  </label>
                  <input
                    id="drill-checks"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={drillChecks}
                    onChange={(e) => setDrillChecks(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleVerifyDrill(activeDrillEntry);
                      }
                    }}
                    placeholder="e.g. 41 07"
                    className="h-11 w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 font-mono text-base text-amber-200 placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 outline-none focus:border-amber-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleVerifyDrill(activeDrillEntry)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-500 px-5 text-xs font-bold text-stone-950 transition hover:bg-emerald-400"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Check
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

          {/* Collapsed by default so people try the printed Decoder Card first */}
          <div>
            <button
              type="button"
              onClick={() => setShowPracticeTables((s) => !s)}
              className="text-xs font-medium text-stone-400 underline underline-offset-2 hover:text-amber-300"
            >
              {showPracticeTables
                ? 'Hide the tables'
                : 'No Decoder Card at hand? Show the tables here'}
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
            2. Print, then check your paper ({verifiedCount}/{entries.length} checked)
          </h3>
          {entries.length > 0 && verifiedCount < entries.length && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Not safe to rely on until checked
            </span>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-800 bg-stone-950/40 p-8 text-center text-sm text-stone-500">
            No entries in memory yet. Add a numeric PIN, a 36-symbol recovery key, or a 2-of-3 hand
            split above.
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
                          {entry.verified ? 'Checked from paper ✓' : 'Not checked yet'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-400">
                        {entry.kind === 'split2of3'
                          ? `Three cards, all marked “${entry.paperTitle.replace('Number', 'No.')}” on paper`
                          : `On paper this is “${entry.paperTitle}” · ${entry.lineTexts?.length ?? 0} line(s)`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleRerollEntry(entry.id)}
                        title="Generate new disguised words (print and check again afterwards)"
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

                  {/* Screen-only warning on every unsplit entry */}
                  {entry.kind !== 'split2of3' && (
                    <p className="mt-2 rounded-lg border border-amber-500/25 bg-amber-950/25 px-2.5 py-1.5 text-[11px] text-amber-200/90">
                      Anyone who knows the method can read this sheet. Keep it apart from the Decoder
                      Card.
                    </p>
                  )}

                  {/* Hide the words while this entry is being checked from paper */}
                  {isBeingDrilled ? (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-amber-500/40 bg-stone-950/80 p-3 text-xs text-amber-200/90">
                      <EyeOff className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>
                        Words hidden while you check your paper.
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
                      {entry.verified ? 'Check again' : 'Check my paper'}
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

      {/* PRINT-ONLY SHEET 1: must read as an ordinary list. No entry names, stamps, formats or
          version numbers. The empty square is for the owner to tick after checking the paper. */}
      {printMode === 'book' && standardEntries.length > 0 && (
        <article className="print-only-card hidden rounded-2xl bg-white p-6 text-stone-900">
          <h1 className="border-b-2 border-stone-900 pb-3 font-editorial text-2xl font-bold text-stone-950">
            Notes &amp; Lists
          </h1>
          <div className="mt-5 space-y-5">
            {standardEntries.map((entry) => (
              <section key={entry.id} className="break-inside-avoid rounded-xl border border-stone-400 p-4">
                <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2">
                  <h2 className="font-editorial text-base font-bold text-stone-950">
                    {entry.paperTitle}
                  </h2>
                  <span className="h-3.5 w-3.5 border border-stone-500" />
                </div>
                <ol className="mt-2.5 list-decimal space-y-1.5 pl-6 font-editorial text-lg leading-relaxed text-stone-900">
                  {(entry.lineTexts ?? []).map((line, li) => (
                    <li key={li}>{line}</li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </article>
      )}

      {/* PRINT-ONLY SHEET 2: three separate cards. The headings tell the parts apart. */}
      {activeSplitPrint && activeSplitPrint.split && (
        <div className="hidden print:block">
          {activeSplitPrint.split.holders.map((holder) => (
            <article
              key={holder.holderNumber}
              className="print-only-card print-page-break mb-6 rounded-2xl bg-white p-6 text-stone-900"
            >
              <header className="flex items-center justify-between border-b-2 border-stone-900 pb-3">
                <h1 className="font-editorial text-2xl font-bold text-stone-950">Notes &amp; Lists</h1>
                <div className="flex items-center gap-3 font-mono text-sm">
                  <span>No. {holder.setNumber}</span>
                  <span className="h-3.5 w-3.5 border border-stone-500" />
                </div>
              </header>
              <div className="mt-5 space-y-5">
                {holder.parts.map((part) => (
                  <section key={part.label} className="rounded-xl border border-stone-400 p-4">
                    <h2 className="font-editorial text-lg font-bold italic text-stone-900">
                      {SHARE_THEME_MAP[part.label].title}
                    </h2>
                    <p className="mt-2 font-editorial text-xl leading-relaxed text-stone-950">
                      {part.disguisedText}
                    </p>
                  </section>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {splitEntries.length > 0 && (
        <p className="no-print text-center text-xs text-stone-500">
          Give the three cards to three different people or places. Any two of them bring the number
          back.
        </p>
      )}
    </div>
  );
}
