'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { answeringState } from '@tensorpass/aiconnect';
import { useAiConnect } from '@tensorpass/aiconnect-react';
import Practice from './Practice';
import type { Question } from './ChatPanel';

// The chat and the MCP client load with the first question only.
const ChatPanel = dynamic(() => import('./ChatPanel'), { ssr: false });
const IDEAS = ['Why is it Eb and not D# in C minor?', 'Give me a ii V I in Bb major', 'What is special about the lydian scale?'];

export default function Tutor() {
  const { client, state, openPicker } = useAiConnect();
  const [question, setQuestion] = useState<Question | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const waiting = useRef<string | null>(null);
  const answering = answeringState(state);

  const put = useCallback((text: string) => setQuestion((last) => ({ id: (last?.id ?? 0) + 1, text })), []);
  const ask = (text: string) => {
    if (busy) return;
    if (answering) return put(text);
    // Keep the question, so it goes out by itself once the visitor has connected.
    waiting.current = text;
    openPicker();
  };
  useEffect(() => {
    if (answering && waiting.current) {
      put(waiting.current);
      waiting.current = null;
    }
  }, [answering, put]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft.trim());
    setDraft('');
  };

  return (
    <main>
      <Practice onAsk={ask} />
      <section className="tutor" aria-labelledby="tutor">
        <h2 id="tutor">Ask the tutor</h2>
        {state.status === 'connected' ? (
          <p className="quiet">Answers come from your {state.providerName} account.{' '}
            <button type="button" className="link" onClick={() => client.disconnect()}>Disconnect</button></p>
        ) : <p className="quiet">Your own AI account explains. This site&apos;s code works out the notes.</p>}
        {question ? <ChatPanel question={question} onBusy={setBusy} /> : (
          <ul className="ideas">
            {IDEAS.map((idea) => <li key={idea}><button type="button" className="link" onClick={() => ask(idea)}>{idea}</button></li>)}
          </ul>
        )}
        <form className="row" onSubmit={submit}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Your question"
            placeholder="Ask about a chord, scale or key" maxLength={500} />
          <button type="submit" className="main" disabled={busy || !draft.trim()}>Ask</button>
        </form>
      </section>
    </main>
  );
}
