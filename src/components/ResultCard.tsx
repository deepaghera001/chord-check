import Piano from './Piano';
import { play, toKeys } from '@/lib/sound';
import type { Card } from '@/lib/tutor';
import type { Check } from '@/lib/theory';

function Notes({ title, detail, notes, oneByOne }: { title: string; detail: string; notes: string[]; oneByOne?: boolean }) {
  const keys = toKeys(notes);
  return (
    <div className="card">
      <div className="card-head">
        <strong>{title}</strong> <span className="quiet">{detail}</span>
        <button type="button" className="small" onClick={() => play(keys, oneByOne)} aria-label={`Play ${title}`}>Play</button>
      </div>
      <p className="notes">{notes.join('  ')}</p>
      <Piano lit={keys} label={`${title} on a piano: ${notes.join(', ')}`} />
    </div>
  );
}

export function CheckResult({ check }: { check: Check }) {
  return (
    <div className={`card check ${check.verdict === 'correct' ? 'good' : check.verdict === 'wrong' ? 'bad' : 'near'}`} role="status">
      <strong>{check.target}: {check.verdict}</strong>
      {check.respell.map(({ from, to }) => <p key={from}>You wrote {from}. Here it is written {to}.</p>)}
      {check.extra.length ? <p>Does not belong: {check.extra.join(', ')}</p> : null}
      {check.missing.length ? <p>Missing: {check.missing.join(', ')}</p> : null}
    </div>
  );
}

export default function ResultCard({ card }: { card: Card }) {
  switch (card.kind) {
    case 'chord': return <Notes title={card.chord.symbol} detail={`${card.chord.root} ${card.chord.quality}`} notes={card.chord.notes} />;
    case 'scale': return <Notes title={card.scale.name} detail="scale" notes={card.scale.notes} oneByOne />;
    case 'check': return <CheckResult check={card.check} />;
    case 'key': return (
      <div className="card">
        <div className="card-head"><strong>Chords in {card.name}</strong></div>
        <div className="chips">
          {card.chords.map((chord) => (
            <button key={chord.degree} type="button" className="chip" onClick={() => play(toKeys(chord.notes))}
              aria-label={`Play ${chord.symbol}`}>
              <span className="quiet">{chord.degree}</span> {chord.symbol}
            </button>
          ))}
        </div>
      </div>
    );
  }
}
