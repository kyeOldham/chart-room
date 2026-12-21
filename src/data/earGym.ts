import { createRng, hashSeed, seededShuffle } from '../lib/random';
import {
  formatProgression,
  KEY_NAMES,
  progressionToChords,
  type KeyName,
  type Progression,
} from '../lib/theory';
import type { ListenExercise } from './curriculum';

interface EarPattern {
  answer: Progression;
  distractors: Progression[];
  note: string;
}

const EAR_PATTERNS: EarPattern[] = [
  {
    answer: ['1', '4', '5', '1'],
    distractors: [
      ['1', '5', '4', '1'],
      ['1', '4', '1', '5'],
      ['1', '4', '5', '5'],
    ],
    note: 'The three-chord home run.',
  },
  {
    answer: ['1', '5', '6m', '4'],
    distractors: [
      ['1', '4', '5', '1'],
      ['1', '6m', '4', '5'],
      ['6m', '4', '1', '5'],
    ],
    note: 'The four-chord lift.',
  },
  {
    answer: ['1', '6m', '4', '5'],
    distractors: [
      ['1', '6m', '5', '4'],
      ['6m', '4', '1', '5'],
      ['1', '4', '5', '1'],
    ],
    note: 'The turnaround.',
  },
  {
    answer: ['1', '5', '4', '1'],
    distractors: [
      ['1', '4', '5', '1'],
      ['1', '5', '4', '5'],
      ['1', '4', '1', '5'],
    ],
    note: 'Notice the 5 arrives before the 4.',
  },
  {
    answer: ['1', '4', '1', '5'],
    distractors: [
      ['1', '5', '1', '4'],
      ['1', '4', '5', '4'],
      ['1', '4', '1', '4'],
    ],
    note: 'Home, away to the 4, home again, then out to the 5.',
  },
  {
    answer: ['1', '5', '1', '4'],
    distractors: [
      ['1', '4', '1', '5'],
      ['1', '5', '1', '5'],
      ['1', '4', '5', '1'],
    ],
    note: 'The 5 comes first, then the 4 closes the bar.',
  },
];

const PROMPTS = ['Which progression did you hear?', 'Name the loop you just heard.'];

export const EAR_GYM_LENGTH = 10;

export function createEarGymExercises(seed: number): ListenExercise[] {
  const patternDeck = seededShuffle(EAR_PATTERNS, seed);
  const keyDeck: KeyName[] = seededShuffle(KEY_NAMES, (seed ^ 0x9e3779b9) >>> 0);
  const rng = createRng(seed);

  return Array.from({ length: EAR_GYM_LENGTH }, (_, index) => {
    const pattern = patternDeck[index % patternDeck.length];
    const key = keyDeck[index % keyDeck.length];
    const allOptions = [pattern.answer, ...pattern.distractors];
    const optionSeed = hashSeed(`${seed}:${index}:${Math.floor(rng() * 1_000_000)}`);
    const options = seededShuffle(allOptions, optionSeed);
    const chordNames = progressionToChords(key, pattern.answer).join(' – ');

    return {
      kind: 'listen',
      id: `ear-${seed}-${index + 1}`,
      prompt: PROMPTS[index % PROMPTS.length],
      helper: `Key of ${key}. Four bars, one chord per bar. Replay it as often as you like.`,
      audio: { key, progression: pattern.answer, autoplay: true },
      options,
      answer: pattern.answer,
      explanation: `${formatProgression(pattern.answer)} in ${key} is ${chordNames}. ${pattern.note}`,
      stage: 'Ear check',
    };
  });
}
