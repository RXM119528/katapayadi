import { ArrowLeft, ArrowRight, BookOpenText, PenLine } from 'lucide-react';
import { useState } from 'react';
import { LearnView } from './components/LearnView.tsx';
import { PaperReader } from './components/PaperReader.tsx';
import { SaveView } from './components/SaveView.tsx';
import { Heading, LINK, Panel } from './components/ui.tsx';
import { getPristineOfflineHtml } from './core/pristineHtml.ts';

type View = 'home' | 'save' | 'read' | 'learn';

/** Hidden until the owner locks the final version, so that no early copies stay around. */
const SHOW_DOWNLOAD: boolean = false;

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

  const home = view === 'home';

  return (
    <div
      className={`flex min-h-dvh flex-col print:block print:min-h-0 ${home ? 'bg-marker print:bg-white' : ''}`}
    >
      <header className={`no-print ${home ? '' : 'bg-marker'}`}>
        <div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <button type="button" onClick={() => go('home')} className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-pen text-2xl font-bold text-white">
              क
            </span>
            <span className="text-2xl font-bold tracking-tight">Katapayadi</span>
          </button>
          {!home && (
            <button
              type="button"
              onClick={() => go('home')}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3 text-lg font-bold hover:bg-white/50"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
              Start page
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-8 sm:px-8 md:py-12 print:block print:max-w-none print:p-0">
        {home && (
          <div className="grid items-center gap-12 md:my-auto md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-20">
            <div>
              <h1 className="text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
                Hide a code inside an ordinary list
              </h1>
              <p className="mt-5 max-w-lg text-xl leading-relaxed">
                Your PIN or backup code becomes a shopping list or a recipe on paper. Later, the
                words give you the code back.
              </p>
              <div className="mt-8 space-y-4">
                <BigButton
                  primary
                  icon={<PenLine className="h-8 w-8" aria-hidden />}
                  title="Save a code on paper"
                  text="Type your code and print it."
                  onClick={() => go('save')}
                />
                <BigButton
                  icon={<BookOpenText className="h-8 w-8" aria-hidden />}
                  title="Read a code from paper"
                  text="Type the words and see your code."
                  onClick={() => go('read')}
                />
              </div>
            </div>
            <ListPicture />
          </div>
        )}

        {view === 'save' && <SaveView initialCode={codeToSave} onHome={() => go('home')} />}

        {view === 'read' && (
          <Panel>
            <div className="space-y-4">
              <Heading>Read a code from paper</Heading>
              <p className="text-lg leading-relaxed text-soft">
                For sheets and cards printed with this app. It works for codes with only numbers and
                for codes with letters.
              </p>
            </div>
            <PaperReader onSaveInstead={(code) => go('save', code)} />
          </Panel>
        )}

        {view === 'learn' && <LearnView />}

        <footer className="no-print mt-auto flex flex-wrap gap-x-8 gap-y-1 pt-14">
          {view !== 'learn' && (
            <button type="button" onClick={() => go('learn')} className={LINK}>
              Learn how it works
            </button>
          )}
          {home && SHOW_DOWNLOAD && (
            <button type="button" onClick={downloadOfflineCopy} className={LINK}>
              Download to use without internet
            </button>
          )}
        </footer>
      </main>
    </div>
  );
}

/** A real example: these words are what the app prints for the made-up PIN 2891. */
function ListPicture() {
  return (
    <figure className="mx-auto w-full max-w-md pb-6 pt-4">
      <div className="relative -rotate-3 rounded-sm bg-white px-8 pb-24 pt-14 font-editorial shadow-[0_24px_40px_-18px_rgb(27_33_64/0.5)]">
        <span
          aria-hidden
          className="absolute left-1/2 top-4 h-8 w-8 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff8a7d,#d92b1f_60%)] shadow-[0_4px_5px_rgb(27_33_64/0.35)]"
        />
        <p className="border-b-2 border-ink pb-3 text-2xl font-bold">Weekend Market List</p>
        <p className="border-b border-line py-4 text-2xl">1. Cake, Lean, Guava</p>
        <p aria-hidden className="h-12 border-b border-line" />
        <p aria-hidden className="h-12 border-b border-line" />
      </div>
      <figcaption className="relative -mt-14 ml-auto w-fit rotate-2 rounded-xl bg-pen px-6 py-4 text-white">
        <span className="block text-lg">This list hides the PIN</span>
        <span className="block font-mono text-4xl font-bold tracking-widest">2891</span>
      </figcaption>
    </figure>
  );
}

function BigButton({
  icon,
  title,
  text,
  primary = false,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  primary?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-4 rounded-2xl px-5 py-5 text-left sm:gap-5 sm:px-6 transition-colors ${
        primary ? 'bg-pen text-white hover:bg-pen-dark' : 'bg-white text-ink hover:bg-pen-tint'
      }`}
    >
      <span className={`shrink-0 ${primary ? '' : 'text-pen'}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-bold leading-tight sm:text-2xl">{title}</span>
        <span className="mt-1 block text-base sm:text-lg">{text}</span>
      </span>
      <ArrowRight
        className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        aria-hidden
      />
    </button>
  );
}
