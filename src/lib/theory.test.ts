import { describe, expect, it } from 'vitest';
import {
  DEGREES,
  formatProgression,
  getChord,
  getChordForToken,
  KEY_NAMES,
  KEYS,
  progressionToChords,
  type KeyName,
} from './theory';

const EXPECTED_CHORDS: Record<KeyName, string[]> = {
  C: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'],
  G: ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim'],
  D: ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#dim'],
  A: ['A', 'Bm', 'C#m', 'D', 'E', 'F#m', 'G#dim'],
  E: ['E', 'F#m', 'G#m', 'A', 'B', 'C#m', 'D#dim'],
  B: ['B', 'C#m', 'D#m', 'E', 'F#', 'G#m', 'A#dim'],
  F: ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm', 'Edim'],
  Bb: ['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm', 'Adim'],
};

describe('Nashville number theory', () => {
  it('lists every supported key', () => {
    expect(KEY_NAMES).toEqual(['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb']);
    expect(Object.keys(KEYS).sort()).toEqual([...KEY_NAMES].sort());
  });

  it.each(KEY_NAMES)('spells all seven diatonic chords in %s', (key) => {
    const chords = DEGREES.map((degree) => getChord(key, degree));
    expect(chords).toEqual(EXPECTED_CHORDS[key]);
  });

  it('translates number charts into chord charts', () => {
    expect(progressionToChords('A', ['1', '4', '5', '1'])).toEqual(['A', 'D', 'E', 'A']);
    expect(progressionToChords('E', ['1', '5', '6m', '4'])).toEqual(['E', 'B', 'C#m', 'A']);
    expect(progressionToChords('Bb', ['1', '6m', '4', '5'])).toEqual(['Bb', 'Gm', 'Eb', 'F']);
    expect(progressionToChords('B', ['1', '4', '5', '1'])).toEqual(['B', 'E', 'F#', 'B']);
  });

  it('keeps non-number tokens intact when transposing', () => {
    expect(getChordForToken('G', '?')).toBe('?');
    expect(getChordForToken('G', '6m')).toBe('Em');
  });

  it('formats progressions in a readable, consistent way', () => {
    expect(formatProgression(['1', '5', '6m', '4'])).toBe('1 – 5 – 6m – 4');
    expect(formatProgression(['1'])).toBe('1');
  });

  it('exposes one degree for each scale number', () => {
    expect(DEGREES.map((degree) => degree[0])).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });
});
