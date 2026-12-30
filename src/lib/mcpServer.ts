import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  CHORD_SUFFIXES, KEY_MODES, SCALE_NAMES, TheoryError,
  checkNotes, chordsInKey, getChord, getScale, identifyChord,
} from './theory';

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
const chordSymbol = z.string().min(1).max(12).describe('Chord symbol such as C, Ebm7 or F#dim. A major chord is the letter alone');
const noteName = z.string().min(1).max(3).describe('Note such as C, F#, Bb, Cb');
const noteList = z.array(noteName).min(1).max(12);

/** A wrong name is the model's to fix, so it gets the reason. Anything else is a bug and is thrown. */
function answer(work: () => unknown) {
  try {
    return { content: [{ type: 'text' as const, text: JSON.stringify(work()) }] };
  } catch (error) {
    if (!(error instanceof TheoryError)) throw error;
    return { isError: true, content: [{ type: 'text' as const, text: error.message }] };
  }
}

export function buildMcpServer() {
  const server = new McpServer({ name: 'chord-check', version: '0.1.0' });

  server.registerTool('get_chord', {
    title: 'Spell a chord',
    description: `The exact notes of one chord. Endings it knows: ${CHORD_SUFFIXES.join(', ')}.`,
    inputSchema: { symbol: chordSymbol },
    annotations: READ_ONLY,
  }, async ({ symbol }) => answer(() => getChord(symbol)));

  server.registerTool('get_scale', {
    title: 'Spell a scale',
    description: 'The exact notes of one scale or mode, from its tonic.',
    inputSchema: { tonic: noteName, scale: z.enum(SCALE_NAMES) },
    annotations: READ_ONLY,
  }, async ({ tonic, scale }) => answer(() => getScale(tonic, scale)));

  server.registerTool('chords_in_key', {
    title: 'Chords in a key',
    description: 'The seven chords that belong to a key, with Roman numerals. Use it for progressions, such as ii V I.',
    inputSchema: { tonic: noteName, mode: z.enum(KEY_MODES), sevenths: z.boolean().optional().describe('Seventh chords, not triads') },
    annotations: READ_ONLY,
  }, async ({ tonic, mode, sevenths }) => answer(() => chordsInKey(tonic, mode, sevenths)));

  server.registerTool('identify_chord', {
    title: 'Name a chord',
    description: 'Names the chord that a set of notes makes. Put the lowest note first. '
      + 'An empty list means these notes are no chord this site knows: say so and do not guess a name.',
    inputSchema: { notes: noteList },
    annotations: READ_ONLY,
  }, async ({ notes }) => answer(() => identifyChord(notes)));

  server.registerTool('check_answer', {
    title: 'Check an answer',
    description: 'Marks the notes a visitor gave for a chord or a scale. Always use it to mark an answer. '
      + 'Give either chord, or tonic with scale. Copy the notes exactly as the visitor wrote them.',
    inputSchema: {
      chord: chordSymbol.optional(), tonic: noteName.optional(), scale: z.enum(SCALE_NAMES).optional(), notes: noteList,
    },
    annotations: READ_ONLY,
  }, async ({ chord, tonic, scale, notes }) => answer(() => {
    if (chord) {
      const found = getChord(chord);
      return checkNotes({ name: found.symbol, notes: found.notes }, notes);
    }
    if (tonic && scale) return checkNotes(getScale(tonic, scale), notes);
    throw new TheoryError('Give a chord, or a tonic together with a scale.');
  }));

  return server;
}
