'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Piano from './Piano';
import { CheckResult } from './ResultCard';
import { play } from '@/lib/sound';
import { checkNotes, getChord, identifyKeys, TheoryError } from '@/lib/theory';
import type { Check } from '@/lib/theory';

const CHALLENGES = ['Ebm7', 'F#dim', 'Bbmaj7', 'Dbaug', 'G#m', 'Cm7b5', 'Ab7', 'Bsus4', 'F#maj7', 'Gdim7'];

/** Everything here runs without an AI account. The AI is only asked to explain. */
export default function Practice({ onAsk }: { onAsk: (question: string) => void }) {
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState('');
  const [check, setCheck] = useState<Check | null>(null);
  const [problem, setProblem] = useState('');
  const [pressed, setPressed] = useState<number[]>([]);
  const symbol = CHALLENGES[turn % CHALLENGES.length]!;
  const named = identifyKeys(pressed);

  const mark = (event: FormEvent) => {
    event.preventDefault();
    try {
      const chord = getChord(symbol);
      setCheck(checkNotes({ name: chord.symbol, notes: chord.notes }, answer.split(/[\s,]+/).filter(Boolean)));
      setProblem('');
    } catch (error) {
      if (!(error instanceof TheoryError)) throw error;
      setCheck(null);
      setProblem(error.message);
    }
  };
  const next = () => {
    setTurn(turn + 1);
    setAnswer('');
    setCheck(null);
    setProblem('');
  };
  const toggle = (key: number) => {
    const adding = !pressed.includes(key);
    if (adding) play([key]);
    setPressed(adding ? [...pressed, key].sort((a, b) => a - b) : pressed.filter((item) => item !== key));
  };

  return (
    <div className="practice">
      <section aria-labelledby="spell">
        <h2 id="spell">Spell this chord</h2>
        <p className="target">{symbol}</p>
        <form className="row" onSubmit={mark}>
          <input value={answer} onChange={(event) => setAnswer(event.target.value)} aria-label={`Notes of ${symbol}`}
            placeholder="Notes, such as C E G" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <button type="submit" className="main" disabled={!answer.trim()}>Check</button>
          <button type="button" onClick={next}>Next</button>
        </form>
        {problem ? <p role="alert" className="problem">{problem}</p> : null}
        {check ? <CheckResult check={check} /> : null}
        {check ? (
          <button type="button" className="link" onClick={() => onAsk(check.verdict === 'correct'
            ? `I spelled ${symbol} correctly as ${check.given.join(' ')}. Where would I use this chord?`
            : `I spelled ${symbol} as ${check.given.join(' ')}. What did I get wrong, and why?`)}>
            {check.verdict === 'correct' ? 'Ask where this chord is used' : 'Ask why'}
          </button>
        ) : null}
      </section>

      <section aria-labelledby="keys">
        <h2 id="keys">Name what you play</h2>
        <Piano lit={pressed} onToggle={toggle} />
        <div className="row under-piano">
          <p aria-live="polite">
            {named ? <><strong>{named.symbol}</strong> <span className="quiet">{named.notes.join(' ')}</span></>
              : pressed.length < 3 ? 'Press three or more keys.' : 'These keys are not a chord this page knows.'}
          </p>
          {pressed.length ? <button type="button" onClick={() => play(pressed)}>Play</button> : null}
          {pressed.length ? <button type="button" onClick={() => setPressed([])}>Clear</button> : null}
        </div>
      </section>
    </div>
  );
}
