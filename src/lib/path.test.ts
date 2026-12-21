import { describe, expect, it } from 'vitest';
import { LESSON_SEQUENCE, UNITS } from '../data/curriculum';
import {
  getLessonStatus,
  getNextLessonRef,
  getNextUnlockedAfter,
  getTotalCompleted,
  getUnitCompletedCount,
  isLessonUnlocked,
} from './path';
import { createInitialProgress, recordSession, toggleFreePlay } from './progress';

const NOW = new Date(2026, 11, 21, 10, 0, 0);

function completeLesson(lessonId: string) {
  return {
    kind: 'lesson' as const,
    sessionId: lessonId,
    firstTryCorrect: 5,
    total: 5,
    accuracy: 1,
    xp: 75,
  };
}

describe('lesson path', () => {
  it('opens with only the first lesson and points to it as next', () => {
    const progress = createInitialProgress(NOW);
    expect(isLessonUnlocked(progress, LESSON_SEQUENCE[0])).toBe(true);
    expect(isLessonUnlocked(progress, LESSON_SEQUENCE[1])).toBe(false);
    expect(isLessonUnlocked(progress, LESSON_SEQUENCE[11])).toBe(false);
    expect(getLessonStatus(progress, LESSON_SEQUENCE[0])).toBe('next');
    expect(getLessonStatus(progress, LESSON_SEQUENCE[1])).toBe('locked');
    expect(getNextLessonRef(progress)?.lesson.id).toBe('u1l1');
    expect(getTotalCompleted(progress)).toBe(0);
  });

  it('unlocks the following lesson after completion', () => {
    const progress = recordSession(createInitialProgress(NOW), completeLesson('u1l1'), NOW);
    expect(getLessonStatus(progress, LESSON_SEQUENCE[0])).toBe('done');
    expect(getLessonStatus(progress, LESSON_SEQUENCE[1])).toBe('next');
    expect(isLessonUnlocked(progress, LESSON_SEQUENCE[1])).toBe(true);
    expect(isLessonUnlocked(progress, LESSON_SEQUENCE[2])).toBe(false);
    expect(getNextLessonRef(progress)?.lesson.id).toBe('u1l2');
    expect(getNextUnlockedAfter(progress, 'u1l1')?.lesson.id).toBe('u1l2');
    expect(getNextUnlockedAfter(progress, 'u1l2')).toBeNull();
    expect(getTotalCompleted(progress)).toBe(1);
  });

  it('walks the path in order across unit boundaries', () => {
    let progress = createInitialProgress(NOW);
    for (let index = 0; index < 3; index += 1) {
      const lessonId = LESSON_SEQUENCE[index].lesson.id;
      progress = recordSession(progress, completeLesson(lessonId), NOW);
    }
    expect(getNextLessonRef(progress)?.lesson.id).toBe('u2l1');
    expect(isLessonUnlocked(progress, LESSON_SEQUENCE[3])).toBe(true);
    expect(getUnitCompletedCount(progress, UNITS[0])).toBe(3);
    expect(getUnitCompletedCount(progress, UNITS[1])).toBe(0);
  });

  it('unlocks every lesson in Free play while keeping the real next lesson marked', () => {
    const free = toggleFreePlay(createInitialProgress(NOW));
    LESSON_SEQUENCE.forEach((ref) => expect(isLessonUnlocked(free, ref)).toBe(true));
    expect(getNextLessonRef(free)?.lesson.id).toBe('u1l1');
    expect(getLessonStatus(free, LESSON_SEQUENCE[0])).toBe('next');
    expect(getLessonStatus(free, LESSON_SEQUENCE[6])).toBe('open');
    expect(getNextUnlockedAfter(free, 'u4l1')?.lesson.id).toBe('u4l2');
  });

  it('returns null for the next lesson after completing the final session', () => {
    let progress = createInitialProgress(NOW);
    LESSON_SEQUENCE.forEach((ref) => {
      progress = recordSession(progress, completeLesson(ref.lesson.id), NOW);
    });
    expect(getTotalCompleted(progress)).toBe(12);
    expect(getNextLessonRef(progress)).toBeNull();
    expect(getNextUnlockedAfter(progress, 'u4l3')).toBeNull();
    expect(getLessonStatus(progress, LESSON_SEQUENCE[11])).toBe('done');
  });
});
