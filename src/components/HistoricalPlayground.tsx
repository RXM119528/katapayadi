import { ArrowLeftRight, BookOpen, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  decodeSadratnamalaPi,
  SADRATNAMALA_PI_STEPS,
  SANSKRIT_KATAPAYADI_ROWS,
} from '../core/sanskritPi.ts';

export function HistoricalPlayground() {
  const [revealedCount, setRevealedCount] = useState<number>(SADRATNAMALA_PI_STEPS.length);
  const [selectedIdx, setSelectedIdx] = useState<number>(1); // Highlight conjunct "drā" initially
  const [playing, setPlaying] = useState(false);

  const piDecoded = decodeSadratnamalaPi();

  useEffect(() => {
    if (!playing) return;
    if (revealedCount >= SADRATNAMALA_PI_STEPS.length) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      const next = revealedCount + 1;
      setRevealedCount(next);
      setSelectedIdx(next - 1);
    }, 380);
    return () => window.clearTimeout(id);
  }, [playing, revealedCount]);

  const handleReplay = () => {
    setRevealedCount(1);
    setSelectedIdx(0);
    setPlaying(true);
  };

  const activeStep = SADRATNAMALA_PI_STEPS[selectedIdx] ?? SADRATNAMALA_PI_STEPS[0]!;
  const visibleForward = SADRATNAMALA_PI_STEPS.slice(0, revealedCount)
    .map((s) => String(s.digit))
    .join('');
  const visibleReversed = visibleForward.split('').reverse().join('');
  const formattedPartialPi =
    revealedCount === SADRATNAMALA_PI_STEPS.length
      ? piDecoded.formattedPi
      : visibleReversed;

  return (
    <div className="space-y-5">
      {/* Historical Framing Card */}
      <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-[#1d1610] to-[#14100d] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
              <BookOpen className="h-3.5 w-3.5" />
              Haridatta (~683 CE) → Kerala School of Astronomy &amp; Mathematics
            </div>
            <h2 className="mt-2.5 font-editorial text-2xl font-bold text-stone-100">
              How Ancient India Hid π to 17 Decimal Places Inside One Sanskrit Line
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">
              Long before BIP-39 mnemonics or the 17th-century European Major System, Indian
              astronomers used <strong>Kaṭapayādi Saṅkhyā</strong> to encode huge numerical tables
              into memorable poetry. Click any syllable below (or press Play) to watch the famous{' '}
              <em>Sadratnamālā</em> verse (summarizing Mādhava’s Kerala π) decode live.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (playing) {
                  setPlaying(false);
                } else if (revealedCount >= SADRATNAMALA_PI_STEPS.length) {
                  handleReplay();
                } else {
                  setPlaying(true);
                }
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-stone-950 transition hover:bg-amber-400"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'Pause' : 'Animate Verse'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setRevealedCount(SADRATNAMALA_PI_STEPS.length);
                setSelectedIdx(0);
              }}
              aria-label="Show all syllables"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 text-xs font-semibold text-stone-300 transition hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              All 18
            </button>
          </div>
        </div>

        {/* Original Verse Banner */}
        <div className="mt-5 rounded-xl border border-stone-800 bg-stone-950/75 p-4 text-center">
          <p className="font-editorial text-xl tracking-wide text-amber-200 sm:text-2xl">
            भद्राम्बुधिसिद्धजन्मगणितश्रद्धास्मयद्भूपगीः
          </p>
          <p className="mt-1 font-editorial text-sm italic text-stone-400">
            bhadrāmbudhi-siddha-janma-gaṇita-śraddhā-sma-yad-bhūpagīḥ
          </p>
          <p className="mt-1.5 text-xs text-stone-500">
            “Shining like the ocean of auspiciousness, the mathematics of those born perfected,
            praised by kings…”
          </p>
        </div>

        {/* Interactive 18-Syllable Strip */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
            Step 1 — Extract Each Syllable’s Consonant (Click to Inspect)
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-9">
            {SADRATNAMALA_PI_STEPS.map((step, i) => {
              const revealed = i < revealedCount;
              const selected = i === selectedIdx;
              return (
                <button
                  key={step.index}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(i);
                    if (i >= revealedCount) setRevealedCount(i + 1);
                  }}
                  className={`relative rounded-xl border p-2.5 text-center transition ${
                    selected
                      ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/30'
                      : revealed
                        ? 'border-stone-700/80 bg-stone-900/80 hover:border-amber-500/50'
                        : 'border-stone-800/60 bg-stone-950/50 opacity-45 hover:opacity-80'
                  }`}
                >
                  {step.conjunctNote && (
                    <span
                      title="Conjunct consonant rule"
                      className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-sky-400"
                    />
                  )}
                  <span className="block text-lg font-bold text-stone-100">{step.devanagari}</span>
                  <span className="block font-editorial text-xs italic text-stone-400">
                    {step.iast}
                  </span>
                  <span
                    className={`mt-1 block font-mono text-sm font-extrabold ${
                      revealed ? 'text-amber-300' : 'text-stone-600'
                    }`}
                  >
                    {revealed ? step.digit : '·'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Syllable Inspector */}
        <div className="mt-4 rounded-xl border border-stone-800 bg-stone-950/70 p-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-amber-500/20 px-2 py-0.5 font-bold text-amber-200">
              Syllable #{activeStep.index}: {activeStep.devanagari} ({activeStep.iast})
            </span>
            <span className="text-stone-300">
              Effective consonant:{' '}
              <strong className="text-white">{activeStep.effectiveConsonant}</strong>
            </span>
            <span className="rounded bg-stone-800 px-2 py-0.5 font-mono text-stone-300">
              {activeStep.group} → {activeStep.digit}
            </span>
          </div>
          {activeStep.conjunctNote && (
            <p className="mt-1.5 text-sky-300">
              <strong>Sanskrit Conjunct Rule:</strong> {activeStep.conjunctNote}.
            </p>
          )}
        </div>

        {/* Step 2: Right-to-Left Reversal ("Ankanam vamato gatih") */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-800 bg-stone-950/75 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Forward Syllables (Left → Right)
            </p>
            <p className="mt-1.5 break-all font-mono text-lg font-bold tracking-widest text-stone-300">
              {visibleForward}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Reversed (aṅkānāṁ vāmato gatiḥ) → π
            </p>
            <p className="mt-1.5 break-all font-mono text-xl font-extrabold tracking-wider text-emerald-300">
              {formattedPartialPi}
            </p>
            {revealedCount === SADRATNAMALA_PI_STEPS.length && (
              <p className="mt-1 text-[11px] text-emerald-200/80">
                Exact π to 17 decimal places (3.14159265358979324) — hidden in 18 syllables!
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Authentic 4-Row Sanskrit Katapayadi Reference */}
      <section className="rounded-2xl border border-stone-800 bg-[#1a1511] p-5">
        <h3 className="text-sm font-bold text-stone-100">
          Authentic Sanskrit Kaṭapayādi Matrix (Why It’s Named “Ka-Ṭa-Pa-Ya-Ādi”)
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-stone-400">
          Notice how all four rows begin with <strong>1</strong> at{' '}
          <strong className="text-amber-300">ka</strong>,{' '}
          <strong className="text-amber-300">ṭa</strong>,{' '}
          <strong className="text-amber-300">pa</strong>, and{' '}
          <strong className="text-amber-300">ya</strong> (<em>ādi</em> = “beginning with”). Our
          English Disguise Studio uses a clean 2-row modern adaptation built on the exact same
          principle—vowels act as free glue while consonants wrap cyclically through 1–9, 0.
        </p>

        <div className="mt-4 space-y-2.5">
          {SANSKRIT_KATAPAYADI_ROWS.map((row) => (
            <div
              key={row.name}
              className="rounded-xl border border-stone-800 bg-stone-950/60 p-3"
            >
              <p className="mb-2 text-xs font-bold text-amber-300">{row.name}</p>
              <div className="flex flex-wrap gap-1.5">
                {row.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-stone-800 bg-stone-900 px-2 py-1 font-mono text-xs text-stone-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
