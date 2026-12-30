import type { Chord, Check, FoundChord, KeyChord, Scale } from './theory';

export const SYSTEM_PROMPT = [
  'You are the music theory tutor on Chord Check.',
  'Code decides every note; you explain. Never state the notes of a chord, scale or key, name a chord, or mark an answer',
  'unless a tool returned it in this conversation. If you need a note, call the tool first.',
  'Use check_answer to mark any notes the visitor gives. Its verdict is final, even if you disagree.',
  'When the verdict is "right sound, wrong spelling", say the sound is right, then explain why the letter matters.',
  'If a tool returns an error, fix the input once. If it still fails, say what this site cannot do.',
  'Copy note names exactly as returned. The page already shows the notes and a piano under your answer, so do not list',
  'everything again: explain the idea in two to four short sentences, in plain text with no Markdown.',
  'Answer in the visitor\'s language. End by naming one related chord, scale or key to try here. Give only its name:',
  'no notes, letters, intervals or hints about its answer, because no tool has checked those.',
].join(' ');

export type Card =
  | { kind: 'chord'; chord: Chord | FoundChord }
  | { kind: 'scale'; scale: Scale }
  | { kind: 'key'; name: string; chords: KeyChord[] }
  | { kind: 'check'; check: Check };

interface Activity { call: { name: string }; result: string | null }

/** Turns the raw tool results of one answer into cards, so the notes on the page come from code and not from the model. */
export function cardsFrom(tools: Activity[]): Card[] {
  const cards = new Map<string, Card>();
  for (const { call, result } of tools) {
    const card = result ? readCard(call.name, result) : undefined;
    if (card) cards.set(JSON.stringify(card), card);
  }
  return [...cards.values()];
}

function readCard(tool: string, result: string): Card | undefined {
  let data;
  try {
    data = JSON.parse(result);
  } catch {
    return undefined; // A tool error is plain text. The model explains it.
  }
  switch (tool) {
    case 'get_chord': return { kind: 'chord', chord: data };
    case 'identify_chord': return data[0] && { kind: 'chord', chord: data[0] };
    case 'get_scale': return { kind: 'scale', scale: data };
    case 'chords_in_key': return { kind: 'key', name: data.key, chords: data.chords };
    case 'check_answer': return { kind: 'check', check: data };
    default: return undefined;
  }
}
