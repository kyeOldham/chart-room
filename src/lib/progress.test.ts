import { describe, expect, it } from 'vitest';
import {
  createInitialProgress,
  currentStreak,
  dailyGoalPercent,
  dateKey,
  daysBetween,
  earAccuracy,
  getTodayXp,
  overallAccuracy,
  recordSession,
  sanitizeProgress,
  toggleFreePlay,
  toggleMuted,
  type SessionResult,
} from './progress';

const DAY_1 = new Date(2026, 11, 21, 10, 0, 0);
const DAY_2 = new Date(2026, 11, 22, 9, 30, 0);
const DAY_3 = new Date(2026, 11, 23, 12, 0, 0);
const DAY_5 = new Date(2026, 11, 25, 8, 0, 0);

function lessonResult(overrides: Partial<SessionResult> = {}): SessionResult {
  return {
    kind: 'lesson',
    sessionId: 'u1l1',
    firstTryCorrect: 4,
    total: 5,
    accuracy: 0.8,
    xp: 55,
    ...overrides,
  };
}

function earResult(overrides: Partial<SessionResult> = {}): SessionResult {
  return {
    kind: 'ear',
    sessionId: 'ear-1',
    firstTryCorrect: 9,
    total: 10,
    accuracy: 0.9,
    xp: 55,
    ...overrides,
  };
}

describe('progress dates and goals', () => {
  it('formats local dates as stable day keys', () => {
    expect(dateKey(DAY_1)).toBe('2026-12-21');
    expect(daysBetween('2026-12-22', '2026-12-21')).toBe(1);
    expect(daysBetween('2026-12-25', '2026-12-21')).toBe(4);
  });

  it('starts empty with a 50 XP daily goal', () => {
    const initial = createInitialProgress(DAY_1);
    expect(initial.xp).toBe(0);
    expect(initial.todayXp).toBe(0);
    expect(initial.streak).toBe(0);
    expect(initial.dailyGoal).toBe(50);
    expect(initial.completedLessons).toEqual({});
    expect(initial.lastActiveDate).toBeNull();
    expect(initial.muted).toBe(false);
  });

  it('reports 0 XP today when the saved day is in the past', () => {
    const progress = recordSession(createInitialProgress(DAY_1), lessonResult(), DAY_1);
    expect(getTodayXp(progress, DAY_1)).toBe(55);
    expect(getTodayXp(progress, DAY_2)).toBe(0);
  });

  it('caps the goal ring between 0 and 100 percent', () => {
    const initial = createInitialProgress(DAY_1);
    expect(dailyGoalPercent(initial, DAY_1)).toBe(0);
    const halfway = recordSession(initial, lessonResult({ xp: 25 }), DAY_1);
    expect(dailyGoalPercent(halfway, DAY_1)).toBe(50);
    const over = recordSession(halfway, lessonResult({ sessionId: 'u1l2', xp: 80 }), DAY_1);
    expect(dailyGoalPercent(over, DAY_1)).toBe(100);
  });

  it('computes first-try accuracy helpers', () => {
    let progress = createInitialProgress(DAY_1);
    expect(overallAccuracy(progress)).toBeNull();
    expect(earAccuracy(progress)).toBeNull();
    progress = recordSession(progress, lessonResult({ firstTryCorrect: 3, total: 4, accuracy: 0.75 }), DAY_1);
    expect(overallAccuracy(progress)).toBeCloseTo(0.75, 5);
    progress = recordSession(progress, earResult({ firstTryCorrect: 8, total: 10, accuracy: 0.8 }), DAY_1);
    expect(earAccuracy(progress)).toBeCloseTo(0.8, 5);
    expect(overallAccuracy(progress)).toBeCloseTo(11 / 14, 5);
  });
});

