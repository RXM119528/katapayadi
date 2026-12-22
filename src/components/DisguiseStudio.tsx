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
  Printer,
  Shuffle,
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
  annotateWord,
  applyDigitKey,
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

const PRESETS: { label: string; value: string; format: InputFormat; mode: EncodingMode }[] = [
  { label: '4-Digit PIN (4165)', value: '4165', format: 'digits', mode: 'dense' },
  { label: 'Safe Combo (849201)', value: '849201', format: 'digits', mode: 'dense' },
  { label: 'Short Note (meet9pm)', value: 'meet9pm', format: 'text', mode: 'natural' },
  {
    label: '128-Bit Recovery Key',
    value: '9f86d081884c7d659a2feaa0c55ad015',
    format: 'hex',
    mode: 'natural',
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
  const [showProtection, setShowProtection] = useState(false);
  const [copied, setCopied] = useState(false);

  // User word overrides by slot id
  const [customOverrides, setCustomOverrides] = useState<Record<string, string>>({});
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [customWordInput, setCustomWordInput] = useState('');

  const { digits: rawSecretDigits, error: inputError } = useMemo(
    () => secretToDigits(secretInput, config.format),
    [secretInput, config.format],
  );

  const shiftedDigits = useMemo(
    () => applyDigitKey(rawSecretDigits, config.keyDigits, 'encode'),
    [rawSecretDigits, config.keyDigits],
  );

  // Reset slot overrides whenever structural inputs change
  useEffect(() => {
    setCustomOverrides({});
    setActiveSlotId(null);
  }, [shiftedDigits, config.mode, theme, config.tableShift, config.useCheckDigits, seed]);

  const baseSolution = useMemo(
    () =>
      solveDisguise({
        digits: shiftedDigits,
        mode: config.mode,
        theme,
        tableShift: config.tableShift,
        useCheckDigits: config.useCheckDigits,
        seed,
      }),
    [shiftedDigits, config.mode, theme, config.tableShift, config.useCheckDigits, seed],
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

  const customWordValid = Boolean(activeSlot && customWordDigits === activeSlot.digits);

  const handleCopy = async () => {
    if (!resolvedPlainText) return;
    try {
      await navigator.clipboard.writeText(resolvedPlainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const applySlotWord = (slotId: string, newWord: string) => {
    setCustomOverrides((prev) => ({ ...prev, [slotId]: newWord.toLowerCase() }));
    setActiveSlotId(null);
    setCustomWordInput('');
  };

  const isPureMode = config.tableShift === 0 && !config.keyDigits.trim();
  const activeThemeMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0]!;

  return (
    <div className="space-y-5">
      {/* Honest Steganography vs Encryption Banner */}
      <div
        className={`flex items-start gap-3 rounded-2xl border p-3.5 text-xs ${
          isPureMode
            ? 'border-amber-500/35 bg-amber-950/25 text-amber-100/90'
            : 'border-emerald-500/35 bg-emerald-950/25 text-emerald-100/90'
        }`}
      >
        {isPureMode ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        ) : (
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <div className="leading-relaxed">
          {isPureMode ? (
            <>
              <strong className="text-amber-200">Pure Katapayadi Mode (Steganography):</strong>{' '}
              Hides the <em>existence</em> of your secret in plain sight, not its content if someone
              knows you used Katapayadi. Great for PINs, locker/gate codes, or wrapping already
              encrypted data—or add a{' '}
              <button
                type="button"
                onClick={() => setShowProtection(true)}
                className="font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-200"
              >
                Personal Paper Shift
              </button>{' '}
              below.
            </>
          ) : (
            <>
              <strong className="text-emerald-200">Personal Paper Protection Active:</strong>{' '}
              {config.tableShift !== 0 && `Table shifted +${config.tableShift}`}
              {config.tableShift !== 0 && config.keyDigits && ' + '}
              {config.keyDigits && `Mod-10 key (${config.keyDigits.length} digits)`}. Still 100%
              decodable by hand—remember to print or note your personal decoder card!
            </>
          )}
        </div>
      </div>

      {/* Main Split-Pane Studio */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT PANE: Secret Input & Settings */}
        <section className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-stone-100">1. Enter Your Secret</h2>
            <span className="rounded-full border border-stone-700 bg-stone-900 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
              100% Offline
            </span>
          </div>

          {/* Input Format Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-stone-800 bg-stone-950/70 p-1">
            {(
              [
                { id: 'digits', label: 'PIN / Code' },
                { id: 'text', label: 'Short Text' },
                { id: 'hex', label: 'Hex / Key' },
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

          {/* Secret Input Field */}
          <div className="space-y-2">
            <textarea
              aria-label="Secret to disguise"
              rows={config.format === 'hex' ? 3 : 2}
              value={secretInput}
              onChange={(e) => onSecretInputChange(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              placeholder={
                config.format === 'digits'
                  ? 'e.g. 4165 or 849201'
                  : config.format === 'hex'
                    ? 'e.g. 9f86d081884c7d659a2feaa0c55ad015'
                    : 'e.g. meet9pm'
              }
              className="w-full rounded-xl border border-stone-700/90 bg-stone-950/80 px-3.5 py-2.5 font-mono text-base text-amber-100 placeholder:text-stone-600 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />

            {inputError ? (
              <p className="text-xs text-rose-400">{inputError}</p>
            ) : (
              rawSecretDigits && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                  <span>
                    Digit stream:{' '}
                    <span className="font-mono text-stone-200">
                      {rawSecretDigits.length > 26
                        ? `${rawSecretDigits.slice(0, 24)}… (${rawSecretDigits.length} digits)`
                        : rawSecretDigits}
                    </span>
                  </span>
                  {config.useCheckDigits && (
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
                      +Luhn Check
                    </span>
                  )}
                </div>
              )
            )}
          </div>

          {/* Quick Presets */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Try a sample
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    onSecretInputChange(p.value);
                    onConfigChange({ format: p.format, mode: p.mode });
                  }}
                  className="rounded-lg border border-stone-800 bg-stone-900/70 px-2.5 py-1 text-xs font-medium text-stone-300 transition hover:border-amber-500/50 hover:text-amber-200"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Encoding Mode Selector */}
          <div className="space-y-2 border-t border-stone-800/80 pt-4">
            <span className="text-xs font-semibold text-stone-300">Encoding Density Mode</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onConfigChange({ mode: 'dense' })}
                className={`rounded-xl border p-3 text-left transition ${
                  config.mode === 'dense'
                    ? 'border-amber-500/70 bg-amber-500/10'
                    : 'border-stone-800 bg-stone-950/50 hover:border-stone-700'
                }`}
              >
                <p className="text-xs font-bold text-stone-100">Dense Mode</p>
                <p className="mt-0.5 text-[11px] text-stone-400">
                  Every consonant = 1 digit. Best for 4–12 digit PINs.
                </p>
              </button>
              <button
                type="button"
                onClick={() => onConfigChange({ mode: 'natural' })}
                className={`rounded-xl border p-3 text-left transition ${
                  config.mode === 'natural'
                    ? 'border-amber-500/70 bg-amber-500/10'
                    : 'border-stone-800 bg-stone-950/50 hover:border-stone-700'
                }`}
              >
                <p className="text-xs font-bold text-stone-100">Natural Mode</p>
                <p className="mt-0.5 text-[11px] text-stone-400">
                  1st consonant/word + per-line check. Best for long keys.
                </p>
              </button>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-800/80 bg-stone-950/50 px-3 py-2 text-xs">
              <span className="text-stone-300">
                Add Mod-10 (Luhn) typo check digit{config.mode === 'natural' ? 's (per line)' : ''}
              </span>
              <input
                type="checkbox"
                checked={config.useCheckDigits}
                onChange={(e) => onConfigChange({ useCheckDigits: e.target.checked })}
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </div>

          {/* Collapsible Personal Paper Protection */}
          <div className="rounded-xl border border-stone-800 bg-stone-950/50">
            <button
              type="button"
              onClick={() => setShowProtection((s) => !s)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-stone-200"
            >
              <span className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                Personal Paper Protection (Optional)
              </span>
              {showProtection ? (
                <ChevronUp className="h-4 w-4 text-stone-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-stone-400" />
              )}
            </button>

            {showProtection && (
              <div className="space-y-3 border-t border-stone-800 px-3.5 py-3 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="table-shift" className="font-medium text-stone-300">
                      Rotate 2-Row Consonant Table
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
                  <p className="text-[11px] text-stone-500">
                    Your printed Paper Decoder Card updates automatically with this shifted table.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="digit-key" className="font-medium text-stone-300">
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
                    className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 font-mono text-sm text-amber-100 placeholder:font-sans placeholder:text-xs placeholder:text-stone-500 outline-none focus:border-amber-500"
                  />
                  <p className="text-[11px] text-stone-500">
                    Adds each key digit (mod 10) before disguising; subtract on paper when decoding.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANE: Disguise Builder & Lego-Brick Word Swapper */}
        <section className="flex flex-col space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-stone-100">2. Craft Your Disguise</h2>
              <p className="text-xs text-stone-400">
                Click any word to swap alternatives that encode the exact same digits.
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
                Enter a secret on the left to generate a disguised {activeThemeMeta.name.toLowerCase()}.
              </div>
            ) : !showXray ? (
              /* Clean Innocent Preview */
              <div className="space-y-2 py-2 font-editorial text-lg leading-relaxed text-stone-100">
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
              /* Interactive Lego-Brick X-Ray View */
              <div className="space-y-3">
                {resolvedLines.map((line, lineIdx) => (
                  <div key={lineIdx} className="flex flex-wrap items-start gap-2">
                    {config.mode === 'natural' && (
                      <span className="mt-2 w-6 shrink-0 font-mono text-[11px] text-stone-500">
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
                          className={`group rounded-xl border px-3 py-2 text-left transition ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/30'
                              : slot.isCheckDigitSlot
                                ? 'border-emerald-500/40 bg-emerald-950/25 hover:border-emerald-400'
                                : 'border-stone-800 bg-stone-900/70 hover:border-amber-500/60'
                          }`}
                        >
                          <div className="flex items-baseline gap-0.5 text-base font-semibold tracking-wide">
                            {letters.map((l, li) => (
                              <span key={li} className="flex flex-col items-center">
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

                {/* Type Your Own Custom Word */}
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
                    "{customWordInput.trim()}" encodes{' '}
                    <span className="font-mono font-bold">{customWordDigits || '(none)'}</span> —{' '}
                    {customWordValid ? 'Exact match!' : `needs "${activeSlot.digits}"`}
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
              {copied ? 'Copied Clean Text' : 'Copy Disguised Text'}
            </button>
            <button
              type="button"
              disabled={!resolvedPlainText}
              onClick={() => onSendToDecoder(resolvedPlainText)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3.5 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200 disabled:opacity-50"
            >
              Verify in Decoder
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

      {/* Live 2-Row Reference Table */}
      <ConsonantTable tableShift={config.tableShift} compact />
    </div>
  );
}
