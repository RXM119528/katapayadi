import { Check, Printer, Shuffle } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { solveDigitBookBackup, THEMES } from '../core/dictionary.ts';
import { CHECKED_LINE, checkCode, printedDate, readsBackAs } from '../core/readPaper.ts';
import { createSplit2of3, type HolderBundle, type Split2of3Result } from '../core/split2of3.ts';
import { isShuffled, pageMark, STANDARD_TABLE, type Table } from '../core/tables.ts';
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

type PrintPart = 'all' | 'list' | 'card';

/** What goes on paper. Kept in memory only and gone when this page closes. */
type Paper = { table: Table } & (
  | { kind: 'sheet'; title: string; lines: string[] }
  | { kind: 'cards'; split: Split2of3Result }
);

function makeSheet(
  digits: string,
  format: 'digits' | 'alpha36',
  themeIndex: number,
  table: Table,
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
  const [table, setTable] = useState<Table>(STANDARD_TABLE);
  /** A shuffled sheet and its decoder card are printed apart, so no single file holds both. */
  const [part, setPart] = useState<PrintPart>('all');
  const [printed, setPrinted] = useState<PrintPart[]>([]);
  const checked = checkCode(input);
  const shuffled = isShuffled(table);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const newSheet = () => {
    if (checked.status !== 'ok') return;
    setPaper(makeSheet(checked.digits, checked.format, themeIndex, table));
    setThemeIndex((n) => n + 1);
    setPart(shuffled ? 'list' : 'all');
    setPrinted([]);
    setStep('print');
  };
  const newCards = () => {
    if (checked.status !== 'ok') return;
    // Cards always use the standard table. With a shuffled one, losing the decoder card would lose
    // the code, although any two cards should be enough.
    setPaper({
      kind: 'cards',
      table: STANDARD_TABLE,
      split: createSplit2of3(checked.digits, STANDARD_TABLE),
    });
    setPart('all');
    setPrinted([]);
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

  const print = (what: PrintPart) => {
    setPart(what);
    // The timeout lets the click finish before the print window blocks the page.
    window.setTimeout(() => {
      // Some browsers print the page title on every sheet, so it must not give anything away.
      const title = document.title;
      document.title = what === 'card' ? 'Card' : 'Notes';
      window.print();
      window.setTimeout(() => (document.title = title), 1000);
      setPrinted((parts) => [...parts, what]);
      if (what === 'all') setStep('check');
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
              The table decides which letters stand for which number. If you’re not sure, keep the
              standard one.
            </p>
            <TablePicker table={table} onChange={setTable} />
            <Notice tone="info">
              {shuffled ? (
                <>
                  <p>
                    <strong>If you lose the decoder card, your code is gone for good.</strong> The
                    app doesn’t keep the table. You will print two decoder cards, to keep in two
                    places away from the sheet.
                  </p>
                  <p>
                    Someone who finds only the sheet can’t simply read it. But an expert with a
                    computer can still work out a long code, or narrow a short one down to some
                    guesses.
                  </p>
                </>
              ) : (
                <p>Your paper will have no page number at the top. That means the standard table.</p>
              )}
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
                    text={`You get three cards for three different places. Any two bring your code back. One alone gives away only how long it is.${shuffled ? ' The cards use the standard table, not your shuffled one.' : ''}`}
                    onClick={newCards}
                  />
                  <Choice
                    papers={1}
                    title="No, not really"
                    text={
                      shuffled
                        ? 'You get one sheet that looks like an ordinary list, and two decoder cards. You need the sheet and one card to get your code back.'
                        : 'You get one sheet that looks like an ordinary list. Someone who knows this method could read it.'
                    }
                    onClick={newSheet}
                  />
                </div>
              </>
            ) : (
              <>
                <Heading>This code goes on one sheet</Heading>
                <Notice tone="info">
                  {shuffled ? (
                    <p>
                      It looks like an ordinary list. Your shuffled table keeps most people from
                      reading it, but an expert with a computer can still work out a long code. If
                      that would be serious, don’t save it this way.
                    </p>
                  ) : (
                    <p>
                      It looks like an ordinary list, but someone who finds it and knows this method
                      can read your code. If that would be serious, don’t save it this way.
                    </p>
                  )}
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
            {isShuffled(paper.table) ? (
              <p className="text-lg leading-relaxed text-soft">
                Print the sheet and the decoder cards{' '}
                <strong className="text-ink">one after the other</strong>. Only the decoder card has
                your table and its code. If you save them as PDFs, keep the two files apart too.
              </p>
            ) : (
              <p className="text-lg leading-relaxed text-soft">
                A <strong className="text-ink">decoder card</strong> prints with it, on its own
                page. It explains how to read the words with a pencil, even without this app.
              </p>
            )}
            <Notice tone="info">
              <p>
                Print on <strong>one side only</strong>. If your printer uses both sides, switch that
                off, so that every page is a separate piece of paper.
              </p>
            </Notice>
            <div className="flex flex-wrap gap-3">
              {isShuffled(paper.table) ? (
                (['list', 'card'] as const).map((what) => (
                  <button
                    key={what}
                    type="button"
                    onClick={() => print(what)}
                    disabled={!readsBack || (what === 'card' && !printed.includes('list'))}
                    className={printed.includes(what) ? SECONDARY : PRIMARY}
                  >
                    {printed.includes(what) ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Printer className="h-5 w-5" />
                    )}
                    {what === 'list' ? '1. Print the sheet' : '2. Print two decoder cards'}
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  onClick={() => print('all')}
                  disabled={!readsBack}
                  className={PRIMARY}
                >
                  <Printer className="h-5 w-5" />
                  Print {paper.kind === 'cards' ? '4' : '2'} pages
                </button>
              )}
              <button
                type="button"
                onClick={paper.kind === 'cards' ? newCards : newSheet}
                className={SECONDARY}
              >
                <Shuffle className="h-5 w-5" />
                Use other words
              </button>
            </div>
            {printed.includes('list') && printed.includes('card') && (
              <button type="button" onClick={() => setStep('check')} className={PRIMARY}>
                Next, check the paper
              </button>
            )}
            <div>
              <button type="button" onClick={() => setStep('serious')} className={LINK}>
                Back
              </button>
            </div>
          </Panel>
        )}

        {step === 'check' && paper && checked.status === 'ok' && (
          <Panel>
            <Heading>Check my paper</Heading>
            <p className="text-lg leading-relaxed text-soft">
              Pick up what you just printed. The words are hidden here, so this shows that your code
              really comes back from the paper.
              {paper.table !== STANDARD_TABLE &&
                ` It should say “${pageMark(paper.table)}” at the top, and so should the decoder card.`}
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
                  {isShuffled(paper.table) ? (
                    <li>
                      Keep the two decoder cards in two other places.{' '}
                      <strong>Without one of them, your code is gone for good.</strong>
                    </li>
                  ) : (
                    <li>
                      Keep the decoder card in a different place. Together they give your code away.
                    </li>
                  )}
                </>
              )}
              <li>Write today’s date after “Checked on” on the paper, so you know later that it works.</li>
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
      {paper && (step === 'print' || step === 'check') && <PrintedPages paper={paper} part={part} />}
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
  const [when] = useState(() => new Date());
  if (paper.kind === 'sheet') {
    return (
      <PaperSlip className="p-6 sm:p-10">
        <PageFace table={paper.table} when={when}>
          <SheetList title={paper.title} lines={paper.lines} />
        </PageFace>
      </PaperSlip>
    );
  }
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {paper.split.holders.map((holder) => (
        <PaperSlip key={holder.holderNumber} className="p-5">
          <PageFace table={paper.table} setNumber={holder.setNumber} when={when}>
            <CardLists holder={holder} />
          </PageFace>
        </PaperSlip>
      ))}
    </div>
  );
}

/**
 * The disguised pages must read as ordinary lists: no code names, stamps or version numbers.
 * Everything on them sits in one column, one row below the other. That way PDF viewers keep the
 * reading order and people can select a single line.
 */
function PrintedPages({ paper, part }: { paper: Paper; part: PrintPart }) {
  const [when, setWhen] = useState(() => new Date());
  useEffect(() => {
    // The paper shows when it was printed, not when its words were made.
    const update = () => flushSync(() => setWhen(new Date()));
    window.addEventListener('beforeprint', update);
    return () => window.removeEventListener('beforeprint', update);
  }, []);
  const pageStyle = 'print-only-card print-list-page print-page-break hidden font-editorial';
  return (
    <div>
      {part === 'card' ? null : paper.kind === 'sheet' ? (
        <article className={pageStyle}>
          <PageFace table={paper.table} when={when}>
            <SheetList title={paper.title} lines={paper.lines} />
          </PageFace>
        </article>
      ) : (
        paper.split.holders.map((holder) => (
          <article key={holder.holderNumber} className={pageStyle}>
            <PageFace table={paper.table} setNumber={holder.setNumber} when={when}>
              <CardLists holder={holder} />
            </PageFace>
          </article>
        ))
      )}
      {(part === 'card' ? [1, 2] : part === 'all' ? [1] : []).map((copy) => (
        <div key={copy} className="print-page-break">
          <DecoderCard printOnly table={paper.table} />
        </div>
      ))}
    </div>
  );
}

/** One disguised page, the same on screen and on paper. */
function PageFace({
  table,
  setNumber,
  when,
  children,
}: {
  table: Table;
  setNumber?: string;
  when: Date;
  children: ReactNode;
}) {
  const numbers = [pageMark(table), setNumber && `No. ${setNumber}`].filter(Boolean).join(' · ');
  return (
    <>
      <header className="border-b-2 border-ink pb-3">
        <h2 className="text-2xl font-bold print:text-4xl">Notes &amp; Lists</h2>
        {numbers && <p className="mt-1.5 text-lg font-bold print:text-xl">{numbers}</p>}
        <p className="mt-1.5 text-base text-soft print:text-lg print:text-ink">{printedDate(when)}</p>
      </header>
      {children}
      <p className="mt-8 flex items-end gap-3 text-lg print:mt-12">
        <span className="shrink-0">{CHECKED_LINE}</span>
        <span className="h-px w-full max-w-60 bg-ink" />
      </p>
    </>
  );
}

function SheetList({ title, lines }: { title: string; lines: string[] }) {
  // The longest lists have 20 lines, and they must still fit on one page.
  const long = lines.length > 9;
  return (
    <section className="mt-6 print:mt-8">
      <h3 className="text-xl font-bold print:text-2xl">{title}</h3>
      <ol className={`mt-2 list-decimal text-xl ${long ? 'print:text-lg' : 'print:text-2xl'}`}>
        {lines.map((line, i) => (
          <li
            key={i}
            className={`ml-9 break-inside-avoid border-b border-line pl-1 ${long ? 'py-1.5 print:py-0.5' : 'py-3'}`}
          >
            {line}
          </li>
        ))}
      </ol>
    </section>
  );
}

function CardLists({ holder }: { holder: HolderBundle }) {
  return holder.parts.map((part) => (
    <section key={part.label} className="mt-6 break-inside-avoid print:mt-10">
      <h3 className="text-xl font-bold print:text-2xl">{part.title}</h3>
      <p className="mt-1 border-b border-line py-3 text-lg print:text-2xl">{part.disguisedText}</p>
    </section>
  ));
}
