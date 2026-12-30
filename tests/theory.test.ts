import { describe, expect, it } from 'vitest';
import {
  checkNotes, chordsInKey, getChord, getScale, identifyChord, identifyKeys, KEY_MODES, pitchClass, QUALITIES, TheoryError,
} from '@/lib/theory';

describe('chords', () => {
  it.each([
    ['C', 'C E G'], ['Ebm7', 'Eb Gb Bb Db'], ['F#dim', 'F# A C'], ['Bbmaj7', 'Bb D F A'], ['Dbaug', 'Db F A'],
    ['G#m', 'G# B D#'], ['Cm7b5', 'C Eb Gb Bb'], ['Gdim7', 'G Bb Db Fb'], ['F#maj7', 'F# A# C# E#'], ['D#', 'D# F## A#'],
    ['Bsus4', 'B E F#'], ['G9', 'G B D F A'], ['CmMaj7', 'C Eb G B'], ['B♭7', 'Bb D F Ab'], ['CM7', 'C E G B'], ['Cm', 'C Eb G'],
  ])('%s is %s', (symbol, notes) => expect(getChord(symbol).notes.join(' ')).toBe(notes));

  it.each(['H7', 'Cfoo', '', 'c'])('refuses "%s"', (symbol) => expect(() => getChord(symbol)).toThrow(TheoryError));
  it('refuses a chord that needs a triple flat', () => expect(() => getChord('Fbdim7')).toThrow(/triple/));
});

describe('scales and keys', () => {
  it.each([
    ['F#', 'major', 'F# G# A# B C# D# E#'], ['Eb', 'natural minor', 'Eb F Gb Ab Bb Cb Db'], ['F', 'lydian', 'F G A B C D E'],
    ['A', 'harmonic minor', 'A B C D E F G#'], ['A', 'minor pentatonic', 'A C D E G'], ['B', 'locrian', 'B C D E F G A'],
  ] as const)('%s %s', (tonic, scale, notes) => expect(getScale(tonic, scale).notes.join(' ')).toBe(notes));

  it('gives ii V I in Bb', () => {
    const { chords } = chordsInKey('Bb', 'major', true);
    expect([1, 4, 0].map((index) => `${chords[index]!.degree} ${chords[index]!.symbol}`)).toEqual(['ii7 Cm7', 'V7 F7', 'Imaj7 Bbmaj7']);
  });
  it('numbers the triads', () => {
    expect(chordsInKey('C', 'major').chords.map((chord) => chord.degree)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
    expect(chordsInKey('A', 'harmonic minor').chords.map((chord) => chord.symbol)).toEqual(['Am', 'Bdim', 'Caug', 'Dm', 'E', 'F', 'G#dim']);
  });
  it('names the one seventh chord outside the table', () => {
    expect(chordsInKey('A', 'harmonic minor', true).chords[2]).toMatchObject({ symbol: 'Cmaj7#5', degree: 'III+maj7', notes: ['C', 'E', 'G#', 'B'] });
  });
  it('only uses notes of the key', () => {
    for (const mode of KEY_MODES) for (const tonic of ['C', 'G', 'F', 'Eb', 'E', 'B']) {
      const { notes } = getScale(tonic, mode);
      for (const chord of chordsInKey(tonic, mode, true).chords) expect(notes).toEqual(expect.arrayContaining(chord.notes));
    }
  });
});

describe('identifying', () => {
  it('names every chord it can build', () => {
    for (const quality of QUALITIES) for (const root of ['C', 'F#', 'Bb', 'E']) {
      const suffix = getSymbol(root, quality);
      const chord = getChord(suffix);
      expect(identifyChord(chord.notes)[0]).toMatchObject({ symbol: chord.symbol, inverted: false });
    }
  });
  it('handles inversions and both readings of C6', () => {
    expect(identifyChord(['E', 'G', 'C'])[0]!.symbol).toBe('C/E');
    expect(identifyChord(['C', 'E', 'G', 'A']).map((chord) => chord.symbol)).toEqual(['C6', 'Am7/C']);
    expect(identifyChord(['D#', 'G', 'C'])[0]!.symbol).toBe('Cm/Eb');
  });
  it('returns nothing for a cluster', () => expect(identifyChord(['C', 'C#', 'D'])).toEqual([]));
  it('picks the simpler name for piano keys', () => {
    expect(identifyKeys([10, 14, 17])!.symbol).toBe('Bb');
    expect(identifyKeys([6, 9, 13])!.symbol).toBe('F#m');
    expect(identifyKeys([])).toBeUndefined();
  });
});

function getSymbol(root: string, quality: string) {
  const suffix: Record<string, string> = {
    major: '', minor: 'm', diminished: 'dim', augmented: 'aug', 'suspended second': 'sus2', 'suspended fourth': 'sus4',
    'dominant seventh': '7', 'major seventh': 'maj7', 'minor seventh': 'm7', 'half-diminished seventh': 'm7b5',
    'diminished seventh': 'dim7', 'minor major seventh': 'mMaj7', 'major sixth': '6', 'minor sixth': 'm6',
    'dominant ninth': '9', 'added ninth': 'add9',
  };
  return root + suffix[quality];
}

describe('marking', () => {
  const target = { name: 'Ebm7', notes: ['Eb', 'Gb', 'Bb', 'Db'] };
  it('accepts any order', () => expect(checkNotes(target, ['Db', 'Eb', 'Bb', 'Gb']).verdict).toBe('correct'));
  it('tells spelling from sound', () => {
    expect(checkNotes(target, ['Eb', 'F#', 'Bb', 'Db'])).toMatchObject({
      verdict: 'right sound, wrong spelling', respell: [{ from: 'F#', to: 'Gb' }], missing: [], extra: [],
    });
  });
  it('lists what is missing and extra', () => {
    expect(checkNotes(target, ['Eb', 'G', 'Bb'])).toMatchObject({ verdict: 'wrong', missing: ['Gb', 'Db'], extra: ['G'] });
  });
  it('refuses a word that is not a note', () => expect(() => checkNotes(target, ['Eb', 'X'])).toThrow(TheoryError));
  it('knows Cb is B', () => expect(pitchClass('Cb')).toBe(11));
});
