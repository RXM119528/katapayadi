import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Printer,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  formatSlotWord,
  formatSolutionPlainText,
  solveDisguise,
  THEMES,
  type DisguiseTheme,
  type DisguiseWordSlot,
} from '../core/dictionary.ts';
import {
  ALPHA36_CHARS,
  annotateWord,
  isSinglePlainWord,
  secretToDigits,
  wordToDigits,
  type EncodingMode,
  type InputFormat,
} from '../core/katapayadi.ts';
import { ConsonantTable } from './ConsonantTable.tsx';

export interface SharedCipherConfig {
  mode: EncodingMode;
  format: InputFormat;
  tableShift: number;
  keyDigits: string;
  useCheckDigits: boolean;
}

interface DisguiseStudioProps {
  secretInput: string;
  onSecretInputChange: (value: string) => void;
  theme: DisguiseTheme;
  onThemeChange: (theme: DisguiseTheme) => void;
  config: SharedCipherConfig;
  onConfigChange: (patch: Partial<SharedCipherConfig>) => void;
  onSendToDecoder: (disguisedText: string) => void;
  onOpenPaperCard: () => void;
}

const PRESETS: {
  label: string;
  value: string;
  format: InputFormat;
  mode: EncodingMode;
  theme: DisguiseTheme;
  useCheckDigits: boolean;
  openAdvanced?: boolean;
}[] = [
  {
    label: '2891 (4-digit PIN)',
    value: '2891',
    format: 'digits',
    mode: 'dense',
    theme: 'travel',
    useCheckDigits: false,
  },
  {
    label: '4165 (Grocery PIN)',
    value: '4165',
    format: 'digits',
    mode: 'dense',
    theme: 'grocery',
    useCheckDigits: false,
  },
  {
    label: '849201 (6-digit code)',
    value: '849201',
    format: 'digits',
    mode: 'dense',
    theme: 'poem',
    useCheckDigits: false,
  },
  {
    label: 'Alphanumeric (A3K9X)',
    value: 'A3K9X',
    format: 'alpha36',
    mode: 'dense',
    theme: 'recipe',
    useCheckDigits: true,
  },
];

