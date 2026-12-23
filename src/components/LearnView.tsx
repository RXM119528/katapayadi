import { useState } from 'react';
import type { DisguiseTheme } from '../core/dictionary.ts';
import { DisguiseStudio, type SharedCipherConfig } from './DisguiseStudio.tsx';
import { HistoricalPlayground } from './HistoricalPlayground.tsx';
import { PaperCardView } from './PaperCardView.tsx';
import { Heading } from './ui.tsx';

const TOPICS = [
  { id: 'play', label: 'Try it with a made-up code' },
  { id: 'card', label: 'Decoder card' },
  { id: 'history', label: 'Where it comes from' },
] as const;

export function LearnView() {
  const [topic, setTopic] = useState<(typeof TOPICS)[number]['id']>('play');
  const [secretInput, setSecretInput] = useState('2891');
  const [theme, setTheme] = useState<DisguiseTheme>('travel');
  const [config, setConfig] = useState<SharedCipherConfig>({
    mode: 'dense',
    format: 'digits',
    tableShift: 0,
    keyDigits: '',
    useCheckDigits: false,
  });

  return (
    <div className="space-y-8">
      <div className="no-print space-y-6">
        <Heading>How it works</Heading>
        <p className="max-w-2xl text-xl leading-relaxed text-soft">
          Every consonant stands for a number, and vowels don’t count. So “Peak line” is P, K, L, N,
          which means 2891. The idea comes from India and is over 1,300 years old.
        </p>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={topic === t.id}
              onClick={() => setTopic(t.id)}
              className={`min-h-12 rounded-full border-2 px-5 py-2 text-lg font-bold transition-colors ${
                topic === t.id
                  ? 'border-pen bg-pen text-white'
                  : 'border-line text-ink hover:border-pen hover:text-pen'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {topic === 'play' && (
        <div className="light-colours">
        <DisguiseStudio
          secretInput={secretInput}
          onSecretInputChange={setSecretInput}
          theme={theme}
          onThemeChange={setTheme}
          config={config}
          onConfigChange={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
          onOpenPaperCard={() => setTopic('card')}
        />
        </div>
      )}
      {topic === 'card' && <PaperCardView />}
      {topic === 'history' && (
        <div className="light-colours">
          <HistoricalPlayground />
        </div>
      )}
    </div>
  );
}
