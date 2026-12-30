/** Music theory worked out by code. The AI never decides a note: it asks these functions. */

export class TheoryError extends Error {}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11];

interface Note { letter: number; accidental: number }
/** [letter steps above the root, semitones above the root] */
type Interval = readonly [number, number];

const mod = (value: number, size: number) => ((value % size) + size) % size;
const pitchOf = (note: Note) => mod(LETTER_PITCH[note.letter]! + note.accidental, 12);

function parseNote(text: string): Note {
  const clean = text.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
  const match = /^([A-Ga-g])(##|#|bb|b)?$/.exec(clean);
  if (!match) throw new TheoryError(`"${text}" is not a note. Use a letter A to G with #, b, ## or bb.`);
  const mark = match[2] ?? '';
  return {
    letter: LETTERS.indexOf(match[1]!.toUpperCase() as (typeof LETTERS)[number]),
    accidental: mark.startsWith('b') ? -mark.length : mark.length,
  };
}

const writeNote = (note: Note) =>
  LETTERS[note.letter]! + (note.accidental < 0 ? 'b' : '#').repeat(Math.abs(note.accidental));

export const pitchClass = (text: string) => pitchOf(parseNote(text));

function above(root: Note, [steps, semitones]: Interval): Note {
  const letter = mod(root.letter + steps, 7);
  const accidental = mod(pitchOf(root) + semitones - LETTER_PITCH[letter]! + 6, 12) - 6;
  if (Math.abs(accidental) > 2) {
    throw new TheoryError(`${writeNote(root)} needs a triple sharp or flat here. Use the same sound under another name.`);
  }
  return { letter, accidental };
}

const CHORDS = {
  major: { suffix: '', aliases: ['maj', 'M', 'major'], intervals: [[0, 0], [2, 4], [4, 7]] },
  minor: { suffix: 'm', aliases: ['min', '-', 'minor'], intervals: [[0, 0], [2, 3], [4, 7]] },
  diminished: { suffix: 'dim', aliases: ['°', 'o', 'diminished'], intervals: [[0, 0], [2, 3], [4, 6]] },
  augmented: { suffix: 'aug', aliases: ['+', 'augmented'], intervals: [[0, 0], [2, 4], [4, 8]] },
  'suspended second': { suffix: 'sus2', aliases: [], intervals: [[0, 0], [1, 2], [4, 7]] },
  'suspended fourth': { suffix: 'sus4', aliases: ['sus'], intervals: [[0, 0], [3, 5], [4, 7]] },
  'dominant seventh': { suffix: '7', aliases: ['dom7'], intervals: [[0, 0], [2, 4], [4, 7], [6, 10]] },
  'major seventh': { suffix: 'maj7', aliases: ['M7', 'Δ', 'Δ7'], intervals: [[0, 0], [2, 4], [4, 7], [6, 11]] },
  'minor seventh': { suffix: 'm7', aliases: ['min7', '-7'], intervals: [[0, 0], [2, 3], [4, 7], [6, 10]] },
  'half-diminished seventh': { suffix: 'm7b5', aliases: ['ø', 'ø7', 'min7b5'], intervals: [[0, 0], [2, 3], [4, 6], [6, 10]] },
  'diminished seventh': { suffix: 'dim7', aliases: ['°7', 'o7'], intervals: [[0, 0], [2, 3], [4, 6], [6, 9]] },
  'minor major seventh': { suffix: 'mMaj7', aliases: ['mM7', 'minMaj7'], intervals: [[0, 0], [2, 3], [4, 7], [6, 11]] },
  'major sixth': { suffix: '6', aliases: ['maj6'], intervals: [[0, 0], [2, 4], [4, 7], [5, 9]] },
  'minor sixth': { suffix: 'm6', aliases: ['min6'], intervals: [[0, 0], [2, 3], [4, 7], [5, 9]] },
  'dominant ninth': { suffix: '9', aliases: ['dom9'], intervals: [[0, 0], [2, 4], [4, 7], [6, 10], [1, 2]] },
  'added ninth': { suffix: 'add9', aliases: [], intervals: [[0, 0], [2, 4], [4, 7], [1, 2]] },
} as const satisfies Record<string, { suffix: string; aliases: readonly string[]; intervals: readonly Interval[] }>;

export type Quality = keyof typeof CHORDS;
export const QUALITIES = Object.keys(CHORDS) as Quality[];
export const CHORD_SUFFIXES = QUALITIES.map((quality) => CHORDS[quality].suffix || '(none)');

const diatonic = (...semitones: number[]): Interval[] => semitones.map((value, step) => [step, value] as const);
const SCALES = {
  major: diatonic(0, 2, 4, 5, 7, 9, 11),
  'natural minor': diatonic(0, 2, 3, 5, 7, 8, 10),
  'harmonic minor': diatonic(0, 2, 3, 5, 7, 8, 11),
  'melodic minor': diatonic(0, 2, 3, 5, 7, 9, 11),
  dorian: diatonic(0, 2, 3, 5, 7, 9, 10),
  phrygian: diatonic(0, 1, 3, 5, 7, 8, 10),
  lydian: diatonic(0, 2, 4, 6, 7, 9, 11),
  mixolydian: diatonic(0, 2, 4, 5, 7, 9, 10),
  locrian: diatonic(0, 1, 3, 5, 6, 8, 10),
  'major pentatonic': [[0, 0], [1, 2], [2, 4], [4, 7], [5, 9]],
  'minor pentatonic': [[0, 0], [2, 3], [3, 5], [4, 7], [6, 10]],
} satisfies Record<string, readonly Interval[]>;

export type ScaleName = keyof typeof SCALES;
export const SCALE_NAMES = Object.keys(SCALES) as [ScaleName, ...ScaleName[]];
export const KEY_MODES = ['major', 'natural minor', 'harmonic minor'] as const;
export type KeyMode = (typeof KEY_MODES)[number];

export interface Chord { symbol: string; root: string; quality: Quality; notes: string[] }
export interface Scale { name: string; tonic: string; scale: ScaleName; notes: string[] }

function buildChord(root: Note, quality: Quality): Chord {
  const { suffix, intervals } = CHORDS[quality];
  const name = writeNote(root);
  return { symbol: name + suffix, root: name, quality, notes: intervals.map((step) => writeNote(above(root, step))) };
}

export function getChord(symbol: string): Chord {
  const clean = symbol.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
  const match = /^([A-G](?:##|#|bb|b)?)\s*(.*)$/.exec(clean);
  const quality = match && QUALITIES.find((key) => {
    const { suffix, aliases } = CHORDS[key];
    return suffix === match[2] || (aliases as readonly string[]).includes(match[2]!);
  });
  if (!match || !quality) {
    throw new TheoryError(`I do not know the chord "${symbol}". Endings I know: ${CHORD_SUFFIXES.join(', ')}.`);
  }
  return buildChord(parseNote(match[1]!), quality);
}

export function getScale(tonic: string, scale: ScaleName): Scale {
  const root = parseNote(tonic);
  const name = writeNote(root);
  return { name: `${name} ${scale}`, tonic: name, scale, notes: SCALES[scale].map((step) => writeNote(above(root, step))) };
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MINOR_LIKE = new Set<Quality>(['minor', 'diminished', 'minor seventh', 'half-diminished seventh', 'diminished seventh', 'minor major seventh']);
const ROMAN_MARK: Partial<Record<Quality, string>> = {
  diminished: '°', augmented: '+', 'dominant seventh': '7', 'major seventh': 'maj7', 'minor seventh': '7',
  'half-diminished seventh': 'ø7', 'diminished seventh': '°7', 'minor major seventh': 'maj7',
};

export type KeyChord = Chord & { degree: string };

/** The chords made by stacking every other note of the key. */
export function chordsInKey(tonic: string, mode: KeyMode, sevenths = false): { key: string; chords: KeyChord[] } {
  const { name, notes } = getScale(tonic, mode);
  const chords = notes.map((root, index) => {
    const stack = [0, 2, 4, ...(sevenths ? [6] : [])].map((step) => notes[(index + step) % 7]!);
    const found = matchRoot(root, stack.map(pitchClass));
    // Only the harmonic minor third degree with a seventh has no name in the table above.
    const chord = found ? { ...buildChord(parseNote(root), found), notes: stack }
      : { symbol: `${root}maj7#5`, root, quality: 'augmented' as Quality, notes: stack };
    const numeral = MINOR_LIKE.has(chord.quality) ? ROMAN[index]!.toLowerCase() : ROMAN[index]!;
    return { degree: numeral + (found ? ROMAN_MARK[found] ?? '' : '+maj7'), ...chord };
  });
  return { key: name, chords };
}

function matchRoot(root: string, pitches: number[]): Quality | undefined {
  const base = pitchClass(root);
  const wanted = [...new Set(pitches.map((pitch) => mod(pitch - base, 12)))].sort((a, b) => a - b).join();
  return QUALITIES.find((quality) =>
    CHORDS[quality].intervals.map(([, semitones]) => semitones as number).sort((a, b) => a - b).join() === wanted);
}

/** Undefined for a reading that nobody can write down, such as an augmented chord on C##. */
function tryChord(root: string, quality: Quality): Chord | undefined {
  try {
    return buildChord(parseNote(root), quality);
  } catch (error) {
    if (error instanceof TheoryError) return undefined;
    throw error;
  }
}

export type FoundChord = Chord & { bass: string; inverted: boolean };

/** Names a set of notes. The first note is the bass; readings with the root in the bass come first. */
export function identifyChord(notes: string[]): FoundChord[] {
  const written = notes.map((note) => writeNote(parseNote(note)));
  const pitches = written.map(pitchClass);
  const bass = written[0]!;
  const seen = new Set<number>();
  const found: FoundChord[] = [];
  for (const root of written) {
    if (seen.has(pitchClass(root))) continue;
    seen.add(pitchClass(root));
    const quality = matchRoot(root, pitches);
    if (!quality) continue;
    const chord = tryChord(root, quality);
    if (!chord) continue;
    const inverted = pitchClass(root) !== pitchClass(bass);
    // The bass takes its name from the chord, so D# under a C minor chord is written Eb.
    const spelled = chord.notes.find((note) => pitchClass(note) === pitchClass(bass)) ?? bass;
    found.push({ ...chord, symbol: inverted ? `${chord.symbol}/${spelled}` : chord.symbol, bass: spelled, inverted });
  }
  return found.sort((a, b) => Number(a.inverted) - Number(b.inverted));
}

export interface Check {
  target: string; verdict: 'correct' | 'right sound, wrong spelling' | 'wrong';
  expected: string[]; given: string[]; missing: string[]; extra: string[]; respell: { from: string; to: string }[];
}

/** Marks an answer. Note order does not matter; spelling does, because C# and Db are different answers on paper. */
export function checkNotes(target: { name: string; notes: string[] }, answer: string[]): Check {
  const given = [...new Set(answer.map((note) => writeNote(parseNote(note))))];
  const expected = target.notes;
  const respell: Check['respell'] = [];
  const extra: string[] = [];
  for (const note of given.filter((item) => !expected.includes(item))) {
    const twin = expected.find((item) => pitchClass(item) === pitchClass(note));
    if (twin) respell.push({ from: note, to: twin });
    else extra.push(note);
  }
  const missing = expected.filter((note) => !given.some((item) => pitchClass(item) === pitchClass(note)));
  const verdict = missing.length || extra.length ? 'wrong' : respell.length ? 'right sound, wrong spelling' : 'correct';
  return { target: target.name, verdict, expected, given, missing, extra, respell };
}

const SHARP_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Names the keys pressed on a piano, lowest first. A key has no spelling, so the simpler one of the two is used. */
export function identifyKeys(keys: number[]): FoundChord | undefined {
  if (!keys.length) return undefined;
  const marks = (chord: FoundChord) => chord.notes.join('').replace(/[A-G]/g, '').length;
  const sorted = [...keys].sort((a, b) => a - b);
  return [SHARP_KEYS, FLAT_KEYS]
    .flatMap((names) => identifyChord(sorted.map((key) => names[mod(key, 12)]!)))
    .sort((a, b) => Number(a.inverted) - Number(b.inverted) || marks(a) - marks(b))[0];
}
