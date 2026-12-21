import { hashSeed, seededShuffle } from '../lib/random';
import { progressionToChords, type KeyName, type Progression } from '../lib/theory';

export interface AudioSpec {
  key: KeyName;
  progression: Progression;
  autoplay?: boolean;
}

export type ChartKind = 'numbers' | 'chords';

export interface ChartSpec {
  label: string;
  tokens: string[];
  kind: ChartKind;
}

interface ExerciseBase {
  id: string;
  prompt: string;
  helper?: string;
  explanation: string;
  stage?: string;
  audio?: AudioSpec;
  chart?: ChartSpec;
}

export interface ChoiceExercise extends ExerciseBase {
  kind: 'choice';
  options: string[];
  answer: string;
}

export interface ListenExercise extends ExerciseBase {
  kind: 'listen';
  options: Progression[];
  answer: Progression;
  audio: AudioSpec;
}

export interface BuildExercise extends ExerciseBase {
  kind: 'build';
  target: string[];
  tokens: string[];
  mode: 'numbers' | 'chords';
}

export type Exercise = ChoiceExercise | ListenExercise | BuildExercise;

export interface LessonPreview {
  key: KeyName;
  progression: Progression;
}

export interface Lesson {
  id: string;
  title: string;
  blurb: string;
  preview: LessonPreview;
  exercises: Exercise[];
}

export interface Unit {
  id: string;
  number: number;
  title: string;
  description: string;
  accent: string;
  lessons: Lesson[];
}

export interface LessonRef {
  lesson: Lesson;
  unit: Unit;
  order: number;
  lessonNumber: number;
}

function makeChoice(
  id: string,
  prompt: string,
  options: string[],
  answer: string,
  explanation: string,
  extras: Pick<ExerciseBase, 'helper' | 'audio' | 'chart' | 'stage'> = {},
): ChoiceExercise {
  if (!options.includes(answer)) {
    throw new Error(`Choice exercise ${id} is missing its answer in the option list.`);
  }
  if (new Set(options).size !== options.length) {
    throw new Error(`Choice exercise ${id} has duplicate options.`);
  }
  return { kind: 'choice', id, prompt, options, answer, explanation, ...extras };
}

function uniqueProgressions(progressions: Progression[]): Progression[] {
  const seen = new Set<string>();
  const result: Progression[] = [];
  for (const progression of progressions) {
    const key = progression.join('|');
    if (!seen.has(key)) {
      seen.add(key);
      result.push(progression);
    }
  }
  return result;
}

function makeListen(
  id: string,
  key: KeyName,
  answer: Progression,
  distractors: Progression[],
  explanation: string,
  options: { helper?: string; prompt?: string; stage?: string } = {},
): ListenExercise {
  const allOptions = uniqueProgressions([answer, ...distractors]);
  if (allOptions.length < 3) {
    throw new Error(`Listen exercise ${id} needs at least three distinct options.`);
  }
  return {
    kind: 'listen',
    id,
    prompt: options.prompt ?? 'Which progression did you hear?',
    helper: options.helper ?? `Key of ${key}. Four bars, one chord per bar. Press play as often as you like.`,
    stage: options.stage ?? 'Ear check',
    audio: { key, progression: answer, autoplay: true },
    options: allOptions,
    answer,
    explanation,
  };
}

function seededBank(id: string, items: string[], avoidOrder?: string[]): string[] {
  const baseSeed = hashSeed(id);
  let shuffled = [...items];
  for (let attempt = 0; attempt < 24; attempt += 1) {
    shuffled = seededShuffle(items, (baseSeed + attempt * 7919) >>> 0);
    const matchesAvoid =
      avoidOrder !== undefined &&
      avoidOrder.length === shuffled.length &&
      avoidOrder.every((token, index) => token === shuffled[index]);
    if (!matchesAvoid) return shuffled;
  }
  return [...items].reverse();
}

