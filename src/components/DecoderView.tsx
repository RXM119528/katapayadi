import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import {
  annotateWord,
  decodeDisguisedText,
  digitsToSecret,
  extractWordsFromLine,
} from '../core/katapayadi.ts';
import { ConsonantTable } from './ConsonantTable.tsx';
import type { SharedCipherConfig } from './DisguiseStudio.tsx';

interface DecoderViewProps {
  text: string;
  onTextChange: (value: string) => void;
  config: SharedCipherConfig;
  onConfigChange: (patch: Partial<SharedCipherConfig>) => void;
}

export function DecoderView({ text, onTextChange, config, onConfigChange }: DecoderViewProps) {
  const decoded = useMemo(
    () =>
      decodeDisguisedText(text, {
        mode: config.mode,
        tableShift: config.tableShift,
        keyDigits: config.keyDigits,
        useCheckDigits: config.useCheckDigits,
        perLineCheck: config.mode === 'natural',
      }),
    [text, config],
  );

  const formattedSecret = useMemo(
    () => digitsToSecret(decoded.secretDigits, config.format),
    [decoded.secretDigits, config.format],
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Input Disguised Text */}
        <section className="space-y-4 rounded-2xl border border-stone-800 bg-[#1a1511] p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-stone-100">Paste Disguised Text</h2>
            <span className="text-xs text-stone-400">Try changing 1 letter to test checksum!</span>
          </div>

          <textarea
            aria-label="Disguised text to decode"
            rows={5}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="Paste your grocery list, recipe, travel diary, or poem here (e.g. Fun house)..."
            className="w-full rounded-xl border border-stone-700/90 bg-stone-950/80 p-3.5 font-editorial text-base text-stone-100 placeholder:font-sans placeholder:text-sm placeholder:text-stone-600 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />

          {/* Matching Controls */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            <select
              aria-label="Decoding mode"
              value={config.mode}
              onChange={(e) => onConfigChange({ mode: e.target.value as SharedCipherConfig['mode'] })}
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
              <option value="text">Output: Short Text</option>
              <option value="hex">Output: Hex / 128-bit Key</option>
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
            <div className="flex items-center justify-between rounded-lg border border-stone-800 bg-stone-950/60 px-3 py-2 text-xs">
              <span className="text-stone-400">Table Shift:</span>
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
              placeholder="Personal Mod-10 key (optional)"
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
              {/* Checksum Status */}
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
                        {config.mode === 'natural'
                          ? `Line ${decoded.failedLines.join(', ')}`
                          : 'this secret'}{' '}
                        — double-check your handwriting or personal shift settings.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Recovered Secret Value */}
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

              {/* Letter-by-Letter X-Ray Breakdown */}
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

      <ConsonantTable tableShift={config.tableShift} compact />
    </div>
  );
}
