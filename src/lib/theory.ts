export type KeyName = 'C' | 'G' | 'D' | 'A' | 'E' | 'B' | 'F' | 'Bb';
export type Degree = '1' | '2m' | '3m' | '4' | '5' | '6m' | '7dim';
export type Quality = 'major' | 'minor' | 'diminished';
export type Progression = Degree[];

export interface DegreeInfo {
  token: Degree;
  number: number;
  suffix: string;
  semitone: number;
  quality: Quality;
  color: string;
  spoken: string;
}

export const DEGREES: Degree[] = ['1', '2m', '3m', '4', '5', '6m', '7dim'];

export const DEGREE_INFO: Record<Degree, DegreeInfo> = {
  '1': { token: '1', number: 1, suffix: '', semitone: 0, quality: 'major', color: '#F4BE4F', spoken: 'one' },
  '2m': { token: '2m', number: 2, suffix: 'm', semitone: 2, quality: 'minor', color: '#EFA6C6', spoken: 'two minor' },
  '3m': { token: '3m', number: 3, suffix: 'm', semitone: 4, quality: 'minor', color: '#BFB0F0', spoken: 'three minor' },
  '4': { token: '4', number: 4, suffix: '', semitone: 5, quality: 'major', color: '#74CBB2', spoken: 'four' },
  '5': { token: '5', number: 5, suffix: '', semitone: 7, quality: 'major', color: '#FF8756', spoken: 'five' },
  '6m': { token: '6m', number: 6, suffix: 'm', semitone: 9, quality: 'minor', color: '#8FAEF2', spoken: 'six minor' },
  '7dim': { token: '7dim', number: 7, suffix: 'dim', semitone: 11, quality: 'diminished', color: '#B9C3D4', spoken: 'seven diminished' },
};

export const NUMBER_TO_DEGREE: Record<number, Degree> = {
  1: '1',
  2: '2m',
  3: '3m',
  4: '4',
  5: '5',
  6: '6m',
  7: '7dim',
};

export interface KeyDef {
  name: KeyName;
  rootPc: number;
  chords: Record<Degree, string>;
}

export const KEYS: Record<KeyName, KeyDef> = {
  C: {
    name: 'C',
    rootPc: 0,
    chords: { '1': 'C', '2m': 'Dm', '3m': 'Em', '4': 'F', '5': 'G', '6m': 'Am', '7dim': 'Bdim' },
  },
  G: {
    name: 'G',
    rootPc: 7,
    chords: { '1': 'G', '2m': 'Am', '3m': 'Bm', '4': 'C', '5': 'D', '6m': 'Em', '7dim': 'F#dim' },
  },
  D: {
    name: 'D',
    rootPc: 2,
    chords: { '1': 'D', '2m': 'Em', '3m': 'F#m', '4': 'G', '5': 'A', '6m': 'Bm', '7dim': 'C#dim' },
  },
  A: {
    name: 'A',
    rootPc: 9,
    chords: { '1': 'A', '2m': 'Bm', '3m': 'C#m', '4': 'D', '5': 'E', '6m': 'F#m', '7dim': 'G#dim' },
  },
  E: {
    name: 'E',
    rootPc: 4,
    chords: { '1': 'E', '2m': 'F#m', '3m': 'G#m', '4': 'A', '5': 'B', '6m': 'C#m', '7dim': 'D#dim' },
  },
  B: {
    name: 'B',
    rootPc: 11,
    chords: { '1': 'B', '2m': 'C#m', '3m': 'D#m', '4': 'E', '5': 'F#', '6m': 'G#m', '7dim': 'A#dim' },
  },
  F: {
    name: 'F',
    rootPc: 5,
    chords: { '1': 'F', '2m': 'Gm', '3m': 'Am', '4': 'Bb', '5': 'C', '6m': 'Dm', '7dim': 'Edim' },
  },
  Bb: {
    name: 'Bb',
    rootPc: 10,
    chords: { '1': 'Bb', '2m': 'Cm', '3m': 'Dm', '4': 'Eb', '5': 'F', '6m': 'Gm', '7dim': 'Adim' },
  },
};

export const KEY_NAMES: KeyName[] = ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb'];

export function isDegree(token: string): token is Degree {
  return token in DEGREE_INFO;
}

export function isKeyName(value: string): value is KeyName {
  return value in KEYS;
}

export function getChord(key: KeyName, token: Degree): string {
  return KEYS[key].chords[token];
}

export function getChordForToken(key: KeyName, token: string): string {
  return isDegree(token) ? KEYS[key].chords[token] : token;
}

export function progressionToChords(key: KeyName, progression: readonly string[]): string[] {
  return progression.map((token) => getChordForToken(key, token));
}

export function formatProgression(progression: readonly string[]): string {
  return progression.join(' – ');
}

export function qualityLabel(quality: Quality): string {
  if (quality === 'major') return 'major';
  if (quality === 'minor') return 'minor';
  return 'diminished';
}