function makeBuild(args: {
  id: string;
  mode: 'numbers' | 'chords';
  prompt: string;
  target: string[];
  distractors?: string[];
  explanation: string;
  helper?: string;
  audio?: AudioSpec;
  stage?: string;
}): BuildExercise {
  const { id, mode, prompt, target, distractors = [], explanation, helper, audio, stage } = args;
  return {
    kind: 'build',
    id,
    prompt,
    helper,
    explanation,
    stage,
    audio,
    mode,
    target,
    tokens: seededBank(id, [...target, ...distractors], target),
  };
}

function chordTarget(key: KeyName, progression: Progression): string[] {
  return progressionToChords(key, progression);
}

export const UNITS: Unit[] = [
  {
    id: 'unit-1',
    number: 1,
    title: 'Read the Chart',
    description: 'Numbers are distances from the 1. Learn to spot any key at a glance and the whole chart opens up.',
    accent: '#F4BE4F',
    lessons: [
      {
        id: 'u1l1',
        title: 'Meet the 1',
        blurb: 'The 1 is home base. Find it in any key and every other number has somewhere to stand.',
        preview: { key: 'C', progression: ['1', '4', '5', '1'] },
        exercises: [
          makeChoice(
            'u1l1e1',
            'In the key of C, which chord is the 1?',
            ['C', 'F', 'G', 'Am'],
            'C',
            "The 1 is built on the key's home note. In C, that's C major: C–E–G.",
          ),
          makeChoice(
            'u1l1e2',
            'In the key of G, which chord is the 1?',
            ['G', 'C', 'D', 'Em'],
            'G',
            'G is home in the key of G. Count up from G and you get G–A–B–C–D–E–F#.',
          ),
          makeChoice(
            'u1l1e3',
            "The band calls “1” in D. Which chord do you play?",
            ['D', 'G', 'A', 'Bm'],
            'D',
            'In D, the 1 chord is D major. No capo math needed.',
          ),
          makeBuild({
            id: 'u1l1e4',
            mode: 'chords',
            prompt: 'Build the 1 chord in A from its three notes.',
            helper: 'Tap the root, third, and fifth in order. A major chord stacks every other note of its scale.',
            target: ['A', 'C#', 'E'],
            distractors: ['F#'],
            explanation: 'A major is A–C#–E: the 1, 3, and 5 of the A major scale.',
            stage: 'Build the chord',
          }),
          makeChoice(
            'u1l1e5',
            'Hear the 1 chord in Bb. Which chord did you hear?',
            ['Bb', 'Eb', 'F', 'Gm'],
            'Bb',
            'The 1 chord in Bb is Bb major: Bb–D–F. It rings like home.',
            {
              helper: 'Press play, then pick the chord.',
              audio: { key: 'Bb', progression: ['1'], autoplay: true },
            },
          ),
        ],
      },
      {
        id: 'u1l2',
        title: 'The 4 and the 5',
        blurb: 'Two major chords flank home. Learn where 4 and 5 sit and you can already play a thousand songs.',
        preview: { key: 'G', progression: ['1', '4', '5', '1'] },
        exercises: [
          makeChoice(
            'u1l2e1',
            'In the key of C, which chord is the 4?',
            ['F', 'G', 'Am', 'Dm'],
            'F',
            'Count C–D–E–F. F is the fourth note, so the 4 chord is F major: F–A–C.',
          ),
          makeChoice(
            'u1l2e2',
            'In the key of G, which chord is the 5?',
            ['D', 'C', 'Em', 'Am'],
            'D',
            'Count G–A–B–C–D. D is the fifth note, so the 5 chord is D major: D–F#–A.',
          ),
          makeChoice(
            'u1l2e3',
            'In the key of D, which chord is the 4?',
            ['G', 'A', 'Bm', 'Em'],
            'G',
            'Count D–E–F#–G. G is the fourth note, so the 4 chord is G major: G–B–D.',
          ),
          makeBuild({
            id: 'u1l2e4',
            mode: 'chords',
            prompt: 'Translate 1–4–5–1 into chords in the key of A.',
            helper: 'Tap the chords in order. Four slots, four chords.',
            target: chordTarget('A', ['1', '4', '5', '1']),
            distractors: ['Bm'],
            explanation: 'In A: 1=A, 4=D, 5=E. So 1–4–5–1 is A–D–E–A.',
            stage: 'Build the chart',
          }),
          makeChoice(
            'u1l2e5',
            'This chart is in G. Which chord fills the blank?',
            ['G', 'Em', 'Am', 'C'],
            'G',
            'Bars 1–4–5–1 in G are G–C–D–G, so the last bar is G.',
            {
              helper: 'The chart follows 1–4–5–1. Press play to hear it.',
              chart: { label: 'Key of G', tokens: ['G', 'C', 'D', '?'], kind: 'chords' },
              audio: { key: 'G', progression: ['1', '4', '5', '1'], autoplay: true },
            },
          ),
        ],
      },
      {
        id: 'u1l3',
        title: 'Minor by the Numbers',
        blurb: 'Not every chord is major. The 2, 3, and 6 carry the minor color in a major key.',
        preview: { key: 'D', progression: ['6m', '4', '1', '5'] },
        exercises: [
          makeChoice(
            'u1l3e1',
            'In a major key, the 6 chord is usually…',
            ['Minor', 'Major', 'Diminished', 'Suspended'],
            'Minor',
            'The diatonic 6 chord is minor: Am in C, Em in G, Bm in D.',
          ),
          makeChoice(
            'u1l3e2',
            'In G, which chord is the 6m?',
            ['Em', 'Bm', 'Am', 'D'],
            'Em',
            'The sixth note of G is E, and its diatonic chord is E minor: Em (E–G–B).',
          ),
          makeChoice(
            'u1l3e3',
            'In D, which chord is the 3m?',
            ['F#m', 'G', 'Bm', 'Em'],
            'F#m',
            'The third note of D is F#, and its diatonic chord is F#m (F#–A–C#).',
          ),
          makeBuild({
            id: 'u1l3e4',
            mode: 'numbers',
            prompt: 'A chart in C reads Am–F–C–G. Build the number chart.',
            helper: 'Replace each chord with its number in C. Tap a filled slot to take it back.',
            target: ['6m', '4', '1', '5'],
            distractors: ['2m'],
            explanation: 'In C: Am=6m, F=4, C=1, G=5. The chart is 6m–4–1–5.',
          }),
          makeChoice(
            'u1l3e5',
            'A chart in D reads 1–6m–4–5. Which chord fills the blank?',
            ['A', 'D', 'Em', 'F#m'],
            'A',
            'The 5 chord in D is A. The full chart is D–Bm–G–A.',
            {
              helper: "You're looking for the 5 chord in D.",
              chart: { label: 'Key of D', tokens: ['D', 'Bm', 'G', '?'], kind: 'chords' },
            },
          ),
        ],
      },
    ],
  },
  {
    id: 'unit-2',
    number: 2,
    title: 'Lock In the Changes',
    description: 'The progressions that turn up on every gig. Learn them by number and they follow you into any key.',
    accent: '#FF8756',
    lessons: [
      {
        id: 'u2l1',
        title: 'The 1–4–5–1',
        blurb: "The oldest three-chord trick in the book. Hear it, build it, and it's yours in every key.",
        preview: { key: 'D', progression: ['1', '4', '5', '1'] },
        exercises: [
          makeListen(
            'u2l1e1',
            'C',
            ['1', '4', '5', '1'],
            [
              ['1', '5', '4', '1'],
              ['1', '4', '1', '5'],
              ['1', '4', '5', '5'],
            ],
            "That's 1–4–5–1: the classic three-chord loop. In C that's C–F–G–C.",
          ),
          makeBuild({
            id: 'u2l1e2',
            mode: 'numbers',
            prompt: 'Build the number chart for what you hear in D.',
            helper: 'Play it as many times as you need. Then tap four numbers in order.',
            target: ['1', '4', '5', '1'],
            distractors: ['6m'],
            audio: { key: 'D', progression: ['1', '4', '5', '1'], autoplay: true },
            explanation: 'The loop is D–G–A–D. In D, that maps to 1–4–5–1.',
            stage: 'Ear check',
          }),
          makeChoice(
            'u2l1e3',
            'In A, which chord is the 5 in a 1–4–5–1?',
            ['E', 'D', 'A', 'F#m'],
            'E',
            'A–D–E–A: the 4 is D and the 5 is E. So the chart is A–D–E–A.',
          ),
          makeBuild({
            id: 'u2l1e4',
            mode: 'chords',
            prompt: 'Build 1–4–5–1 in G.',
            helper: 'Tap the four chords in order.',
            target: chordTarget('G', ['1', '4', '5', '1']),
            distractors: ['Em'],
            explanation: 'In G: 1=G, 4=C, 5=D. The chart is G–C–D–G.',
            stage: 'Build the chart',
          }),
          makeListen(
            'u2l1e5',
            'G',
            ['1', '5', '4', '1'],
            [
              ['1', '4', '5', '1'],
              ['1', '5', '1', '4'],
              ['1', '4', '1', '5'],
            ],
            'You heard 1–5–4–1. In G that is G–D–C–G — the 4 and 5 swapped places.',
          ),
        ],
      },
      {
        id: 'u2l2',
        title: 'The 1–5–6m–4',
        blurb: 'The four-chord lift behind countless pop, rock, and country hits. Get the order into your ear.',
        preview: { key: 'C', progression: ['1', '5', '6m', '4'] },
        exercises: [
          makeChoice(
            'u2l2e1',
            'In C, which chord fills the blank?',
            ['F', 'G', 'Dm', 'Em'],
            'F',
            'C–G–Am–F is 1–5–6m–4 in C. The blank is the 4 chord, F.',
            {
              helper: 'The chart follows 1–5–6m–4. Press play to hear it.',
              chart: { label: 'Key of C', tokens: ['C', 'G', 'Am', '?'], kind: 'chords' },
              audio: { key: 'C', progression: ['1', '5', '6m', '4'], autoplay: true },
            },
          ),
          makeChoice(
            'u2l2e2',
            'Which number completes this chart?',
            ['4', '5', '1', '2m'],
            '4',
            "It's the 1–5–6m–4 loop. In G that's G–D–Em–C.",
            {
              chart: { label: 'Key of G', tokens: ['1', '5', '6m', '?'], kind: 'numbers' },
            },
          ),
          makeBuild({
            id: 'u2l2e3',
            mode: 'chords',
            prompt: 'Build 1–5–6m–4 in D.',
            helper: 'Tap the chords in order. One of the tiles is a decoy.',
            target: chordTarget('D', ['1', '5', '6m', '4']),
            distractors: ['Em'],
            explanation: 'In D: 1=D, 5=A, 6m=Bm, 4=G. The loop is D–A–Bm–G.',
            stage: 'Build the chart',
          }),
          makeListen(
            'u2l2e4',
            'A',
            ['1', '5', '6m', '4'],
            [
              ['1', '4', '6m', '5'],
              ['1', '6m', '5', '4'],
              ['6m', '4', '1', '5'],
            ],
            "That's 1–5–6m–4. In A it's A–E–F#m–D.",
          ),
          makeChoice(
            'u2l2e5',
            'In E, which chord is the 6m in 1–5–6m–4?',
            ['C#m', 'G#m', 'F#m', 'A'],
            'C#m',
            'The sixth note of E is C#, so the 6m chord is C#m. The full loop is E–B–C#m–A.',
          ),
        ],
      },
      {
        id: 'u2l3',
        title: 'The 1–6m–4–5',
        blurb: 'A smooth turnaround that keeps the loop rolling. Drop it at the end of a verse and the band will smile.',
        preview: { key: 'Bb', progression: ['1', '6m', '4', '5'] },
        exercises: [
          makeListen(
            'u2l3e1',
            'C',
            ['1', '6m', '4', '5'],
            [
              ['1', '6m', '5', '4'],
              ['6m', '4', '1', '5'],
              ['1', '4', '6m', '5'],
            ],
            "That's 1–6m–4–5. In C it's C–Am–F–G.",
          ),
          makeBuild({
            id: 'u2l3e2',
            mode: 'numbers',
            prompt: 'A chart in G reads G–Em–C–D. Build the number chart.',
            helper: 'Replace each chord with its number in G. Tap a filled slot to take it back.',
            target: ['1', '6m', '4', '5'],
            distractors: ['2m'],
            explanation: 'In G: G=1, Em=6m, C=4, D=5. The chart is 1–6m–4–5.',
          }),
          makeChoice(
            'u2l3e3',
            'In Bb, which chord is the 5 in this turnaround?',
            ['F', 'Eb', 'Gm', 'Cm'],
            'F',
            'The fifth note of Bb is F, so the 5 chord is F major. The loop is Bb–Gm–Eb–F.',
          ),
          makeBuild({
            id: 'u2l3e4',
            mode: 'chords',
            prompt: 'Build a 1–6m–4–5 turnaround in A.',
            helper: 'Tap the four chords in order.',
            target: chordTarget('A', ['1', '6m', '4', '5']),
            distractors: ['Bm'],
            explanation: 'In A: 1=A, 6m=F#m, 4=D, 5=E. The turnaround is A–F#m–D–E.',
            stage: 'Build the chart',
          }),
          makeListen(
            'u2l3e5',
            'D',
            ['1', '6m', '4', '5'],
            [
              ['1', '4', '6m', '5'],
              ['1', '5', '6m', '4'],
              ['6m', '1', '4', '5'],
            ],
            "1–6m–4–5 in D is D–Bm–G–A. That's a turnaround that wants to loop back to the 1.",
          ),
        ],
      },
    ],
  },
  {
    id: 'unit-3',
    number: 3,
    title: 'Ear to the Numbers',
    description: 'Stop counting and start hearing where the band is going. Chord color and movement become your guide.',
    accent: '#8FAEF2',
    lessons: [
      {
        id: 'u3l1',
        title: 'Major, Minor, Home',
        blurb: 'Three chords are major, three are minor, and one is diminished. Train your ear to tell what moved.',
        preview: { key: 'G', progression: ['1', '4', '1', '5'] },
        exercises: [
          makeChoice(
            'u3l1e1',
            'In a major key, which three numbers are major chords?',
            ['1, 4, and 5', '1, 2, and 6', '1, 3, and 5', '4, 5, and 6'],
            '1, 4, and 5',
            '1, 4, and 5 are major. 2m, 3m, and 6m are minor, and 7dim is diminished.',
          ),
          makeListen(
            'u3l1e2',
            'C',
            ['1', '4', '1', '4'],
            [
              ['1', '5', '1', '5'],
              ['1', '4', '5', '4'],
              ['6m', '4', '1', '4'],
            ],
            'You heard the 1 and 4 chords trading bars: C–F–C–F.',
          ),
          makeListen(
            'u3l1e3',
            'G',
            ['1', '5', '1', '5'],
            [
              ['1', '4', '1', '4'],
              ['1', '5', '4', '5'],
              ['1', '6m', '1', '5'],
            ],
            "That's the 1 and 5 trading bars: G–D–G–D.",
          ),
          makeBuild({
            id: 'u3l1e4',
            mode: 'numbers',
            prompt: 'Build the number chart for what you hear in D.',
            helper: 'Listen for which chord moves to the 5 at the end. Tap four numbers in order.',
            target: ['1', '4', '1', '5'],
            distractors: ['6m'],
            audio: { key: 'D', progression: ['1', '4', '1', '5'], autoplay: true },
            explanation: 'The loop is D–G–D–A. In D, that is 1–4–1–5.',
            stage: 'Ear check',
          }),
          makeChoice(
            'u3l1e5',
            'Hear the 1 chord, then a mystery chord in G. Which number is the mystery chord?',
            ['5', '4', '6m', '2m'],
            '5',
            'The second chord is D, the 5 chord in G. You heard 1–5.',
            {
              helper: 'Two chords: first the 1, then the mystery chord.',
              audio: { key: 'G', progression: ['1', '5'], autoplay: true },
            },
          ),
        ],
      },
      {
        id: 'u3l2',
        title: 'Major or Minor?',
        blurb: 'Chord color is half the battle. Listen for the bright major third or the darker minor third.',
        preview: { key: 'F', progression: ['1', '4', '5', '1'] },
        exercises: [
          makeChoice(
            'u3l2e1',
            'Which chord is minor in a major key?',
            ['6m', '5', '4', '1'],
            '6m',
            'The 6m is minor: Am in C, Em in G, Dm in F. So are 2m and 3m.',
          ),
          makeChoice(
            'u3l2e2',
            'Hear this chord in C. Is it major or minor?',
            ['Major', 'Minor'],
            'Minor',
            "That's the 3m chord, Em. Its third is G, a minor third above E — that's the darker color you heard.",
            {
              helper: 'Listen for the distance between the root and the third.',
              audio: { key: 'C', progression: ['3m'], autoplay: true },
            },
          ),
          makeChoice(
            'u3l2e3',
            'Hear this chord in D. Is it major or minor?',
            ['Major', 'Minor'],
            'Major',
            "That's the 5 chord in D: A major, with a bright C# as its third.",
            {
              helper: 'Listen for the distance between the root and the third.',
              audio: { key: 'D', progression: ['5'], autoplay: true },
            },
          ),
          makeChoice(
            'u3l2e4',
            'Hear this chord in F. Is it major or minor?',
            ['Major', 'Minor'],
            'Minor',
            "That's the 2m chord in F: G minor, with Bb as its third.",
            {
              helper: 'Listen for the distance between the root and the third.',
              audio: { key: 'F', progression: ['2m'], autoplay: true },
            },
          ),
          makeChoice(
            'u3l2e5',
            'Which pair lists two minor chords in a major key?',
            ['2m and 6m', '2m and 5', '4 and 6m', '3m and 4'],
            '2m and 6m',
            '2m, 3m, and 6m are all minor. Only one option lists two of them.',
          ),
        ],
      },
      {
        id: 'u3l3',
        title: 'Name That Progression',
        blurb: 'No warm-up. Four chords, four options, one listen. This is the Ear Gym in miniature.',
        preview: { key: 'G', progression: ['1', '5', '6m', '4'] },
        exercises: [
          makeListen(
            'u3l3e1',
            'G',
            ['1', '5', '6m', '4'],
            [
              ['1', '6m', '4', '5'],
              ['1', '4', '5', '1'],
              ['1', '5', '4', '6m'],
            ],
            "That's 1–5–6m–4 in G: G–D–Em–C.",
          ),
          makeListen(
            'u3l3e2',
            'A',
            ['1', '6m', '4', '5'],
            [
              ['1', '5', '6m', '4'],
              ['1', '4', '5', '1'],
              ['6m', '4', '1', '5'],
            ],
            "1–6m–4–5 in A is A–F#m–D–E. The minor chord comes right after the 1.",
          ),
          makeListen(
            'u3l3e3',
            'E',
            ['1', '4', '5', '1'],
            [
              ['1', '5', '4', '1'],
              ['1', '4', '1', '5'],
              ['1', '6m', '4', '5'],
            ],
            '1–4–5–1 in E is E–A–B–E. All three major chords, then home.',
          ),
          makeBuild({
            id: 'u3l3e4',
            mode: 'numbers',
            prompt: 'Build the number chart for what you hear in F.',
            helper: 'Four bars. The second chord is the minor one.',
            target: ['1', '6m', '4', '5'],
            distractors: ['2m'],
            audio: { key: 'F', progression: ['1', '6m', '4', '5'], autoplay: true },
            explanation: 'The loop is F–Dm–Bb–C. In F, that is 1–6m–4–5.',
            stage: 'Ear check',
          }),
          makeListen(
            'u3l3e5',
            'C',
            ['1', '5', '6m', '4'],
            [
              ['1', '6m', '4', '5'],
              ['1', '4', '1', '5'],
              ['1', '5', '4', '6m'],
            ],
            '1–5–6m–4 in C is C–G–Am–F. You just named one of the most-used loops in popular music.',
          ),
        ],
      },
    ],
  },
  {
    id: 'unit-4',
    number: 4,
    title: 'Call the Key',
    description: 'The singer calls a key, the room looks at you, and the chart still says 1–4–5. Time to transpose on the spot.',
    accent: '#74CBB2',
    lessons: [
      {
        id: 'u4l1',
        title: 'Transpose on the Spot',
        blurb: 'Same numbers, new key. Move a chart up or down without rewriting a single bar.',
        preview: { key: 'E', progression: ['1', '5', '6m', '4'] },
        exercises: [
          makeChoice(
            'u4l1e1',
            'A chart is written 1–4–5 in G. The singer calls C. Which chords do you play?',
            ['C–F–G', 'C–G–A', 'C–F–Am', 'F–Bb–C'],
            'C–F–G',
            "In C, 1=C, 4=F, 5=G. The numbers didn't change; only the key did.",
          ),
          makeChoice(
            'u4l1e2',
            'The chart is 1–5–6m–4 in D. Move it to E. Which chords do you play?',
            ['E–B–C#m–A', 'E–A–B–C#m', 'E–B–G#m–A', 'E–B–C#m–F#m'],
            'E–B–C#m–A',
            'In E: 1=E, 5=B, 6m=C#m, 4=A. The loop is E–B–C#m–A.',
          ),
          makeChoice(
            'u4l1e3',
            'A chart is 1–6m–4–5 in A. Move it to G. Which chords do you play?',
            ['G–Em–C–D', 'G–D–Em–C', 'G–Em–D–C', 'G–Bm–C–D'],
            'G–Em–C–D',
            'In G: 1=G, 6m=Em, 4=C, 5=D. The turnaround becomes G–Em–C–D.',
          ),
          makeBuild({
            id: 'u4l1e4',
            mode: 'chords',
            prompt: 'The singer calls Bb on a 1–4–5–1 chart. Build it.',
            helper: 'Tap the chords in order.',
            target: chordTarget('Bb', ['1', '4', '5', '1']),
            distractors: ['Cm'],
            explanation: 'In Bb: 1=Bb, 4=Eb, 5=F. So 1–4–5–1 is Bb–Eb–F–Bb.',
            stage: 'Build the chart',
          }),
          makeChoice(
            'u4l1e5',
            'A chart in E reads E–A–B–C#m. What is the number chart?',
            ['1–4–5–6m', '1–5–4–6m', '1–4–5–3m', '1–4–6m–5'],
            '1–4–5–6m',
            'E is 1, A is 4, B is 5, and C#m is 6m.',
          ),
        ],
      },
      {
        id: 'u4l2',
        title: 'Slash Chords',
        blurb: 'A slash chord tells the bass player exactly where to sit. The top number is the chord; the bottom number is the bass note.',
        preview: { key: 'C', progression: ['1', '5', '6m', '4'] },
        exercises: [
          makeChoice(
            'u4l2e1',
            'What does 1/3 mean?',
            ['A 1 chord with the 3 in the bass', 'A 1 chord followed by a 3 chord', 'A 3 chord with the 1 on top', 'A 1 chord played three times'],
            'A 1 chord with the 3 in the bass',
            'The top number is the chord. The bottom number is the bass note: here, the 3rd note of the key.',
          ),
          makeChoice(
            'u4l2e2',
            'In C, which chord is 1/3?',
            ['C/E', 'C/G', 'Am/C', 'F/C'],
            'C/E',
            'The 1 chord in C is C major. The 3 in C is E, so 1/3 is C/E.',
            { helper: 'Top number: chord. Bottom number: bass note.' },
          ),
          makeChoice(
            'u4l2e3',
            'In G, which chord is 5/7?',
            ['D/F#', 'D/A', 'G/D', 'D/F'],
            'D/F#',
            'The 5 chord in G is D. The 7th note of G is F#, so 5/7 is D/F#.',
            { helper: 'Top number: chord. Bottom number: bass note.' },
          ),
          makeChoice(
            'u4l2e4',
            'In D, which chord is 4/6?',
            ['G/B', 'G/D', 'D/G', 'Bm/G'],
            'G/B',
            'The 4 chord in D is G, and the 6th note of D is B. So 4/6 is G/B.',
            { helper: 'Top number: chord. Bottom number: bass note.' },
          ),
          makeChoice(
            'u4l2e5',
            'Which slash chord puts the 5 note in the bass under a 1 chord?',
            ['1/5', '1/3', '5/1', '1/4'],
            '1/5',
            "1/5 means a 1 chord over the 5 note in the bass. In C, that's C/G.",
            { helper: 'Keep the 1 on top. Put the 5 in the basement.' },
          ),
        ],
      },
      {
        id: 'u4l3',
        title: 'Session Ready',
        blurb: 'Everything at once: a last-call mix of transposing, hearing, and building charts. Trust your numbers.',
        preview: { key: 'B', progression: ['1', '4', '5', '1'] },
        exercises: [
          makeChoice(
            'u4l3e1',
            'The singer calls “1–4–5–1 in E!” Which chords do you play?',
            ['E–A–B–E', 'E–B–A–E', 'E–A–B–C#m', 'E–G–A–E'],
            'E–A–B–E',
            'In E: 1=E, 4=A, 5=B. So 1–4–5–1 is E–A–B–E.',
          ),
          makeListen(
            'u4l3e2',
            'Bb',
            ['1', '5', '6m', '4'],
            [
              ['1', '4', '5', '1'],
              ['1', '6m', '4', '5'],
              ['6m', '4', '1', '5'],
            ],
            '1–5–6m–4 in Bb is Bb–F–Gm–Eb. A singer-friendly key, and the numbers still hold.',
          ),
          makeBuild({
            id: 'u4l3e3',
            mode: 'chords',
            prompt: 'Last call: build 1–4–5–1 in B.',
            helper: 'Tap the four chords in order.',
            target: chordTarget('B', ['1', '4', '5', '1']),
            distractors: ['G#m'],
            explanation: 'In B: 1=B, 4=E, 5=F#. So 1–4–5–1 is B–E–F#–B.',
            stage: 'Build the chart',
          }),
          makeChoice(
            'u4l3e4',
            'This chart follows 1–6m–4–5 in A. Which chord fills the blank?',
            ['E', 'D', 'Bm', 'F#m'],
            'E',
            'The 5 chord in A is E, so the chart is A–F#m–D–E.',
            {
              helper: 'Check the 5 chord in A.',
              chart: { label: 'Key of A', tokens: ['A', 'F#m', 'D', '?'], kind: 'chords' },
            },
          ),
          makeBuild({
            id: 'u4l3e5',
            mode: 'numbers',
            prompt: 'A chart in C reads C–G–Am–F. Build the number chart.',
            helper: 'Replace each chord with its number in C. Tap a filled slot to take it back.',
            target: ['1', '5', '6m', '4'],
            distractors: ['2m'],
            explanation: 'C–G–Am–F is 1–5–6m–4 in C. Encore!',
          }),
        ],
      },
    ],
  },
];

function buildLessonSequence(units: Unit[]): LessonRef[] {
  const sequence: LessonRef[] = [];
  units.forEach((unit) => {
    unit.lessons.forEach((lesson, index) => {
      sequence.push({ lesson, unit, order: sequence.length, lessonNumber: index + 1 });
    });
  });
  return sequence;
}

export const LESSON_SEQUENCE: LessonRef[] = buildLessonSequence(UNITS);

export function findLessonRef(lessonId: string): LessonRef | null {
  return LESSON_SEQUENCE.find((ref) => ref.lesson.id === lessonId) ?? null;
}

export function countUnitLessons(unit: Unit): number {
  return unit.lessons.length;
}
