import { Printer, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { solveDigitBookBackup, THEMES } from '../core/dictionary.ts';
import { checkCode, readsBackAs } from '../core/readPaper.ts';
import { createSplit2of3, SHARE_THEME_MAP, type Split2of3Result } from '../core/split2of3.ts';
import { pageMark, STANDARD_TABLE } from '../core/tables.ts';
import { DecoderCard } from './PaperCardView.tsx';
import { PaperReader } from './PaperReader.tsx';
import { Steps } from './Steps.tsx';
import { TablePicker } from './TablePicker.tsx';
import { FIELD, Heading, LINK, Notice, Panel, PaperSlip, PRIMARY, SECONDARY } from './ui.tsx';

type Step = 'code' | 'table' | 'serious' | 'print' | 'check' | 'done';
const STEP_NAMES = [
  'Type your code',
  'Choose the table',
  'Choose sheet or cards',
  'Look, then print',
  'Check the paper',
  'Put it away safely',
];
const STEP_NUMBER: Record<Step, number> = { code: 1, table: 2, serious: 3, print: 4, check: 5, done: 6 };

/** What goes on paper. Kept in memory only and gone when this page closes. */
type Paper = { table: number } & (
  | { kind: 'sheet'; title: string; lines: string[] }
  | { kind: 'cards'; split: Split2of3Result }
);

function makeSheet(
  digits: string,
  format: 'digits' | 'alpha36',
  themeIndex: number,
  table: number,
): Paper {
  const theme = THEMES[themeIndex % THEMES.length]!;
  const seed = globalThis.crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000;
  const { lineTexts } = solveDigitBookBackup(digits, format, theme.id, seed, table);
  return { kind: 'sheet', table, title: theme.headerPreview, lines: lineTexts };
}

interface SaveViewProps {
  initialCode: string;
  onHome: () => void;
}

export function SaveView({ initialCode, onHome }: SaveViewProps) {
  const [step, setStep] = useState<Step>('code');
  const [input, setInput] = useState(initialCode);
  const [paper, setPaper] = useState<Paper | null>(null);
  // Each new sheet gets the next style, so several saved codes don't all look the same.
  const [themeIndex, setThemeIndex] = useState(0);
  const [table, setTable] = useState(STANDARD_TABLE);
  const checked = checkCode(input);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const newSheet = () => {
    if (checked.status !== 'ok') return;
    setPaper(makeSheet(checked.digits, checked.format, themeIndex, table));
    setThemeIndex((n) => n + 1);
    setStep('print');
  };
  const newCards = () => {
    if (checked.status !== 'ok') return;
    setPaper({ kind: 'cards', table, split: createSplit2of3(checked.digits, table) });
    setStep('print');
  };

  const readsBack =
    paper !== null &&
    checked.status === 'ok' &&
    readsBackAs(
      checked.code,
      paper.kind === 'cards'
        ? { cards: paper.split.holders }
        : { lines: paper.lines },
      paper.table,
    );

  const print = () => {
    // The timeout lets the click finish before the print window blocks the page.
    window.setTimeout(() => {
      // Some browsers print the page title on every sheet, so it must not give anything away.
      const title = document.title;
      document.title = 'Notes';
      window.print();
      window.setTimeout(() => (document.title = title), 1000);
      setStep('check');
    }, 60);
  };

  const saveAnother = () => {
    setInput('');
    setTable(STANDARD_TABLE);
    setPaper(null);
    setStep('code');
  };

  return (
    <>
      <div className="no-print grid gap-8 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-12">
        <Steps names={STEP_NAMES} current={STEP_NUMBER[step]} />
        {step === 'code' && (
          <Panel>
            <Heading>What code do you want to save?</Heading>
            <form
              autoComplete="off"
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (checked.status === 'ok') setStep('table');
              }}
            >
              <div className="space-y-2">
                <label htmlFor="code" className="block text-lg leading-relaxed text-soft">
                  A PIN, a backup code or a recovery key. Numbers, or numbers and letters.
                </label>
                <input
                  id="code"
                  type="text"
                  autoFocus
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="For example 4829 or A3K9X-M2P7Q"
                  className={`${FIELD} font-mono text-2xl font-bold placeholder:font-sans placeholder:text-lg placeholder:font-normal`}
                />
              </div>

              {checked.status === 'refused' && (
                <Notice tone="bad">
                  <p>{checked.message}</p>
                </Notice>
              )}
              {checked.status === 'small-letters' && (
                <Notice tone="info">
                  <p>
                    Paper can only keep capital letters. Recovery keys usually work in capitals, but
                    most passwords don’t. If small letters matter in yours, don’t save it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setInput(checked.capitals)}
                    className={SECONDARY}
                  >
                    Capitals are fine, change it
                  </button>
                </Notice>
              )}
              {checked.status === 'ok' && checked.changed && (
                <p className="text-lg text-soft">
                  Spaces and dashes are left out. You will get back{' '}
                  <strong className="break-all font-mono text-ink">{checked.code}</strong>.
                </p>
              )}

              <button type="submit" disabled={checked.status !== 'ok'} className={PRIMARY}>
                Next
              </button>
              <p className="text-lg leading-relaxed text-soft">
                Your code stays on this screen. It is never sent or stored anywhere, and it is gone
                when you close this page.
              </p>
            </form>
          </Panel>
        )}

        {step === 'table' && checked.status === 'ok' && (
          <Panel>
            <Heading>Choose the letter table</Heading>
            <p className="text-lg leading-relaxed text-soft">
              The table decides which letters stand for which number. Table 1 is the standard one. If
              you’re not sure, keep it.
            </p>
            <TablePicker table={table} onChange={setTable} />
            <Notice tone="info">
              <p>
                {table === STANDARD_TABLE
                  ? 'Your paper will have no page number at the top. That means Table 1.'
                  : `Your paper will say “Page ${table}” at the top. That means Table ${table}, so nobody has to remember it.`}{' '}
                All tables hide your code equally well.
              </p>
            </Notice>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <button type="button" onClick={() => setStep('serious')} className={PRIMARY}>
                Next
              </button>
              <button type="button" onClick={() => setStep('code')} className={LINK}>
                Back
              </button>
            </div>
          </Panel>
        )}

        {step === 'serious' && checked.status === 'ok' && (
          <Panel>
            {checked.canSplit ? (
              <>
                <Heading>Would it be serious if someone found this paper?</Heading>
                <div className="grid gap-5 lg:grid-cols-2">
                  <Choice
                    papers={3}
                    title="Yes, it would"
                    text="You get three cards for three different places. Any two bring your code back. One alone gives away only how long it is."
                    onClick={newCards}
                  />
                  <Choice
                    papers={1}
                    title="No, not really"
                    text="You get one sheet that looks like an ordinary list. Someone who knows this method could read it."
                    onClick={newSheet}
                  />
                </div>
              </>
            ) : (
              <>
                <Heading>This code goes on one sheet</Heading>
                <Notice tone="info">
                  <p>
                    It looks like an ordinary list, but someone who finds it and knows this method
                    can read your code. If that would be serious, don’t save it this way.
                  </p>
                  <p>
                    Splitting a code over three cards is safer, but it only works for codes of 3
                    to 16 numbers without letters.
                  </p>
                </Notice>
                <button type="button" onClick={newSheet} className={PRIMARY}>
                  Make the sheet
                </button>
              </>
            )}
            <div>
              <button type="button" onClick={() => setStep('table')} className={LINK}>
                Back
              </button>
            </div>
          </Panel>
        )}

        {step === 'print' && paper && (
          <Panel>
            <Heading>{paper.kind === 'cards' ? 'Look at your three cards' : 'Look at your sheet'}</Heading>
            <PaperPreview paper={paper} />
            {readsBack ? (
              <Notice tone="good">
                <p>
                  Checked on screen: {paper.kind === 'cards' ? 'any two of these cards' : 'these words'}{' '}
                  give back{' '}
                  <strong className="break-all font-mono text-ink">
                    {checked.status === 'ok' && checked.code}
                  </strong>
                  . After printing, you check the paper itself.
                </p>
              </Notice>
            ) : (
              <Notice tone="bad">
                <p>These words don’t give your code back. Press “Use other words”.</p>
              </Notice>
            )}
            <p className="text-lg leading-relaxed text-soft">
              A <strong className="text-ink">decoder card</strong> prints with it, on its own
              page. It explains how to read the words with a pencil, even without this app.
            </p>
            <Notice tone="info">
              <p>
                Print on <strong>one side only</strong>. If your printer uses both sides, switch that
                off, so that every page is a separate piece of paper.
              </p>
            </Notice>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={print} disabled={!readsBack} className={PRIMARY}>
                <Printer className="h-5 w-5" />
                Print {paper.kind === 'cards' ? '4' : '2'} pages
              </button>
              <button
                type="button"
                onClick={paper.kind === 'cards' ? newCards : newSheet}
                className={SECONDARY}
              >
                <Shuffle className="h-5 w-5" />
                Use other words
              </button>
            </div>
            <button type="button" onClick={() => setStep('serious')} className={LINK}>
              Back
            </button>
          </Panel>
        )}

        {step === 'check' && paper && checked.status === 'ok' && (
          <Panel>
            <Heading>Check my paper</Heading>
            <p className="text-lg leading-relaxed text-soft">
              Pick up what you just printed. The words are hidden here, so this shows that your code
              really comes back from the paper.
              {paper.table !== STANDARD_TABLE &&
                ` It should say “Page ${paper.table}” at the top.`}
            </p>
            <PaperReader
              check={{
                code: checked.code,
                split: paper.kind === 'cards',
                table: paper.table,
                onPassed: () => setStep('done'),
              }}
            />
            <button type="button" onClick={() => setStep('print')} className={LINK}>
              It didn’t print. Go back
            </button>
          </Panel>
        )}

        {step === 'done' && paper && (
          <Panel>
            <Heading>Your paper works. Now put it away safely</Heading>
            <Notice tone="good">
              <p>Your code came back from the paper.</p>
            </Notice>
            <ul className="list-disc space-y-4 pl-6 text-xl leading-relaxed marker:text-pen">
              {paper.kind === 'cards' ? (
                <>
                  <li>
                    Look at the third card too. It should have the same number at the top, and each
                    of its two lists should match a list on the cards you typed, word for word.
                  </li>
                  <li>Put the three cards in three different places, or give them to three people.</li>
                  <li>Keep the decoder card somewhere you will find it.</li>
                </>
              ) : (
                <>
                  <li>Put the sheet somewhere you will find it again.</li>
                  <li>Keep the decoder card in a different place. Together they give your code away.</li>
                </>
              )}
              <li>Tick the small square on the paper, so you know it was checked.</li>
            </ul>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={onHome} className={PRIMARY}>
                Finish
              </button>
              <button type="button" onClick={saveAnother} className={SECONDARY}>
                Save another code
              </button>
            </div>
          </Panel>
        )}
      </div>

      {/* PRINTED PAGES */}
      {paper && (step === 'print' || step === 'check') && <PrintedPages paper={paper} />}
    </>
  );
}

