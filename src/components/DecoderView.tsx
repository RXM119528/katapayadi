import { AlertCircle, CheckCircle2, ShieldCheck, Split } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  annotateWord,
  decodeDisguisedText,
  digitsToSecret,
  extractWordsFromLine,
} from '../core/katapayadi.ts';
import { decodePaperBackup, type PaperDecodeResult } from '../core/paperFormat.ts';
import { recoverFromTwoHolders, SHARE_THEME_MAP, type ShareLabel } from '../core/split2of3.ts';
import { ConsonantTable } from './ConsonantTable.tsx';
import type { SharedCipherConfig } from './DisguiseStudio.tsx';

interface DecoderViewProps {
  text: string;
  onTextChange: (value: string) => void;
  /** True for current printed sheets; false for Playground notes and sheets from older versions. */
  isPaperBackup: boolean;
  onIsPaperBackupChange: (value: boolean) => void;
  config: SharedCipherConfig;
  onConfigChange: (patch: Partial<SharedCipherConfig>) => void;
}

export function DecoderView({
  text,
  onTextChange,
  isPaperBackup,
  onIsPaperBackupChange,
  config,
  onConfigChange,
}: DecoderViewProps) {
  const [decoderTab, setDecoderTab] = useState<'single' | 'split'>('single');
  const [perLineCheck, setPerLineCheck] = useState(false);
  const [checksumOrder, setChecksumOrder] = useState<'v2' | 'v1'>('v2');

  // 2-of-3 Pair Decoder state
  const [showMore, setShowMore] = useState(!isPaperBackup);
  const [olderCards, setOlderCards] = useState(false);
  const [cardNumber1, setCardNumber1] = useState('');
  const [cardNumber2, setCardNumber2] = useState('');
  const [holder1Label1, setHolder1Label1] = useState<ShareLabel>('A');
  const [holder1Text1, setHolder1Text1] = useState('');
  const [holder1Label2, setHolder1Label2] = useState<ShareLabel>('B');
  const [holder1Text2, setHolder1Text2] = useState('');

  const [holder2Label1, setHolder2Label1] = useState<ShareLabel>('B');
  const [holder2Text1, setHolder2Text1] = useState('');
  const [holder2Label2, setHolder2Label2] = useState<ShareLabel>('C');
  const [holder2Text2, setHolder2Text2] = useState('');

  const effectivePerLine = config.mode === 'natural' || perLineCheck;

  const decoded = useMemo(
    () =>
      decodeDisguisedText(text, {
        mode: config.mode,
        tableShift: config.tableShift,
        keyDigits: config.keyDigits,
        useCheckDigits: config.useCheckDigits,
        perLineCheck: effectivePerLine,
        checksumOrder,
      }),
    [text, config, effectivePerLine, checksumOrder],
  );

  const typedOnlyNumbers = /\d/.test(text) && !/[A-Za-z]/.test(text);
  const paper = useMemo(() => decodePaperBackup(text), [text]);

  const formattedSecret = useMemo(
    () => digitsToSecret(decoded.secretDigits, config.format),
    [decoded.secretDigits, config.format],
  );

  const splitRecovery = useMemo(() => {
    if (!holder1Text1.trim() || !holder1Text2.trim() || !holder2Text1.trim() || !holder2Text2.trim()) {
      return null;
    }
    if (!olderCards && (!cardNumber1.trim() || !cardNumber2.trim())) return null;
    return recoverFromTwoHolders(
      {
        setNumber: cardNumber1,
        parts: [
          { label: holder1Label1, disguisedText: holder1Text1 },
          { label: holder1Label2, disguisedText: holder1Text2 },
        ],
      },
      {
        setNumber: cardNumber2,
        parts: [
          { label: holder2Label1, disguisedText: holder2Text1 },
          { label: holder2Label2, disguisedText: holder2Text2 },
        ],
      },
      { olderCards },
    );
  }, [olderCards, cardNumber1, cardNumber2, holder1Label1, holder1Text1, holder1Label2, holder1Text2, holder2Label1, holder2Text1, holder2Label2, holder2Text2]);

  return (
    <div className="space-y-5">
      {/* Mode Switch: Single Note vs 2-of-3 Split Pair */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDecoderTab('single')}
          className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
            decoderTab === 'single'
              ? 'border-amber-500 bg-amber-500/15 text-amber-200'
              : 'border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
          }`}
        >
          Decode one note
        </button>
        <button
          type="button"
          onClick={() => setDecoderTab('split')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${
            decoderTab === 'split'
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
              : 'border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
          }`}
        >
          <Split className="h-3.5 w-3.5" />
          Combine two split cards
        </button>
      </div>

      {decoderTab === 'split' ? (
        <div className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5">
          <div>
            <h2 className="text-base font-bold text-stone-100">
              Get a number back from two split cards
            </h2>
            <p className="text-xs text-stone-400">
              Type the number and both sections from any two of the three cards.
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-300">
            <input
              type="checkbox"
              checked={olderCards}
              onChange={(e) => setOlderCards(e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
            My cards are older and have no “No.” at the top.
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-stone-800 bg-stone-950/60 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                First card
              </h3>
              {!olderCards && (
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Number on first card"
                  value={cardNumber1}
                  onChange={(e) => setCardNumber1(e.target.value)}
                  placeholder="No. at the top, e.g. 4827"
                  className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 text-sm text-stone-100"
                />
              )}
              <div className="space-y-1.5">
                <select
                  aria-label="Holder 1 Part 1"
                  value={holder1Label1}
                  onChange={(e) => setHolder1Label1(e.target.value as ShareLabel)}
                  className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs text-stone-200"
                >
                  <option value="A">{SHARE_THEME_MAP.A.title}</option>
                  <option value="B">{SHARE_THEME_MAP.B.title}</option>
                  <option value="C">{SHARE_THEME_MAP.C.title}</option>
                </select>
                <input
                  type="text"
                  value={holder1Text1}
                  onChange={(e) => setHolder1Text1(e.target.value)}
                  placeholder="Words under this heading"
                  className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 text-sm text-stone-100"
                />
              </div>
              <div className="space-y-1.5">
                <select
                  aria-label="Holder 1 Part 2"
                  value={holder1Label2}
                  onChange={(e) => setHolder1Label2(e.target.value as ShareLabel)}
                  className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs text-stone-200"
                >
                  <option value="A">{SHARE_THEME_MAP.A.title}</option>
                  <option value="B">{SHARE_THEME_MAP.B.title}</option>
                  <option value="C">{SHARE_THEME_MAP.C.title}</option>
                </select>
                <input
                  type="text"
                  value={holder1Text2}
                  onChange={(e) => setHolder1Text2(e.target.value)}
                  placeholder="Words under this heading"
                  className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 text-sm text-stone-100"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-stone-800 bg-stone-950/60 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Second card
              </h3>
              {!olderCards && (
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Number on second card"
                  value={cardNumber2}
                  onChange={(e) => setCardNumber2(e.target.value)}
                  placeholder="No. at the top, e.g. 4827"
                  className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 text-sm text-stone-100"
                />
              )}
              <div className="space-y-1.5">
                <select
                  aria-label="Holder 2 Part 1"
                  value={holder2Label1}
                  onChange={(e) => setHolder2Label1(e.target.value as ShareLabel)}
                  className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs text-stone-200"
                >
                  <option value="A">{SHARE_THEME_MAP.A.title}</option>
                  <option value="B">{SHARE_THEME_MAP.B.title}</option>
                  <option value="C">{SHARE_THEME_MAP.C.title}</option>
                </select>
                <input
                  type="text"
                  value={holder2Text1}
                  onChange={(e) => setHolder2Text1(e.target.value)}
                  placeholder="Words under this heading"
                  className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 text-sm text-stone-100"
                />
              </div>
              <div className="space-y-1.5">
                <select
                  aria-label="Holder 2 Part 2"
                  value={holder2Label2}
                  onChange={(e) => setHolder2Label2(e.target.value as ShareLabel)}
                  className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs text-stone-200"
                >
                  <option value="A">{SHARE_THEME_MAP.A.title}</option>
                  <option value="B">{SHARE_THEME_MAP.B.title}</option>
                  <option value="C">{SHARE_THEME_MAP.C.title}</option>
                </select>
                <input
                  type="text"
                  value={holder2Text2}
                  onChange={(e) => setHolder2Text2(e.target.value)}
                  placeholder="Words under this heading"
                  className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 text-sm text-stone-100"
                />
              </div>
            </div>
          </div>

          {splitRecovery && (
            <div
              className={`rounded-xl border p-4 ${
                splitRecovery.ok
                  ? 'border-emerald-500/40 bg-emerald-950/30'
                  : 'border-rose-500/45 bg-rose-950/35'
              }`}
            >
              {splitRecovery.ok ? (
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    {olderCards
                      ? 'The cards agree. Older cards can miss some mistakes, so test this number.'
                      : 'The cards belong together and every check passed.'}
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold tracking-widest text-amber-300">
                    {splitRecovery.secret}
                  </p>
                </div>
              ) : (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  {splitRecovery.error}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Input Disguised Text */}
          <section className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-stone-100">Type the words from your sheet</h2>
              <span className="text-xs text-stone-400">One line per row</span>
            </div>

            <textarea
              aria-label="Disguised text to decode"
              rows={5}
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="Copy your sheet here, line by line. You can leave the line numbers in."
              className="w-full rounded-xl border border-stone-700/90 bg-stone-950/80 p-3.5 font-editorial text-base text-stone-100 placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />

            <button
              type="button"
              aria-expanded={showMore}
              onClick={() => setShowMore((v) => !v)}
              className="text-xs font-medium text-stone-400 underline underline-offset-2 hover:text-amber-300"
            >
              {showMore ? 'Hide more options' : 'More options (Playground notes and older sheets)'}
            </button>

            {showMore && (
            <select
              aria-label="Kind of note"
              value={isPaperBackup ? 'paper' : 'other'}
              onChange={(e) => onIsPaperBackupChange(e.target.value === 'paper')}
              className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs font-semibold text-stone-200 outline-none focus:border-amber-500"
            >
              <option value="paper">Printed Digit Book sheet</option>
              <option value="other">Playground note or older sheet</option>
            </select>
            )}

            {showMore && !isPaperBackup && (
              <>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <select
                aria-label="Decoding mode"
                value={config.mode}
                onChange={(e) =>
                  onConfigChange({ mode: e.target.value as SharedCipherConfig['mode'] })
                }
                className="h-10 rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs font-semibold text-stone-200 outline-none focus:border-amber-500"
              >
                <option value="dense">Every consonant counts</option>
                <option value="natural">First consonant of each word</option>
              </select>

              <select
                aria-label="Output secret format"
                value={config.format}
                onChange={(e) =>
                  onConfigChange({ format: e.target.value as SharedCipherConfig['format'] })
                }
                className="h-10 rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs font-semibold text-stone-200 outline-none focus:border-amber-500"
              >
                <option value="digits">Output: numbers</option>
                <option value="alpha36">Output: letters and numbers</option>
                <option value="text">Output: any text (first version)</option>
                <option value="hex">Output: hex (first version)</option>
              </select>

              <label className="flex h-10 cursor-pointer items-center justify-between rounded-lg border border-stone-700 bg-stone-900 px-3 text-xs text-stone-200">
                <span>Check digit</span>
                <input
                  type="checkbox"
                  checked={config.useCheckDigits}
                  onChange={(e) => onConfigChange({ useCheckDigits: e.target.checked })}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-800 bg-stone-950/60 px-3 py-2 text-xs text-stone-300">
                <span>Every line has a check digit</span>
                <input
                  type="checkbox"
                  checked={effectivePerLine}
                  disabled={config.mode === 'natural'}
                  onChange={(e) => setPerLineCheck(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>

              <select
                aria-label="Format version"
                value={checksumOrder}
                onChange={(e) => setChecksumOrder(e.target.value as 'v2' | 'v1')}
                className="h-9 rounded-lg border border-stone-800 bg-stone-950/60 px-2.5 text-xs text-stone-300 outline-none focus:border-amber-500"
              >
                <option value="v2">Normal check order</option>
                <option value="v1">First-version check order</option>
              </select>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-stone-800 bg-stone-950/60 px-3 py-2 text-xs">
                <span className="text-stone-400">Puzzle Shift:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={9}
                    value={config.tableShift}
                    onChange={(e) => onConfigChange({ tableShift: Number(e.target.value) })}
                    className="w-24 accent-amber-500"
                  />
                  <span className="font-mono font-bold text-amber-300">+{config.tableShift}</span>
                </div>
              </div>

              <input
                type="text"
                inputMode="numeric"
                value={config.keyDigits}
                onChange={(e) => onConfigChange({ keyDigits: e.target.value.replace(/\D/g, '') })}
                placeholder="Puzzle key, if any"
                className="h-9 rounded-lg border border-stone-800 bg-stone-950/60 px-3 font-mono text-xs text-amber-100 placeholder:font-sans placeholder:text-stone-500 outline-none focus:border-amber-500"
              />
            </div>
              </>
            )}
          </section>

          {/* Decoded Output & Line-Level Verification */}
          <section className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-6">
            <h2 className="text-base font-bold text-stone-100">Your code</h2>

            {typedOnlyNumbers ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-500/50 bg-amber-950/35 p-4 text-sm text-amber-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <p>
                  This box needs the <strong>words</strong> from your sheet, such as “Jade, Gin,
                  Yam”, not numbers. To turn a number into words, use the Digit Book page.
                </p>
              </div>
            ) : isPaperBackup && paper.lines.length > 0 ? (
              <PaperResult result={paper} />
            ) : !decoded.rawDigits ? (
              <div className="rounded-xl border border-dashed border-stone-800 py-10 text-center text-sm text-stone-500">
                Your code appears here once you type the words.
              </div>
            ) : (
              <>
                {decoded.checkValid === null && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-amber-500/50 bg-amber-950/35 p-3 text-xs text-amber-100"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <p className="font-semibold">
                      Not checked for mistakes. If this note was made with a check digit, turn on
                      “Check digit”, or its last digit will wrongly appear in the code.
                    </p>
                  </div>
                )}
                {decoded.checkValid !== null && (
                  <div
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                      decoded.checkValid
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                        : 'border-rose-500/50 bg-rose-950/35 text-rose-200'
                    }`}
                  >
                    {decoded.checkValid ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <div>
                      {decoded.checkValid ? (
                        <p className="font-semibold">
                          The check digit fits. This older check can miss some mistakes, so test the code.
                        </p>
                      ) : (
                        <p className="font-semibold">
                          There is a mistake in{' '}
                          {effectivePerLine ? `Line ${decoded.failedLines.join(', ')}` : 'this note'}.{' '}
                          Compare it with your paper and check the settings.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-amber-500/35 bg-stone-950/90 p-4">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-stone-400">
                    <span>Decoded {config.format}</span>
                    <span className="flex items-center gap-1 text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Client-side only
                    </span>
                  </div>
                  {formattedSecret.error ? (
                    <p className="mt-2 text-xs text-rose-300">{formattedSecret.error}</p>
                  ) : (
                    <p className="mt-2 break-all font-mono text-2xl font-bold tracking-wider text-amber-300">
                      {formattedSecret.value}
                    </p>
                  )}
                  {config.format !== 'digits' && (
                    <p className="mt-2 font-mono text-xs text-stone-500">
                      Raw payload digits: {decoded.secretDigits}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-stone-300">
                    How each line was read
                  </p>
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {decoded.lineResults.map((lr) => {
                      const words = extractWordsFromLine(lr.text);
                      return (
                        <div
                          key={lr.lineNumber}
                          className={`rounded-xl border p-2.5 text-xs ${
                            lr.checkValid === false
                              ? 'border-rose-500/45 bg-rose-950/20'
                              : 'border-stone-800 bg-stone-950/60'
                          }`}
                        >
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-mono text-[11px] text-stone-400">
                              Line {lr.lineNumber} →{' '}
                              <strong className="text-amber-300">{lr.rawDigits}</strong>
                            </span>
                            {lr.checkValid !== null && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  lr.checkValid
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {lr.checkValid ? 'Check OK' : 'Typo in Line'}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {words.map((w, wi) => (
                              <span key={wi} className="inline-flex rounded bg-stone-900 px-1.5 py-0.5">
                                {annotateWord(w, config.mode, config.tableShift).map((l, li) => (
                                  <span
                                    key={li}
                                    className={
                                      l.role === 'digit'
                                        ? 'font-bold text-amber-300'
                                        : 'text-stone-500'
                                    }
                                  >
                                    {l.char}
                                  </span>
                                ))}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      <ConsonantTable tableShift={decoderTab === 'split' ? 0 : config.tableShift} compact />
    </div>
  );
}

function PaperResult({ result }: { result: PaperDecodeResult }) {
  return (
    <>
      {result.ok ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Every line passed its check. This is your code:
          </p>
          <p className="mt-2 break-all font-mono text-2xl font-bold tracking-wider text-amber-300">
            {result.secret}
          </p>
        </div>
      ) : (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/50 bg-rose-950/35 p-4 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="space-y-1.5">
            <p className="font-bold">Something does not match, so no code is shown.</p>
            <p>
              Check the lines marked below: a word may be wrong, missing or in the wrong place. If
              they look right, a whole line may be missing or out of order. For a Playground note or
              an older sheet, open “More options”.
            </p>
          </div>
        </div>
      )}
      <ol className="space-y-2">
        {result.lines.map((line, i) => (
          <li
            key={i}
            className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
              line.valid
                ? 'border-stone-800 bg-stone-950/60 text-stone-300'
                : 'border-rose-500/45 bg-rose-950/20 text-rose-200'
            }`}
          >
            <span>
              Line {i + 1}: {line.text}
            </span>
            <span className="shrink-0 font-bold">{line.valid ? 'OK' : 'Check this line'}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