describe('recording sessions and streaks', () => {
  it('records a first lesson completion', () => {
    const progress = recordSession(createInitialProgress(DAY_1), lessonResult(), DAY_1);
    expect(progress.xp).toBe(55);
    expect(progress.todayXp).toBe(55);
    expect(progress.todayDate).toBe('2026-12-21');
    expect(progress.streak).toBe(1);
    expect(progress.lastActiveDate).toBe('2026-12-21');
    expect(progress.completedLessons.u1l1).toEqual({
      bestScore: 0.8,
      completedAt: DAY_1.toISOString(),
    });
    expect(progress.totalFirstTry).toBe(4);
    expect(progress.totalQuestions).toBe(5);
  });

  it('keeps the streak at one for multiple sessions on the same day', () => {
    const first = recordSession(createInitialProgress(DAY_1), lessonResult(), DAY_1);
    const second = recordSession(first, lessonResult({ sessionId: 'u1l2', accuracy: 1, xp: 75 }), DAY_1);
    expect(second.streak).toBe(1);
    expect(second.xp).toBe(130);
    expect(second.todayXp).toBe(130);
    expect(second.completedLessons.u1l2.bestScore).toBe(1);
    expect(currentStreak(second, DAY_1)).toBe(1);
  });

  it('keeps the best score when a lesson is replayed', () => {
    const first = recordSession(createInitialProgress(DAY_1), lessonResult({ accuracy: 0.6 }), DAY_1);
    const better = recordSession(first, lessonResult({ accuracy: 1 }), DAY_1);
    expect(better.completedLessons.u1l1.bestScore).toBe(1);
    const worse = recordSession(better, lessonResult({ accuracy: 0.2 }), DAY_1);
    expect(worse.completedLessons.u1l1.bestScore).toBe(1);
  });

  it('advances the streak on the next day and resets today XP', () => {
    const dayOne = recordSession(createInitialProgress(DAY_1), lessonResult({ xp: 75 }), DAY_1);
    expect(currentStreak(dayOne, DAY_2)).toBe(1);

    const dayTwo = recordSession(dayOne, lessonResult({ sessionId: 'u1l2', xp: 45 }), DAY_2);
    expect(dayTwo.streak).toBe(2);
    expect(dayTwo.xp).toBe(120);
    expect(dayTwo.todayXp).toBe(45);
    expect(dayTwo.todayDate).toBe('2026-12-22');
    expect(getTodayXp(dayTwo, DAY_2)).toBe(45);
  });

  it('breaks the streak after a missed day', () => {
    const dayOne = recordSession(createInitialProgress(DAY_1), lessonResult(), DAY_1);
    const dayTwo = recordSession(dayOne, lessonResult({ sessionId: 'u1l2' }), DAY_2);
    expect(currentStreak(dayTwo, DAY_3)).toBe(2);
    expect(currentStreak(dayTwo, DAY_5)).toBe(0);
    expect(getTodayXp(dayTwo, DAY_5)).toBe(0);

    const back = recordSession(dayTwo, lessonResult({ sessionId: 'u1l3', xp: 30 }), DAY_5);
    expect(back.streak).toBe(1);
    expect(back.todayXp).toBe(30);
  });

  it('records Ear Gym sessions separately from lessons', () => {
    const first = recordSession(createInitialProgress(DAY_1), earResult(), DAY_1);
    expect(first.completedLessons).toEqual({});
    expect(first.earSessions).toEqual({
      completed: 1,
      bestScore: 0.9,
      totalFirstTry: 9,
      totalQuestions: 10,
    });

    const lower = recordSession(first, earResult({ accuracy: 0.5, firstTryCorrect: 5, xp: 35 }), DAY_1);
    expect(lower.earSessions.completed).toBe(2);
    expect(lower.earSessions.bestScore).toBe(0.9);
    expect(lower.earSessions.totalFirstTry).toBe(14);
    expect(lower.earSessions.totalQuestions).toBe(20);
  });

  it('toggles free play and mute without touching progress', () => {
    const initial = createInitialProgress(DAY_1);
    const free = toggleFreePlay(initial);
    expect(free.freePlay).toBe(true);
    expect(free.xp).toBe(0);
    expect(toggleFreePlay(free).freePlay).toBe(false);
    expect(toggleMuted(initial).muted).toBe(true);
    expect(toggleMuted(initial).freePlay).toBe(false);
  });
});

describe('progress sanitization', () => {
  it('falls back to defaults for garbage data', () => {
    expect(sanitizeProgress(null, DAY_1)).toEqual(createInitialProgress(DAY_1));
    expect(sanitizeProgress('nope', DAY_1)).toEqual(createInitialProgress(DAY_1));
    expect(sanitizeProgress([], DAY_1)).toEqual(createInitialProgress(DAY_1));
  });

  it('keeps valid fields and clamps invalid ones', () => {
    const sanitized = sanitizeProgress(
      {
        xp: -20,
        todayXp: 12,
        todayDate: '2026-12-21',
        streak: 'three',
        lastActiveDate: 'not-a-date',
        completedLessons: {
          u1l1: { bestScore: 4, completedAt: 42 },
          broken: 'yes',
        },
        earSessions: { completed: 2, bestScore: -1 },
        freePlay: true,
        muted: 'yes',
      },
      DAY_1,
    );

    expect(sanitized.xp).toBe(0);
    expect(sanitized.todayXp).toBe(12);
    expect(sanitized.streak).toBe(0);
    expect(sanitized.lastActiveDate).toBeNull();
    expect(sanitized.completedLessons.u1l1.bestScore).toBe(1);
    expect(sanitized.completedLessons.u1l1.completedAt).toBe(DAY_1.toISOString());
    expect(sanitized.completedLessons.broken).toBeUndefined();
    expect(sanitized.earSessions.completed).toBe(2);
    expect(sanitized.earSessions.bestScore).toBe(0);
    expect(sanitized.freePlay).toBe(true);
    expect(sanitized.muted).toBe(false);
  });
});