export function DisguiseStudio({
  secretInput,
  onSecretInputChange,
  theme,
  onThemeChange,
  config,
  onConfigChange,
  onSendToDecoder,
  onOpenPaperCard,
}: DisguiseStudioProps) {
  const [seed, setSeed] = useState(42);
  const [showXray, setShowXray] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copied, setCopied] = useState(false);
  const [puzzleCopied, setPuzzleCopied] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<{ char: string; digit: string } | null>(null);

  const [customOverrides, setCustomOverrides] = useState<Record<string, string>>({});
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [customWordInput, setCustomWordInput] = useState('');

  const {
    digits: rawSecretDigits,
    normalizedInput,
    notice: inputNotice,
    error: inputError,
  } = useMemo(() => secretToDigits(secretInput, config.format), [secretInput, config.format]);

  const alpha36Breakdown = useMemo(() => {
    if (config.format !== 'alpha36' || inputError || !normalizedInput) return [];
    return [...normalizedInput].map((ch) => {
      const idx = ALPHA36_CHARS.indexOf(ch);
      return { char: ch, code: String(idx).padStart(2, '0') };
    });
  }, [config.format, inputError, normalizedInput]);

  const activeAlpha36Set = useMemo(
    () => new Set(alpha36Breakdown.map((item) => item.char)),
    [alpha36Breakdown],
  );

  useEffect(() => {
    setCustomOverrides({});
    setActiveSlotId(null);
  }, [rawSecretDigits, config.keyDigits, config.mode, theme, config.tableShift, config.useCheckDigits, seed]);

  const baseSolution = useMemo(
    () =>
      solveDisguise({
        digits: rawSecretDigits,
        mode: config.mode,
        theme,
        tableShift: config.tableShift,
        keyDigits: config.keyDigits,
        useCheckDigits: config.useCheckDigits,
        seed,
      }),
    [rawSecretDigits, config.keyDigits, config.mode, theme, config.tableShift, config.useCheckDigits, seed],
  );

  const resolvedLines: DisguiseWordSlot[][] = useMemo(
    () =>
      baseSolution.lines.map((line) =>
        line.map((slot) => ({
          ...slot,
          word: customOverrides[slot.id] ?? slot.word,
        })),
      ),
    [baseSolution.lines, customOverrides],
  );

  const resolvedPlainText = useMemo(
    () => formatSolutionPlainText(resolvedLines, theme),
    [resolvedLines, theme],
  );

  const activeSlot = useMemo(() => {
    if (!activeSlotId) return null;
    for (const line of resolvedLines) {
      for (const slot of line) {
        if (slot.id === activeSlotId) return slot;
      }
    }
    return null;
  }, [activeSlotId, resolvedLines]);

  const customWordDigits = useMemo(() => {
    if (!customWordInput.trim()) return '';
    return wordToDigits(customWordInput.trim(), config.mode, config.tableShift);
  }, [customWordInput, config.mode, config.tableShift]);

  const customWordIsPlain = isSinglePlainWord(customWordInput.trim());
  const customWordValid = Boolean(
    activeSlot && customWordIsPlain && customWordDigits === activeSlot.digits,
  );

  // Build concise inline 3-step pencil decode preview for the first line
  const firstLineWords = useMemo(() => {
    const firstLine = resolvedLines[0] ?? [];
    return firstLine.map((slot, idx) => {
      const display = formatSlotWord(slot.word, idx === 0, theme);
      const letters = annotateWord(display, config.mode, config.tableShift);
      const kept = letters.filter((l) => l.role === 'digit');
      return { display, letters, kept };
    });
  }, [resolvedLines, theme, config.mode, config.tableShift]);

  const handleCopy = async () => {
    if (!resolvedPlainText) return;
    try {
      await navigator.clipboard.writeText(resolvedPlainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleCopyMiniPuzzle = async () => {
    if (!resolvedPlainText) return;
    const singleLine = resolvedPlainText.replace(/\n+/g, ' / ');
    const shiftNote =
      config.tableShift !== 0 ? ` (Hint: table rotated +${config.tableShift})` : '';
    const modeNote =
      config.mode === 'natural'
        ? 'use only the 1st consonant of each word'
        : 'cross out vowels (A E I O U Y) and map every consonant';
    const puzzle = [
      `Can you decode my 683 CE Katapayadi code?`,
      `"${singleLine}"${shiftNote}`,
      ``,
      `Rule: ${modeNote} using 2 alphabetical rows (1–9, 0).`,
      `Decode it or disguise your own number: https://rxm119528.github.io/katapayadi/`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(puzzle);
      setPuzzleCopied(true);
      window.setTimeout(() => setPuzzleCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const applySlotWord = (slotId: string, newWord: string) => {
    setCustomOverrides((prev) => ({ ...prev, [slotId]: newWord.toLowerCase() }));
    setActiveSlotId(null);
    setCustomWordInput('');
  };

  const isPureMode = config.tableShift === 0 && !config.keyDigits.trim();
  const hasAdvancedActive =
    config.mode !== 'dense' ||
    config.useCheckDigits ||
    config.tableShift !== 0 ||
    Boolean(config.keyDigits);
  const activeThemeMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0]!;

  // Explicit 1-click helper when strict validation rejects letters in Digits mode or lowercase in Alphanumeric mode
  const upperCandidate = secretInput.toUpperCase();
  const alpha36IfUpper = useMemo(
    () => (inputError && secretInput.trim() ? secretToDigits(upperCandidate, 'alpha36') : null),
    [inputError, secretInput, upperCandidate],
  );
  const canSwitchToAlpha36 =
    Boolean(inputError) &&
    config.format === 'digits' &&
    Boolean(alpha36IfUpper && !alpha36IfUpper.error);
  const canUppercaseAlpha36 =
    Boolean(inputError) &&
    config.format === 'alpha36' &&
    upperCandidate !== secretInput &&
    Boolean(alpha36IfUpper && !alpha36IfUpper.error);
  const previewUpper =
    upperCandidate.trim().length > 16
      ? `${upperCandidate.trim().slice(0, 16)}…`
      : upperCandidate.trim();

  return (
    <div className="space-y-5">
      {/* Main Split-Pane Studio (Simple by Default) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT PANE: Simple Secret Input + Collapsible Advanced Drawer */}
        <section className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-stone-100">1. Quick Playground</h2>
              <p className="text-xs text-stone-400">
                5-second visual demo — use <strong>Digit Book</strong> for verified real backups.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              Demo Mode
            </span>
          </div>

          <div className="space-y-2.5">
            {/* Format Toggle surfaced right above the input so letters are never hidden in Advanced */}
            <div
              role="group"
              aria-label="Secret format"
              className="grid grid-cols-2 gap-1.5 rounded-xl border border-stone-800 bg-stone-950/90 p-1"
            >
              {(
                [
                  { id: 'digits', label: 'Numbers (0–9)' },
                  { id: 'alpha36', label: 'Letters & Numbers (0–9, A–Z)' },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onConfigChange({ format: fmt.id })}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    config.format === fmt.id
                      ? 'bg-amber-500 text-stone-950 shadow-sm'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            {config.format === 'digits' ? (
              <input
                type="text"
                inputMode="numeric"
                aria-label="Secret number to disguise"
                value={secretInput}
                onChange={(e) => onSecretInputChange(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                placeholder="e.g. 2891"
                className="h-14 w-full rounded-xl border border-stone-700/90 bg-stone-950/80 px-4 font-mono text-2xl font-bold tracking-[0.22em] text-amber-200 placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:text-stone-600 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
            ) : (
              <textarea
                aria-label="Secret to disguise"
                rows={config.format === 'hex' ? 3 : 2}
                value={secretInput}
                onChange={(e) => onSecretInputChange(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                placeholder={
                  config.format === 'alpha36'
                    ? 'e.g. MAREEDU or A3K9X-M2P7Q (UPPERCASE A–Z & 0–9)'
                    : 'e.g. meet9pm'
                }
                className="w-full rounded-xl border border-stone-700/90 bg-stone-950/80 px-3.5 py-2.5 font-mono text-base text-amber-100 placeholder:text-stone-600 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
            )}

            {inputError && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200"
              >
                <p>{inputError}</p>
                {canSwitchToAlpha36 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (upperCandidate !== secretInput) {
                        onSecretInputChange(upperCandidate);
                      }
                      onConfigChange({ format: 'alpha36' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {upperCandidate !== secretInput
                      ? `Switch to Letters & Numbers (${previewUpper})`
                      : 'Switch to Letters & Numbers (0–9, A–Z)'}
                  </button>
                )}
                {canUppercaseAlpha36 && (
                  <button
                    type="button"
                    onClick={() => onSecretInputChange(upperCandidate)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Convert to UPPERCASE ({previewUpper})
                  </button>
                )}
              </div>
            )}
            {inputNotice && !inputError && <p className="text-xs text-amber-300/90">{inputNotice}</p>}
          </div>

          {/* Quick 1-Click Presets */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Quick examples
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    onSecretInputChange(p.value);
                    onThemeChange(p.theme);
                    onConfigChange({
                      format: p.format,
                      mode: p.mode,
                      useCheckDigits: p.useCheckDigits,
                    });
                    if (p.openAdvanced) setShowAdvanced(true);
                  }}
                  className="rounded-lg border border-stone-800 bg-stone-900/70 px-2.5 py-1 text-xs font-medium text-stone-300 transition hover:border-amber-500/50 hover:text-amber-200"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Instant 3-Step "How to Decode With a Pencil" Walkthrough */}
          {firstLineWords.length > 0 && (
            <div className="rounded-xl border border-amber-500/25 bg-stone-950/70 p-3.5 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-amber-300">
                <Pencil className="h-3.5 w-3.5" />
                How to decode {resolvedLines.length > 1 ? 'Line 1 ' : ''}with a pencil later:
              </p>
              <ol className="mt-2 space-y-1.5 text-stone-300">
                <li>
                  <strong className="text-stone-100">1. Cross out vowels</strong> (
                  <span className="font-mono text-stone-400">A E I O U Y</span>):{' '}
                  <span className="ml-1 inline-flex flex-wrap gap-1.5 font-mono">
                    {firstLineWords.map((w, wi) => (
                      <span key={wi}>
                        {w.letters.map((l, li) =>
                          l.role === 'digit' ? (
                            <strong key={li} className="text-amber-300">
                              {l.char.toUpperCase()}
                            </strong>
                          ) : (
                            <span key={li} className="text-stone-600 line-through">
                              {l.char.toLowerCase()}
                            </span>
                          ),
                        )}
                      </span>
                    ))}
                  </span>
                </li>
                <li>
                  <strong className="text-stone-100">2. Match letters in the 2-row table</strong>{' '}
                  below →{' '}
                  <span className="font-mono font-bold text-emerald-300">
                    {firstLineWords
                      .flatMap((w) => w.kept.map((k) => `${k.char.toUpperCase()}=${k.digit}`))
                      .join(' · ')}
                  </span>
                </li>
                <li>
                  <strong className="text-stone-100">3. {config.format === 'alpha36' ? 'Pair up 2 digits (00–35)' : 'Done!'}</strong>{' '}
                  {config.format === 'alpha36' ? (
                    <>
                      using the chart below →{' '}
                      <span className="font-mono font-bold text-amber-300">
                        {alpha36Breakdown
                          .slice(0, 10)
                          .map((item) => `${item.code}=${item.char}`)
                          .join(' · ')}
                        {alpha36Breakdown.length > 10 ? ' · …' : ''}
                      </span>
                    </>
                  ) : isPureMode ? (
                    'You only need the disguised words + the 2-row alphabet.'
                  ) : (
                    `Using your personal Shift +${config.tableShift}${config.keyDigits ? ` & Mod-10 key` : ''}.`
                  )}
                </li>
              </ol>
            </div>
          )}

          {/* Collapsible Advanced Options (Everything Power-User Lives Here) */}
          <div className="rounded-xl border border-stone-800 bg-stone-950/50">
            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-stone-200"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
                Advanced Options
                {hasAdvancedActive && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    Active
                  </span>
                )}
              </span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4 text-stone-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-stone-400" />
              )}
            </button>

            {showAdvanced && (
              <div className="space-y-4 border-t border-stone-800 px-3.5 py-3.5 text-xs">
                {/* Density Mode */}
                <div className="space-y-1.5">
                  <span className="font-semibold text-stone-300">Encoding Mode</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onConfigChange({ mode: 'dense' })}
                      className={`rounded-lg border p-2 text-left transition ${
                        config.mode === 'dense'
                          ? 'border-amber-500/70 bg-amber-500/10'
                          : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                      }`}
                    >
                      <p className="font-bold text-stone-100">Dense</p>
                      <p className="text-[10px] text-stone-400">Every consonant = 1 digit</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onConfigChange({ mode: 'natural' })}
                      className={`rounded-lg border p-2 text-left transition ${
                        config.mode === 'natural'
                          ? 'border-amber-500/70 bg-amber-500/10'
                          : 'border-stone-800 bg-stone-950/60 hover:border-stone-700'
                      }`}
                    >
                      <p className="font-bold text-stone-100">Natural</p>
                      <p className="text-[10px] text-stone-400">1st consonant/word (long keys)</p>
                    </button>
                  </div>
                </div>

                {/* Check digit */}
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-800 bg-stone-950/60 px-3 py-2">
                  <span className="text-stone-300">
                    Add Mod-10 typo check digit{config.mode === 'natural' ? ' (per line)' : ''}
                  </span>
                  <input
                    type="checkbox"
                    checked={config.useCheckDigits}
                    onChange={(e) => onConfigChange({ useCheckDigits: e.target.checked })}
                    className="h-4 w-4 accent-amber-500"
                  />
                </label>

                {/* Personal Puzzle Shift (Playground only) */}
                <div className="space-y-2.5 border-t border-stone-800 pt-3">
                  <p className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <Lock className="h-3.5 w-3.5" />
                    Puzzle Shift (Playground Only — Not Cryptographic)
                  </p>
                  <p className="text-[11px] text-stone-400">
                    Short keys &amp; shifts can be brute-forced on long notes. For real backups, use{' '}
                    <strong>Digit Book</strong> + physical separation or <strong>2-of-3 Split</strong>.
                  </p>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label htmlFor="table-shift" className="text-stone-300">
                        Rotate 2-Row Table
                      </label>
                      <span className="font-mono font-bold text-amber-300">
                        +{config.tableShift}
                      </span>
                    </div>
                    <input
                      id="table-shift"
                      type="range"
                      min={0}
                      max={9}
                      value={config.tableShift}
                      onChange={(e) => onConfigChange({ tableShift: Number(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="digit-key" className="text-stone-300">
                      Personal Mod-10 Digit Key (Vigenère Shift)
                    </label>
                    <input
                      id="digit-key"
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      value={config.keyDigits}
                      onChange={(e) =>
                        onConfigChange({ keyDigits: e.target.value.replace(/\D/g, '') })
                      }
                      placeholder="Optional digits, e.g. 314"
                      className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 font-mono text-xs text-amber-100 placeholder:font-sans placeholder:text-stone-500 outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANE: Disguise Builder & Lego-Brick Word Swapper */}
        <section className="flex flex-col space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-stone-100">2. Your Disguised Words</h2>
              <p className="text-xs text-stone-400">
                Pick a style, shuffle, or click any word to swap it for another match.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowXray((x) => !x)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  showXray
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                    : 'border-stone-700 bg-stone-900 text-stone-300 hover:text-white'
                }`}
              >
                {showXray ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showXray ? 'X-Ray On' : 'Clean View'}
              </button>
              <button
                type="button"
                onClick={() => setSeed((s) => s + 17)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </button>
            </div>
          </div>

          {/* Theme Selector */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onThemeChange(t.id)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  theme === t.id
                    ? 'border-amber-500 bg-amber-500/15 text-amber-100'
                    : 'border-stone-800 bg-stone-950/50 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                }`}
              >
                <span className="block text-xs font-bold">{t.name}</span>
                <span className="mt-0.5 block truncate text-[10px] opacity-75">{t.tagline}</span>
              </button>
            ))}
          </div>

          {/* Disguise Paper Canvas */}
          <div className="flex-1 rounded-2xl border border-stone-700/70 bg-[#14100d] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between border-b border-stone-800/80 pb-2.5">
              <span className="font-editorial text-sm italic text-amber-200/90">
                {activeThemeMeta.headerPreview}
              </span>
              <span className="font-mono text-[11px] text-stone-500">
                {baseSolution.slots.length} words · {baseSolution.encodedDigitsWithChecks.length}{' '}
                digits
              </span>
            </div>

            {resolvedLines.length === 0 ? (
              <div className="py-10 text-center text-sm text-stone-500">
                Type a number on the left to disguise it as a {activeThemeMeta.name.toLowerCase()}.
              </div>
            ) : !showXray ? (
              <div className="space-y-2 py-2 font-editorial text-xl leading-relaxed text-stone-100">
                {resolvedLines.map((line, lineIdx) => (
                  <p key={lineIdx}>
                    {activeThemeMeta.linePrefix}
                    {line
                      .map((slot, idx) => formatSlotWord(slot.word, idx === 0, theme))
                      .join(theme === 'grocery' ? ', ' : ' ')}
                  </p>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {resolvedLines.map((line, lineIdx) => (
                  <div key={lineIdx} className="flex flex-wrap items-start gap-2">
                    {config.mode === 'natural' && (
                      <span className="mt-2.5 w-6 shrink-0 font-mono text-[11px] text-stone-500">
                        L{lineIdx + 1}
                      </span>
                    )}
                    {line.map((slot, idx) => {
                      const displayWord = formatSlotWord(slot.word, idx === 0, theme);
                      const letters = annotateWord(displayWord, config.mode, config.tableShift);
                      const isSelected = activeSlotId === slot.id;

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => {
                            setActiveSlotId(isSelected ? null : slot.id);
                            setCustomWordInput('');
                          }}
                          title={`Encodes "${slot.digits}" — click to swap word`}
                          className={`group rounded-xl border px-3.5 py-2 text-left transition ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/30'
                              : slot.isCheckDigitSlot
                                ? 'border-emerald-500/40 bg-emerald-950/25 hover:border-emerald-400'
                                : 'border-stone-800 bg-stone-900/70 hover:border-amber-500/60'
                          }`}
                        >
                          <div className="flex items-baseline gap-0.5 text-lg font-semibold tracking-wide">
                            {letters.map((l, li) => (
                              <span
                                key={li}
                                onMouseEnter={() => {
                                  if (l.role === 'digit' && l.digit !== undefined) {
                                    setHoveredCell({ char: l.char.toUpperCase(), digit: l.digit });
                                  }
                                }}
                                onMouseLeave={() => setHoveredCell(null)}
                                className="flex flex-col items-center rounded px-0.5 transition hover:bg-amber-500/15"
                              >
                                <span
                                  className={
                                    l.role === 'digit'
                                      ? slot.isCheckDigitSlot
                                        ? 'text-emerald-300'
                                        : 'text-amber-300'
                                      : l.role === 'vowel'
                                        ? 'text-stone-500'
                                        : 'text-stone-400/80'
                                  }
                                >
                                  {l.char}
                                </span>
                                <span
                                  className={`font-mono text-[10px] leading-none ${
                                    l.role === 'digit'
                                      ? slot.isCheckDigitSlot
                                        ? 'font-bold text-emerald-400'
                                        : 'font-bold text-amber-400'
                                      : 'text-transparent select-none'
                                  }`}
                                >
                                  {l.digit ?? '·'}
                                </span>
                              </span>
                            ))}
                          </div>
                          {slot.isCheckDigitSlot && (
                            <span className="mt-1 block text-[9px] font-semibold uppercase tracking-wider text-emerald-400/90">
                              check
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}

            {/* Inline Lego-Brick Word Swapper Drawer */}
            {activeSlot && (
              <div className="mt-4 rounded-xl border border-amber-500/40 bg-stone-950/90 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-amber-200">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-400" />
                    Swap word for digits{' '}
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-amber-300">
                      {activeSlot.digits}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveSlotId(null)}
                    aria-label="Close word swapper"
                    className="rounded p-1 text-stone-400 hover:bg-stone-800 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {activeSlot.alternatives.map((alt) => (
                    <button
                      key={alt.word}
                      type="button"
                      onClick={() => applySlotWord(activeSlot.id, alt.word)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        alt.word === activeSlot.word
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : alt.inTheme
                            ? 'border-stone-700 bg-stone-900 text-stone-200 hover:border-amber-500/60'
                            : 'border-stone-800 bg-stone-950 text-stone-400 hover:border-stone-600 hover:text-stone-200'
                      }`}
                    >
                      {alt.word}
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex gap-2 border-t border-stone-800 pt-2.5">
                  <input
                    type="text"
                    value={customWordInput}
                    onChange={(e) => setCustomWordInput(e.target.value)}
                    placeholder={`Or type any custom word encoding "${activeSlot.digits}"...`}
                    className="h-9 flex-1 rounded-lg border border-stone-700 bg-stone-900 px-3 text-xs text-stone-100 placeholder:text-stone-500 outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    disabled={!customWordValid}
                    onClick={() => applySlotWord(activeSlot.id, customWordInput.trim())}
                    className="rounded-lg bg-amber-500 px-3 text-xs font-bold text-stone-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-800 disabled:text-stone-500"
                  >
                    Use Word
                  </button>
                </div>
                {customWordInput.trim() && (
                  <p
                    className={`mt-1.5 text-[11px] ${
                      customWordValid ? 'text-emerald-400' : 'text-stone-400'
                    }`}
                  >
                    {!customWordIsPlain ? (
                      'Use one plain word: no spaces, hyphens, accents or numbers.'
                    ) : (
                      <>
                        "{customWordInput.trim()}" encodes{' '}
                        <span className="font-mono font-bold">{customWordDigits || '(none)'}</span> —{' '}
                        {customWordValid ? 'Exact match!' : `needs "${activeSlot.digits}"`}
                      </>
                    )}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!resolvedPlainText}
              onClick={handleCopy}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied Clean Text' : 'Copy Text'}
            </button>
            <button
              type="button"
              disabled={!resolvedPlainText}
              onClick={handleCopyMiniPuzzle}
              title="Copy a shareable mini-puzzle for LinkedIn comments, Slack, or friends"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
            >
              {puzzleCopied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Share2 className="h-3.5 w-3.5" />}
              {puzzleCopied ? 'Puzzle Copied!' : 'Copy Mini-Puzzle'}
            </button>
            <button
              type="button"
              disabled={!resolvedPlainText}
              onClick={() => onSendToDecoder(resolvedPlainText)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3.5 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200 disabled:opacity-50"
            >
              Test in Decoder
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenPaperCard}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3.5 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              <Printer className="h-3.5 w-3.5" />
              Paper Card
            </button>
          </div>
        </section>
      </div>

      {/* Live 2-Row Reference Table (illuminates on letter hover!) */}
      <ConsonantTable
        tableShift={config.tableShift}
        highlightDigit={hoveredCell?.digit ?? null}
        highlightLetter={hoveredCell?.char ?? null}
        compact
      />

      {/* Live 00–35 Letter-to-Number Chart (shown automatically in Letters & Numbers mode) */}
      {config.format === 'alpha36' && (
        <section
          aria-label="36-Symbol Letter-to-Number Chart (00–35)"
          className="rounded-2xl border border-amber-500/30 bg-[#1a1511] p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-800 pb-2.5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Letter-to-Number Chart (00–35)
              </h3>
              <p className="mt-0.5 text-[11px] text-stone-400">
                Katapayadi hides digits (0–9), so each character first gets a 2-digit code:{' '}
                <strong className="text-stone-200">0–9 = 00–09</strong>, then{' '}
                <strong className="text-stone-200">A–Z = 10–35</strong> (alphabet position + 9).
              </p>
            </div>
            {alpha36Breakdown.length > 0 && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
                Highlighted = in your secret
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-9 md:grid-cols-12">
            {[...ALPHA36_CHARS].map((ch, idx) => {
              const code = String(idx).padStart(2, '0');
              const isActive = activeAlpha36Set.has(ch);
              return (
                <div
                  key={ch}
                  className={`flex items-center justify-between rounded-lg border px-2 py-1.5 font-mono text-xs transition ${
                    isActive
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100 shadow-sm'
                      : 'border-stone-800/90 bg-stone-950/60 text-stone-400'
                  }`}
                >
                  <span className={isActive ? 'font-bold text-amber-300' : 'font-bold text-stone-200'}>
                    {ch}
                  </span>
                  <span className={isActive ? 'font-bold text-emerald-300' : 'text-stone-500'}>
                    {code}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact Honest Note */}
      <p className="flex items-start gap-2 rounded-xl border border-stone-800/80 bg-stone-950/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-stone-400">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400/80" />
        <span>
          <strong className="text-stone-300">Note on security:</strong> Katapayadi is{' '}
          <em>steganography</em> (hiding that a secret exists in plain sight), not strong
          encryption. Shifting the letter table is a puzzle and adds no real protection. For a code
          you need to keep, use the <strong className="text-stone-300">Digit Book</strong>.
        </span>
      </p>
    </div>
  );
}