function Choice({
  papers,
  title,
  text,
  onClick,
}: {
  papers: number;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col rounded-2xl border-2 border-line bg-white text-left transition-colors hover:border-pen"
    >
      <span
        aria-hidden
        className="flex h-36 w-full items-center justify-center gap-3 rounded-t-[0.875rem] bg-marker-tint transition-colors group-hover:bg-marker"
      >
        {Array.from({ length: papers }, (_, i) => (
          <span
            key={i}
            className="flex h-24 w-[4.5rem] flex-col gap-2 rounded-sm border border-line bg-white p-2.5 shadow-sm"
          >
            <span className="h-1.5 w-3/4 rounded-full bg-ink" />
            <span className="h-1 w-full rounded-full bg-line" />
            <span className="h-1 w-5/6 rounded-full bg-line" />
            <span className="h-1 w-full rounded-full bg-line" />
          </span>
        ))}
      </span>
      <span className="space-y-2 p-6">
        <span className="block text-2xl font-bold text-pen">{title}</span>
        <span className="block text-lg leading-relaxed">{text}</span>
      </span>
    </button>
  );
}

function PaperPreview({ paper }: { paper: Paper }) {
  if (paper.kind === 'sheet') {
    return (
      <PaperSlip className="p-6 sm:p-8">
        <p className="flex justify-between gap-4 border-b border-line pb-3 text-xl font-bold">
          {paper.title}
          <span className="shrink-0 text-lg font-normal">{pageMark(paper.table)}</span>
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-8 text-xl leading-relaxed">
          {paper.lines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      </PaperSlip>
    );
  }
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {paper.split.holders.map((holder) => (
        <PaperSlip key={holder.holderNumber} className="space-y-3 p-5">
          <p className="flex justify-between font-mono text-sm">
            <span>{pageMark(paper.table)}</span>
            <span>No. {holder.setNumber}</span>
          </p>
          {holder.parts.map((part) => (
            <div key={part.label}>
              <p className="font-bold italic">{part.title}</p>
              <p className="text-lg">{part.disguisedText}</p>
            </div>
          ))}
        </PaperSlip>
      ))}
    </div>
  );
}

