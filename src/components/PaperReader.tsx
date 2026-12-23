import { useState } from 'react';
import { solveDigitBookBackup } from '../core/dictionary.ts';
import { secretToDigits } from '../core/katapayadi.ts';
import {
  checkCode,
  EMPTY_CARD,
  readTypedPaper,
  toCardDrafts,
  type CardDraft,
  type ReadResult,
} from '../core/readPaper.ts';
import { recoverFromTwoCards, type CardsResult } from '../core/split2of3.ts';
import { FIELD, LINK, Notice, PRIMARY, SECONDARY } from './ui.tsx';

/** A made-up code with letters in it, so people can see that those work too. */
const EXAMPLE_CODE = 'A3K9XM2P7Q';
const EXAMPLE_WORDS = solveDigitBookBackup(
  secretToDigits(EXAMPLE_CODE, 'alpha36').digits,
  'alpha36',
  'grocery',
  7,
).plainText;

interface PaperReaderProps {
  /**
   * Set right after printing. Then the code is compared instead of shown, and we already know
   * whether the paper is one sheet or split cards.
   */
  check?: { code: string; split: boolean; onPassed: () => void };
  /** Offered when someone types a code of their own instead of words from paper. */
  onSaveInstead?: (code: string) => void;
}

/** The only place in the app that turns words from paper back into a code. */
export function PaperReader({ check, onSaveInstead }: PaperReaderProps) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<ReadResult | null>(null);
  const [notSplit, setNotSplit] = useState(false);
  const [cards, setCards] = useState<[CardDraft, CardDraft] | null>(
    check?.split ? [EMPTY_CARD, EMPTY_CARD] : null,
  );
  const [wrongCode, setWrongCode] = useState(false);
  const isExample = text === EXAMPLE_WORDS;

  const change = (value: string) => {
    setText(value);
    setResult(null);
    setNotSplit(false);
    setWrongCode(false);
  };

  const read = (value = text) => {
    const next = readTypedPaper(value);
    if (!check && next.kind === 'split-card') {
      setCards(toCardDrafts(value));
      return;
    }
    if (check && next.kind === 'lists') {
      const passed = next.lists.length === 1 && next.lists[0]!.result.ok;
      if (passed && next.lists[0]!.result.secret === check.code) {
        check.onPassed();
        return;
      }
      setWrongCode(passed);
    }
    setResult(next);
  };

  if (cards) {
    return (
      <TwoCards
        cards={cards}
        onChange={setCards}
        check={check}
        onBack={
          check
            ? undefined
            : () => {
                setCards(null);
                setResult(null);
              }
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <form
        className="space-y-4"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          read();
        }}
      >
        <label htmlFor="paper-words" className="block text-lg font-semibold text-stone-100">
          Type the words from your paper, one line at a time
        </label>
        <textarea
          id="paper-words"
          rows={5}
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(e) => change(e.target.value)}
          placeholder={'1. Bay, Cider, Seitan, Oak\n2. View, Lemon, Cave, Day'}
          className={`${FIELD} font-editorial leading-relaxed`}
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="submit" disabled={!text.trim()} className={PRIMARY}>
            {check ? 'Check my paper' : 'Show my code'}
          </button>
          {!check && !text.trim() && (
            <button
              type="button"
              onClick={() => {
                change(EXAMPLE_WORDS);
                read(EXAMPLE_WORDS);
              }}
              className={LINK}
            >
              Show me an example
            </button>
          )}
        </div>
      </form>

      {result?.kind === 'only-numbers' && (
        <Notice tone="bad">
          <p>
            This box needs the <strong>words</strong> from your paper, not numbers.
          </p>
          {onSaveInstead && <SaveInstead code={text} onSave={onSaveInstead} />}
        </Notice>
      )}

      {result?.kind === 'split-card' && (
        <Notice tone="bad">
          <p>This is one of three split cards. Use the single sheet you just printed instead.</p>
        </Notice>
      )}

      {result?.kind === 'lists' &&
        (wrongCode ? (
          <Notice tone="bad">
            <p>
              These words hold a different code. You may have picked up another sheet. Use the one
              you just printed.
            </p>
          </Notice>
        ) : !check && result.couldBeSplit && !notSplit ? (
          <Notice tone="info">
            <p className="font-semibold">
              Look at the top of your paper. Does it say “No.” and four numbers, like “No. 3954”?
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setNotSplit(true)} className={SECONDARY}>
                No, show my code
              </button>
              <button
                type="button"
                onClick={() => setCards(toCardDrafts(text))}
                className={SECONDARY}
              >
                Yes, it does
              </button>
            </div>
          </Notice>
        ) : (
          result.lists.map(({ heading, result: list }, n) =>
            list.ok ? (
              <Answer key={n} code={list.secret} heading={result.lists.length > 1 ? heading : ''}>
                {isExample && (
                  <p>
                    This is an example with a made-up code. Your own sheet works the same way, with
                    or without letters in the code.{' '}
                    <button type="button" onClick={() => change('')} className={LINK}>
                      Clear it and type my own
                    </button>
                  </p>
                )}
              </Answer>
            ) : list.lines.some((l) => l.valid) ? (
              <Notice key={n} tone="bad">
                <p className="font-semibold">
                  {list.failedLines.length === 1
                    ? `Line ${list.failedLines[0]} doesn’t look right.`
                    : `Lines ${list.failedLines.join(', ')} don’t look right.`}{' '}
                  Compare with your paper.
                </p>
                <ol className="space-y-1">
                  {list.lines.map((line, i) => (
                    <li
                      key={i}
                      className={`flex justify-between gap-3 rounded-lg px-3 py-2 ${
                        line.valid ? 'text-stone-300' : 'bg-rose-500/20 font-semibold text-rose-50'
                      }`}
                    >
                      <span>{line.text}</span>
                      <span className="shrink-0">{line.valid ? 'OK' : 'Check this'}</span>
                    </li>
                  ))}
                </ol>
                <p>If every word matches, a whole line may be missing or in the wrong place.</p>
              </Notice>
            ) : (
              <Notice key={n} tone="bad">
                <p className="font-semibold">There is no code in these words.</p>
                <p>
                  <strong>If they came from your paper,</strong> compare every word. One wrong or
                  missing word is enough to stop it. Put each numbered line on its own line.
                  {!check &&
                    ' Paper printed before the update of 23 December 2026 can’t be read here. Print a new sheet from your original code.'}
                </p>
                {onSaveInstead && (
                  <>
                    <p>
                      <strong>If this is your own code or word,</strong> it has to be turned into a
                      sheet first.
                    </p>
                    <SaveInstead code={text} onSave={onSaveInstead} />
                  </>
                )}
                {!check && (
                  <p>
                    <button
                      type="button"
                      onClick={() => setCards(toCardDrafts(text))}
                      className={LINK}
                    >
                      My paper has “No.” and four numbers at the top
                    </button>
                  </p>
                )}
              </Notice>
            ),
          )
        ))}
    </div>
  );
}

