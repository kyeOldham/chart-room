import { describe, expect, it } from 'vitest';
import { isDegree, isKeyName, KEY_NAMES, type Progression } from '../lib/theory';
import {
  findLessonRef,
  LESSON_SEQUENCE,
  UNITS,
  type BuildExercise,
  type ChoiceExercise,
  type ListenExercise,
} from './curriculum';

function countTokens(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  tokens.forEach((token) => counts.set(token, (counts.get(token) ?? 0) + 1));
  return counts;
}

function expectValidProgression(progression: readonly string[], label: string) {
  expect(progression.length, `${label} should have four bars`).toBe(4);
  progression.forEach((token) => {
    expect(isDegree(token), `${label} has invalid degree ${token}`).toBe(true);
  });
}

describe('Chart Room curriculum', () => {
  it('ships four units, three lessons each, and five exercises per lesson', () => {
    expect(UNITS).toHaveLength(4);
    UNITS.forEach((unit, unitIndex) => {
      expect(unit.number).toBe(unitIndex + 1);
      expect(unit.lessons).toHaveLength(3);
      unit.lessons.forEach((lesson) => {
        expect(lesson.exercises).toHaveLength(5);
      });
    });
    expect(LESSON_SEQUENCE).toHaveLength(12);
    expect(LESSON_SEQUENCE.reduce((total, ref) => total + ref.lesson.exercises.length, 0)).toBe(60);
  });

  it('has unique exercise ids and valid previews', () => {
    const ids = new Set<string>();
    LESSON_SEQUENCE.forEach((ref, index) => {
      expect(ref.order).toBe(index);
      expect(ref.lessonNumber).toBe((index % 3) + 1);
      expect(isKeyName(ref.lesson.preview.key)).toBe(true);
      expect(KEY_NAMES).toContain(ref.lesson.preview.key);
      expectValidProgression(ref.lesson.preview.progression, `${ref.lesson.id} preview`);
      expect(ref.lesson.title.length).toBeGreaterThan(2);
      expect(ref.lesson.blurb.length).toBeGreaterThan(20);

      ref.lesson.exercises.forEach((exercise) => {
        expect(ids.has(exercise.id), `duplicate id ${exercise.id}`).toBe(false);
        ids.add(exercise.id);
      });
    });
    expect(ids.size).toBe(60);
  });

  it('validates every choice, listening, and build exercise', () => {
    const exercises = LESSON_SEQUENCE.flatMap((ref) => ref.lesson.exercises);

    exercises.forEach((exercise) => {
      expect(exercise.prompt.length, `${exercise.id} prompt`).toBeGreaterThan(5);
      expect(exercise.explanation.length, `${exercise.id} explanation`).toBeGreaterThan(10);

      if (exercise.audio) {
        expect(isKeyName(exercise.audio.key), `${exercise.id} audio key`).toBe(true);
        exercise.audio.progression.forEach((token) => {
          expect(isDegree(token), `${exercise.id} audio degree`).toBe(true);
        });
      }

      if (exercise.chart) {
        expect(exercise.chart.label.length, `${exercise.id} chart label`).toBeGreaterThan(0);
        expect(exercise.chart.tokens, `${exercise.id} chart bars`).toHaveLength(4);
        expect(exercise.chart.tokens, `${exercise.id} chart blank`).toContain('?');
      }

      if (exercise.kind === 'choice') {
        const choice = exercise as ChoiceExercise;
        expect(choice.options.length, `${choice.id} option count`).toBeGreaterThanOrEqual(2);
        expect(new Set(choice.options).size, `${choice.id} duplicate options`).toBe(choice.options.length);
        expect(choice.options, `${choice.id} answer`).toContain(choice.answer);
      }

      if (exercise.kind === 'listen') {
        const listen = exercise as ListenExercise;
        expect(listen.audio, `${listen.id} audio`).toBeDefined();
        expect(listen.answer).toEqual(listen.audio.progression);
        expectValidProgression(listen.answer, `${listen.id} answer`);
        expect(listen.options.length, `${listen.id} option count`).toBeGreaterThanOrEqual(3);
        listen.options.forEach((option) => expectValidProgression(option, `${listen.id} option`));
        const uniqueOptions = new Set(listen.options.map((option) => option.join('|')));
        expect(uniqueOptions.size, `${listen.id} duplicate options`).toBe(listen.options.length);
        expect(uniqueOptions.has(listen.answer.join('|')), `${listen.id} answer missing`).toBe(true);
      }

      if (exercise.kind === 'build') {
        const build = exercise as BuildExercise;
        expect([3, 4], `${build.id} target length`).toContain(build.target.length);
        expect(build.tokens.length, `${build.id} token bank size`).toBeGreaterThanOrEqual(build.target.length);
        expect(build.tokens.join('|'), `${build.id} token order gives away the answer`).not.toBe(
          build.target.join('|'),
        );
        const available = countTokens(build.tokens);
        countTokens(build.target).forEach((needed, token) => {
          expect(available.get(token) ?? 0, `${build.id} needs another ${token}`).toBeGreaterThanOrEqual(
            needed,
          );
        });
        if (build.mode === 'numbers') {
          build.target.forEach((token) => expect(isDegree(token), `${build.id} target degree`).toBe(true));
        }
      }
    });
  });

  it('keeps key musical answers accurate', () => {
    const answerOf = (id: string) => {
      const exercise = LESSON_SEQUENCE.flatMap((item) => item.lesson.exercises).find((item) => item.id === id);
      if (!exercise) throw new Error(`missing exercise ${id}`);
      if (exercise.kind === 'build') return exercise.target;
      return exercise.answer;
    };

    expect(answerOf('u1l1e1')).toBe('C');
    expect(answerOf('u1l2e5')).toBe('G');
    expect(answerOf('u2l2e5')).toBe('C#m');
    expect(answerOf('u4l1e2')).toBe('E–B–C#m–A');
    expect(answerOf('u4l2e3')).toBe('D/F#');
    expect(answerOf('u4l3e3')).toEqual(['B', 'E', 'F#', 'B']);
  });

  it('unlocks all eight keys across the listening exercises', () => {
    const keysHeard = new Set<string>();
    LESSON_SEQUENCE.forEach((ref) =>
      ref.lesson.exercises.forEach((exercise) => {
        if (exercise.audio) keysHeard.add(exercise.audio.key);
      }),
    );
    ['C', 'G', 'D', 'A', 'E', 'F', 'Bb'].forEach((key) => {
      expect(keysHeard.has(key), `expected to hear key ${key}`).toBe(true);
    });
  });

  it('finds lesson refs by id', () => {
    expect(findLessonRef('u3l2')?.lesson.title).toBe('Major or Minor?');
    expect(findLessonRef('u3l2')?.order).toBe(7);
    expect(findLessonRef('nope')).toBeNull();
  });
});

describe('listen exercise answers', () => {
  it('is always one of the four displayed options', () => {
    const listens = LESSON_SEQUENCE.flatMap((ref) => ref.lesson.exercises).filter(
      (exercise): exercise is ListenExercise => exercise.kind === 'listen',
    );
    expect(listens.length).toBeGreaterThanOrEqual(12);
    listens.forEach((listen) => {
      const answer: Progression = listen.answer;
      expect(listen.options.some((option) => option.join('|') === answer.join('|'))).toBe(true);
    });
  });
});
