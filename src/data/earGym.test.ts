import { describe, expect, it } from 'vitest';
import { createEarGymExercises, EAR_GYM_LENGTH } from './earGym';
import { isDegree, isKeyName, KEY_NAMES } from '../lib/theory';
import type { ListenExercise } from './curriculum';

describe('Ear Gym generator', () => {
  it('builds ten valid listening questions', () => {
    const exercises = createEarGymExercises(12345);
    expect(exercises).toHaveLength(EAR_GYM_LENGTH);

    const ids = new Set(exercises.map((exercise) => exercise.id));
    expect(ids.size).toBe(EAR_GYM_LENGTH);

    exercises.forEach((exercise: ListenExercise) => {
      expect(isKeyName(exercise.audio.key)).toBe(true);
      expect(exercise.audio.progression).toEqual(exercise.answer);
      expect(exercise.audio.progression).toHaveLength(4);
      exercise.answer.forEach((token) => expect(isDegree(token)).toBe(true));
      expect(exercise.options).toHaveLength(4);

      const optionKeys = exercise.options.map((option) => option.join('|'));
      expect(new Set(optionKeys).size).toBe(4);
      expect(optionKeys).toContain(exercise.answer.join('|'));
      expect(exercise.explanation).toContain(exercise.answer.join(' – '));
      expect(exercise.explanation).toContain(exercise.audio.key);
    });
  });

  it('is deterministic for a given seed', () => {
    const first = createEarGymExercises(42);
    const second = createEarGymExercises(42);
    expect(second.map((exercise) => exercise.answer)).toEqual(first.map((exercise) => exercise.answer));
    expect(second.map((exercise) => exercise.audio.key)).toEqual(first.map((exercise) => exercise.audio.key));
    expect(second.map((exercise) => exercise.options)).toEqual(first.map((exercise) => exercise.options));
  });

  it('varies keys and loops across seeds', () => {
    const first = createEarGymExercises(1);
    const second = createEarGymExercises(2);
    expect(second.map((exercise) => exercise.id)).not.toEqual(first.map((exercise) => exercise.id));
    const firstKeySequence = first.map((exercise) => exercise.audio.key);
    const secondKeySequence = second.map((exercise) => exercise.audio.key);
    expect(secondKeySequence).not.toEqual(firstKeySequence);
    // Every key in the app appears in the rotation at least once across a set.
    expect(new Set(firstKeySequence).size).toBe(KEY_NAMES.length);
  });
});
