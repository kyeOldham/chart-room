import { LESSON_SEQUENCE, type LessonRef, type Unit } from '../data/curriculum';
import type { ProgressState } from './progress';

export type LessonStatus = 'done' | 'next' | 'open' | 'locked';

export function isLessonCompleted(progress: ProgressState, lessonId: string): boolean {
  return Boolean(progress.completedLessons[lessonId]);
}

export function getNextLessonRef(progress: ProgressState): LessonRef | null {
  return LESSON_SEQUENCE.find((ref) => !isLessonCompleted(progress, ref.lesson.id)) ?? null;
}

export function isLessonUnlocked(progress: ProgressState, ref: LessonRef): boolean {
  if (progress.freePlay) return true;
  if (ref.order === 0) return true;
  const previous = LESSON_SEQUENCE[ref.order - 1];
  return isLessonCompleted(progress, previous.lesson.id);
}

export function getLessonStatus(progress: ProgressState, ref: LessonRef): LessonStatus {
  if (isLessonCompleted(progress, ref.lesson.id)) return 'done';
  const nextRef = getNextLessonRef(progress);
  if (nextRef?.lesson.id === ref.lesson.id) return 'next';
  return isLessonUnlocked(progress, ref) ? 'open' : 'locked';
}

export function getNextUnlockedAfter(progress: ProgressState, lessonId: string): LessonRef | null {
  const ref = LESSON_SEQUENCE.find((item) => item.lesson.id === lessonId);
  if (!ref) return null;
  const nextRef = LESSON_SEQUENCE[ref.order + 1] ?? null;
  if (!nextRef) return null;
  return isLessonUnlocked(progress, nextRef) ? nextRef : null;
}

export function getUnitCompletedCount(progress: ProgressState, unit: Unit): number {
  return unit.lessons.filter((lesson) => isLessonCompleted(progress, lesson.id)).length;
}

export function getTotalCompleted(progress: ProgressState): number {
  return LESSON_SEQUENCE.filter((ref) => isLessonCompleted(progress, ref.lesson.id)).length;
}
