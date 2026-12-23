import { ArrowLeft, BookOpenText, PenLine } from 'lucide-react';
import { useState } from 'react';
import { LearnView } from './components/LearnView.tsx';
import { PaperReader } from './components/PaperReader.tsx';
import { SaveView } from './components/SaveView.tsx';
import { Heading, LINK, Panel } from './components/ui.tsx';
import { getPristineOfflineHtml } from './core/pristineHtml.ts';

type View = 'home' | 'save' | 'read' | 'learn';

/**
 * Downloads the blank page captured before React rendered, so nothing the person typed is
 * ever written into the file.
 */
function downloadOfflineCopy() {
  const blob = new Blob([getPristineOfflineHtml()], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'katapayadi-offline.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function App() {
  const [view, setView] = useState<View>('home');
  const [codeToSave, setCodeToSave] = useState('');

  // Leaving a page unmounts it, which also forgets every code and word typed there.
  const go = (next: View, code = '') => {
    setCodeToSave(code);
    setView(next);
    window.scrollTo(0, 0);
  };

  return (
    <div className="flex min-h-dvh flex-col print:block print:min-h-0">
      <header className="no-print border-b border-stone-800/80 bg-[#120f0c]/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <button
            type="button"
            onClick={() => go('home')}
            className="flex items-center gap-3 text-left"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 font-editorial text-xl font-bold text-amber-400">
              क
            </span>
            <span className="font-editorial text-xl font-bold text-stone-100">Katapayadi</span>
          </button>
          {view !== 'home' && (
            <button
              type="button"
              onClick={() => go('home')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-700 px-4 text-base font-semibold text-stone-200 hover:border-amber-500/60 hover:text-amber-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Start page
            </button>
          )}
        </div>
      </header>

      <main
        className={`mx-auto flex w-full flex-1 flex-col px-4 py-8 print:block print:max-w-none print:p-0 ${view === 'learn' || view === 'save' ? 'max-w-5xl' : 'max-w-4xl'}`}
      >
        {view === 'home' && (
          <div className="space-y-8">
            <div className="space-y-3 text-center">
              <Heading>Hide a code inside an ordinary list</Heading>
              <p className="mx-auto max-w-xl text-lg leading-relaxed text-stone-300">
                Your PIN or backup code becomes a shopping list or a recipe on paper. Later, the
                words give you the code back.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <BigButton
                icon={<PenLine className="h-10 w-10" />}
                title="Save a code on paper"
                text="Type your code and print it."
                onClick={() => go('save')}
              />
              <BigButton
                icon={<BookOpenText className="h-10 w-10" />}
                title="Read a code from paper"
                text="Type the words and see your code."
                onClick={() => go('read')}
              />
            </div>
          </div>
        )}

        {view === 'save' && <SaveView initialCode={codeToSave} onHome={() => go('home')} />}

        {view === 'read' && (
          <Panel>
            <Heading>Read a code from paper</Heading>
            <p className="text-base leading-relaxed text-stone-300">
              For sheets and cards printed with this app. It works for codes with only numbers and
              for codes with letters. You don’t have to choose.
            </p>
            <PaperReader onSaveInstead={(code) => go('save', code)} />
          </Panel>
        )}

        {view === 'learn' && <LearnView />}

        <footer className="no-print mt-auto flex flex-wrap justify-center gap-x-8 gap-y-3 pt-12">
          {view !== 'learn' && (
            <button type="button" onClick={() => go('learn')} className={LINK}>
              Learn how it works
            </button>
          )}
          {view === 'home' && (
            <button type="button" onClick={downloadOfflineCopy} className={LINK}>
              Download to use without internet
            </button>
          )}
        </footer>
      </main>
    </div>
  );
}

function BigButton({
  icon,
  title,
  text,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-3 rounded-3xl border-2 border-amber-500/50 bg-amber-500/10 px-6 py-10 text-center transition hover:border-amber-400 hover:bg-amber-500/20"
    >
      <span className="text-amber-400">{icon}</span>
      <span className="text-2xl font-bold text-stone-50">{title}</span>
      <span className="text-lg text-stone-300">{text}</span>
    </button>
  );
}
