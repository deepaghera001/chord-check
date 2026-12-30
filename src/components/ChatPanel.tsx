'use client';

import { useEffect, useMemo, useRef } from 'react';
import { McpToolSource } from '@tensorpass/aiconnect';
import { useAiChat } from '@tensorpass/aiconnect-react';
import ResultCard from './ResultCard';
import { cardsFrom, SYSTEM_PROMPT } from '@/lib/tutor';

export interface Question { id: number; text: string }

const WORKING: Record<string, string> = {
  get_chord: 'Spelling the chord', get_scale: 'Spelling the scale', chords_in_key: 'Working out the key',
  identify_chord: 'Naming the chord', check_answer: 'Checking the notes',
};

export default function ChatPanel({ question, onBusy }: { question: Question; onBusy: (busy: boolean) => void }) {
  const tools = useMemo(() => new McpToolSource('/api/mcp', 'Chord Check'), []);
  const { turns, send, stop, busy, error } = useAiChat({ system: SYSTEM_PROMPT, tools });
  const sent = useRef(0);

  useEffect(() => {
    if (sent.current === question.id) return;
    sent.current = question.id;
    void send(question.text);
  }, [question, send]);
  useEffect(() => onBusy(busy), [busy, onBusy]);

  return (
    <div className="chat">
      <ol>
        {turns.map((turn, index) => {
          const running = turn.tools.find((tool) => tool.result === null);
          return (
            <li key={index}>
              <p className="question">{turn.question}</p>
              {cardsFrom(turn.tools).map((card, position) => <ResultCard key={position} card={card} />)}
              {running ? <p className="quiet">{WORKING[running.call.name] ?? 'Working'}…</p> : null}
              {turn.answer ? <p className="answer">{turn.answer}</p> : null}
            </li>
          );
        })}
      </ol>
      {error ? <p role="alert" className="problem">{error}</p> : null}
      {busy ? <button type="button" onClick={() => stop()}>Stop</button> : null}
    </div>
  );
}
