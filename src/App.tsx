import { BookOpen, Download, Printer, SearchCode, Sparkles, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { DecoderView } from './components/DecoderView.tsx';
import { DisguiseStudio, type SharedCipherConfig } from './components/DisguiseStudio.tsx';
import { HistoricalPlayground } from './components/HistoricalPlayground.tsx';
import { PaperCardView } from './components/PaperCardView.tsx';
import type { DisguiseTheme } from './core/dictionary.ts';

type ActiveTab = 'studio' | 'decode' | 'history' | 'card';

export function App() {
  const [tab, setTab] = useState<ActiveTab>('studio');
  const [secretInput, setSecretInput] = useState('4165');
  const [theme, setTheme] = useState<DisguiseTheme>('grocery');
  const [decoderText, setDecoderText] = useState('');
  const [config, setConfig] = useState<SharedCipherConfig>({
    mode: 'dense',
    format: 'digits',
    tableShift: 0,
    keyDigits: '',
    useCheckDigits: true,
  });

  const updateConfig = (patch: Partial<SharedCipherConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSendToDecoder = (disguisedText: string) => {
    setDecoderText(disguisedText);
    setTab('decode');
  };

  const handleDownloadOfflineHtml = () => {
    const html = `<!doctype html>\n${document.documentElement.outerHTML}`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'katapayadi-offline.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Header (Hidden when printing Paper Card) */}
      <header className="no-print border-b border-stone-800/80 bg-[#120f0c]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <button
            type="button"
            onClick={() => setTab('studio')}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 font-editorial text-xl font-bold text-amber-400">
              क
            </div>
            <div>
              <span className="block font-editorial text-lg font-bold tracking-tight text-stone-100">
                Katapayadi
              </span>
              <span className="block text-[11px] font-medium text-stone-400">
                683 CE Hand-Decodable Secret Disguiser
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 sm:inline-flex">
              <WifiOff className="h-3 w-3" />
              Zero Server · Runs Locally
            </span>
            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              title="Download a self-contained HTML copy to run completely air-gapped with Wi-Fi off"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              <Download className="h-3.5 w-3.5" />
              Offline HTML
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6">
        {/* Top Navigation Tabs (Hidden when printing) */}
        <nav
          role="tablist"
          aria-label="Katapayadi sections"
          className="no-print mb-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-stone-800 bg-[#181410] p-1.5 sm:grid-cols-4"
        >
          {(
            [
              { id: 'studio', label: 'Disguise Studio', icon: Sparkles },
              { id: 'decode', label: 'Decode & Verify', icon: SearchCode },
              { id: 'history', label: '683 CE π Explorer', icon: BookOpen },
              { id: 'card', label: 'Paper Decoder Card', icon: Printer },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition md:text-sm ${
                  active
                    ? 'bg-amber-500 text-stone-950 shadow-sm'
                    : 'text-stone-400 hover:bg-stone-900 hover:text-stone-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 md:h-4 md:w-4" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Views */}
        {tab === 'studio' && (
          <DisguiseStudio
            secretInput={secretInput}
            onSecretInputChange={setSecretInput}
            theme={theme}
            onThemeChange={setTheme}
            config={config}
            onConfigChange={updateConfig}
            onSendToDecoder={handleSendToDecoder}
            onOpenPaperCard={() => setTab('card')}
          />
        )}

        {tab === 'decode' && (
          <DecoderView
            text={decoderText}
            onTextChange={setDecoderText}
            config={config}
            onConfigChange={updateConfig}
          />
        )}

        {tab === 'history' && <HistoricalPlayground />}

        {tab === 'card' && <PaperCardView config={config} />}

        {/* Footer (Hidden when printing) */}
        <footer className="no-print mt-auto pt-10 text-center text-xs text-stone-500">
          <p>
            Inspired by Haridatta (~683 CE) &amp; the Kerala School of Mathematics · Built to stay
            decodable with pencil &amp; paper decades from now.
          </p>
        </footer>
      </main>
    </div>
  );
}