function SaveInstead({ code, onSave }: { code: string; onSave: (code: string) => void }) {
  const typed = code.trim();
  // Only a single word or number can be somebody's own code; a list of words is not.
  const usable = !/\s/.test(typed) && ['ok', 'small-letters'].includes(checkCode(typed).status);
  return (
    <button type="button" onClick={() => onSave(usable ? typed : '')} className={SECONDARY}>
      {usable && typed.length <= 20 ? `Save “${typed}” on paper` : 'Save a code on paper'}
    </button>
  );
}

function Answer({
  code,
  heading = '',
  children,
}: {
  code: string;
  heading?: string;
  children?: React.ReactNode;
}) {
  return (
    <Notice tone="good">
      <p className="font-semibold">{heading ? `The code in “${heading}”:` : 'Your code is:'}</p>
      <p className="break-all font-mono text-3xl font-bold tracking-wider text-amber-300">{code}</p>
      {children}
    </Notice>
  );
}

function TwoCards({
  cards,
  onChange,
  check,
  onBack,
}: {
  cards: [CardDraft, CardDraft];
  onChange: (cards: [CardDraft, CardDraft]) => void;
  check: PaperReaderProps['check'];
  onBack?: () => void;
}) {
  const [result, setResult] = useState<CardsResult | null>(null);

  const edit = (index: 0 | 1, patch: Partial<CardDraft>) => {
    const next: [CardDraft, CardDraft] = [...cards];
    next[index] = { ...next[index], ...patch };
    onChange(next);
    setResult(null);
  };

  const complete = cards.every((c) => c.setNumber.trim() && c.sections.every((s) => s.trim()));

  return (
    <form
      className="space-y-5"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        const next = recoverFromTwoCards(...cards);
        if (check && next.ok) {
          if (next.secret === check.code) {
            check.onPassed();
            return;
          }
          setResult({
            ok: false,
            error: 'These cards hold a different code. Use the cards you just printed.',
          });
          return;
        }
        setResult(next);
      }}
    >
      <p className="text-lg text-stone-200">
        {check
          ? 'Pick any two of your three cards and type what is on them.'
          : 'Your code is split over three cards. Type what is on any two of them.'}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {([0, 1] as const).map((index) => {
          const name = index === 0 ? 'First card' : 'Second card';
          const card = cards[index];
          return (
            <fieldset
              key={index}
              className="space-y-3 rounded-xl border border-stone-700 bg-stone-950/50 p-4"
            >
              <legend className="px-2 text-lg font-bold text-amber-300">{name}</legend>
              <label className="block space-y-1.5">
                <span className="text-base text-stone-200">Number at the top</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={card.setNumber}
                  onChange={(e) => edit(index, { setNumber: e.target.value })}
                  placeholder="No."
                  className={FIELD}
                />
              </label>
              {([0, 1] as const).map((part) => (
                <label key={part} className="block space-y-1.5">
                  <span className="text-base text-stone-200">
                    {part === 0 ? 'Words in the first box' : 'Words in the second box'}
                  </span>
                  <textarea
                    rows={2}
                    autoComplete="off"
                    spellCheck={false}
                    value={card.sections[part]}
                    onChange={(e) => {
                      const sections: [string, string] = [...card.sections];
                      sections[part] = e.target.value;
                      edit(index, { sections });
                    }}
                    className={`${FIELD} font-editorial`}
                  />
                </label>
              ))}
            </fieldset>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" disabled={!complete} className={PRIMARY}>
          {check ? 'Check my cards' : 'Show my code'}
        </button>
        {onBack && (
          <button type="button" onClick={onBack} className={LINK}>
            My paper has no “No.” at the top
          </button>
        )}
      </div>
      {result &&
        (result.ok ? (
          <Answer code={result.secret} />
        ) : (
          <Notice tone="bad">
            <p>{result.error}</p>
          </Notice>
        ))}
    </form>
  );
}