/**
 * The disguised pages must read as ordinary lists: no code names, stamps or version numbers.
 * The empty square is for the owner to tick after checking the paper.
 */
function PrintedPages({ paper }: { paper: Paper }) {
  const page = pageMark(paper.table);
  const pageStyle = 'print-only-card print-page-break hidden rounded-2xl bg-white p-6 text-stone-900';
  const square = <span className="h-3.5 w-3.5 shrink-0 border border-stone-500" />;
  return (
    <div>
      {paper.kind === 'sheet' ? (
        <article className={pageStyle}>
          <header className="flex items-center justify-between border-b-2 border-stone-900 pb-3">
            <h1 className="font-editorial text-2xl font-bold text-stone-950">Notes &amp; Lists</h1>
            <span className="font-mono text-sm">{page}</span>
          </header>
          <section className="mt-5 rounded-xl border border-stone-400 p-4">
            <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2">
              <h2 className="font-editorial text-base font-bold text-stone-950">{paper.title}</h2>
              {square}
            </div>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-8 font-editorial text-lg leading-relaxed text-stone-900">
              {paper.lines.map((line, i) => (
                <li key={i} className="break-inside-avoid">
                  {line}
                </li>
              ))}
            </ol>
          </section>
        </article>
      ) : (
        paper.split.holders.map((holder) => (
          <article key={holder.holderNumber} className={pageStyle}>
            <header className="flex items-center justify-between border-b-2 border-stone-900 pb-3">
              <h1 className="font-editorial text-2xl font-bold text-stone-950">Notes &amp; Lists</h1>
              <div className="flex items-center gap-3 font-mono text-sm">
                <span>{page}</span>
                <span>No. {holder.setNumber}</span>
                {square}
              </div>
            </header>
            <div className="mt-5 space-y-5">
              {holder.parts.map((part) => (
                <section key={part.label} className="rounded-xl border border-stone-400 p-4">
                  <h2 className="font-editorial text-lg font-bold italic text-stone-900">
                    {SHARE_THEME_MAP[part.label].title}
                  </h2>
                  <p className="mt-2 font-editorial text-xl leading-relaxed text-stone-950">
                    {part.disguisedText}
                  </p>
                </section>
              ))}
            </div>
          </article>
        ))
      )}
      <DecoderCard printOnly table={paper.table} />
    </div>
  );
}
