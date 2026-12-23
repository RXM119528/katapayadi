import { AlertCircle, CheckCircle2, ShieldCheck, Split } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  annotateWord,
  decodeDisguisedText,
  digitsToSecret,
  extractWordsFromLine,
} from '../core/katapayadi.ts';
import { recoverFromTwoHolders, type ShareLabel } from '../core/split2of3.ts';
import { ConsonantTable } from './ConsonantTable.tsx';
import type { SharedCipherConfig } from './DisguiseStudio.tsx';

interface DecoderViewProps {
  text: string;
  onTextChange: (value: string) => void;
  config: SharedCipherConfig;
  onConfigChange: (patch: Partial<SharedCipherConfig>) => void;
}

export function DecoderView({ text, onTextChange, config, onConfigChange }: DecoderViewProps) {
  const [decoderTab, setDecoderTab] = useState<'single' | 'split'>('single');
  const [perLineCheck, setPerLineCheck] = useState(false);
  const [checksumOrder, setChecksumOrder] = useState<'v2' | 'v1'>('v2');

  // 2-of-3 Pair Decoder state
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

  const formattedSecret = useMemo(
    () => digitsToSecret(decoded.secretDigits, config.format),
    [decoded.secretDigits, config.format],
  );

  const splitRecovery = useMemo(() => {
    if (!holder1Text1.trim() || !holder1Text2.trim() || !holder2Text1.trim() || !holder2Text2.trim()) {
      return null;
    }
    return recoverFromTwoHolders(
      {
        parts: [
          { label: holder1Label1, disguisedText: holder1Text1 },
          { label: holder1Label2, disguisedText: holder1Text2 },
        ],
      },
      {
        parts: [
          { label: holder2Label1, disguisedText: holder2Text1 },
          { label: holder2Label2, disguisedText: holder2Text2 },
        ],
      },
    );
  }, [holder1Label1, holder1Text1, holder1Label2, holder1Text2, holder2Label1, holder2Text1, holder2Label2, holder2Text2]);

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
          Decode Single Note (v2 &amp; v1 Legacy)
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
          Combine 2-of-3 Holder Cards
        </button>
      </div>

      {decoderTab === 'split' ? (
        <div className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5">
          <div>
            <h2 className="text-base font-bold text-stone-100">
              Recover a 2-of-3 Hand-Split Secret
            </h2>
            <p className="text-xs text-stone-400">
              Enter both sections from any 2 Holder Cards (Part A = Grocery List, Part B = Kitchen
              Recipe, Part C = Travel Diary). The app checks that the shared part matches
              identically, verifies all Luhn check digits, and adds (A + B + C) mod 10.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-stone-800 bg-stone-950/60 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                First Holder’s Card
              </h3>
              <div className="space-y-1.5">
                <select
                  aria-label="Holder 1 Part 1"
                  value={holder1Label1}
                  onChange={(e) => setHolder1Label1(e.target.value as ShareLabel)}
                  className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs text-stone-200"
                >
                  <option value="A">Part A — Grocery List</option>
                  <option value="B">Part B — Kitchen Recipe</option>
                  <option value="C">Part C — Travel Diary</option>
                </select>
                <input
                  type="text"
                  value={holder1Text1}
                  onChange={(e) => setHolder1Text1(e.target.value)}
                  placeholder="Disguised words from first section..."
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
                  <option value="A">Part A — Grocery List</option>
                  <option value="B">Part B — Kitchen Recipe</option>
                  <option value="C">Part C — Travel Diary</option>
                </select>
                <input
                  type="text"
                  value={holder1Text2}
                  onChange={(e) => setHolder1Text2(e.target.value)}
                  placeholder="Disguised words from second section..."
                  className="h-10 w-full rounded-lg border border-stone-700 bg-stone-900 px-3 text-sm text-stone-100"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-stone-800 bg-stone-950/60 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Second Holder’s Card
              </h3>
              <div className="space-y-1.5">
                <select
                  aria-label="Holder 2 Part 1"
                  value={holder2Label1}
                  onChange={(e) => setHolder2Label1(e.target.value as ShareLabel)}
                  className="h-9 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs text-stone-200"
                >
                  <option value="A">Part A — Grocery List</option>
                  <option value="B">Part B — Kitchen Recipe</option>
                  <option value="C">Part C — Travel Diary</option>
                </select>
                <input
                  type="text"
                  value={holder2Text1}
                  onChange={(e) => setHolder2Text1(e.target.value)}
                  placeholder="Disguised words from first section..."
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
                  <option value="A">Part A — Grocery List</option>
                  <option value="B">Part B — Kitchen Recipe</option>
                  <option value="C">Part C — Travel Diary</option>
                </select>
                <input
                  type="text"
                  value={holder2Text2}
                  onChange={(e) => setHolder2Text2(e.target.value)}
                  placeholder="Disguised words from second section..."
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
                    Shared Part {splitRecovery.sharedLabel} matched &amp; all Luhn check digits
                    verified!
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
              <h2 className="text-base font-bold text-stone-100">Paste Disguised Text</h2>
              <span className="text-xs text-stone-400">Supports v2 Digit Book &amp; v1 notes</span>
            </div>

            <textarea
              aria-label="Disguised text to decode"
              rows={5}
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="Paste your grocery list, recipe, travel diary, or poem here (e.g. Peak line)..."
              className="w-full rounded-xl border border-stone-700/90 bg-stone-950/80 p-3.5 font-editorial text-base text-stone-100 placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />

            <div className="grid gap-2.5 sm:grid-cols-3">
              <select
                aria-label="Decoding mode"
                value={config.mode}
                onChange={(e) =>
                  onConfigChange({ mode: e.target.value as SharedCipherConfig['mode'] })
                }
                className="h-10 rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs font-semibold text-stone-200 outline-none focus:border-amber-500"
              >
                <option value="dense">Dense (Every Consonant)</option>
                <option value="natural">Natural (1st Consonant)</option>
              </select>

              <select
                aria-label="Output secret format"
                value={config.format}
                onChange={(e) =>
                  onConfigChange({ format: e.target.value as SharedCipherConfig['format'] })
                }
                className="h-10 rounded-lg border border-stone-700 bg-stone-900 px-2.5 text-xs font-semibold text-stone-200 outline-none focus:border-amber-500"
              >
                <option value="digits">Output: PIN / Digits</option>
                <option value="alpha36">Output: 36-Symbol (0–9, A–Z)</option>
                <option value="text">Legacy v1: ASCII Text</option>
                <option value="hex">Legacy v1: BigInt Hex</option>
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
                <span>Per-line check digit (Digit Book)</span>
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
                <option value="v2">v2 Format (check before key)</option>
                <option value="v1">Legacy v1 Format (check after key)</option>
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
                placeholder="Legacy / Puzzle Mod-10 key"
                className="h-9 rounded-lg border border-stone-800 bg-stone-950/60 px-3 font-mono text-xs text-amber-100 placeholder:font-sans placeholder:text-stone-500 outline-none focus:border-amber-500"
              />
            </div>
          </section>

          {/* Decoded Output & Line-Level Verification */}
          <section className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-6">
            <h2 className="text-base font-bold text-stone-100">Recovered Secret</h2>

            {!decoded.rawDigits ? (
              <div className="rounded-xl border border-dashed border-stone-800 py-10 text-center text-sm text-stone-500">
                Type or paste disguised words on the left to decode them instantaneously.
              </div>
            ) : (
              <>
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
                          Luhn Mod-10 checksum verified — zero transcription errors detected!
                        </p>
                      ) : (
                        <p className="font-semibold">
                          Typo detected! Checksum failed on{' '}
                          {effectivePerLine ? `Line ${decoded.failedLines.join(', ')}` : 'this secret'}{' '}
                          — double-check your handwriting or format settings.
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
                    Line-by-Line Consonant Extraction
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
