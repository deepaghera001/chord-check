import { pitchClass } from './theory';

/** Stacks the notes upward from middle C, so each one is higher than the one before. */
export function toKeys(notes: string[]): number[] {
  let last = -1;
  return notes.map((note) => {
    let key = pitchClass(note);
    while (key <= last) key += 12;
    last = key;
    return key;
  });
}

let audio: AudioContext | undefined;

/** Key 0 is middle C. */
export function play(keys: number[], oneByOne = false) {
  audio ??= new AudioContext();
  void audio.resume();
  keys.forEach((key, index) => {
    const start = audio!.currentTime + (oneByOne ? index * 0.28 : index * 0.015);
    const tone = audio!.createOscillator();
    const level = audio!.createGain();
    tone.type = 'triangle';
    tone.frequency.value = 261.626 * 2 ** (key / 12);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(0.16, start + 0.01);
    level.gain.exponentialRampToValueAtTime(0.001, start + (oneByOne ? 0.6 : 1.6));
    tone.connect(level).connect(audio!.destination);
    tone.start(start);
    tone.stop(start + 1.7);
  });
}
