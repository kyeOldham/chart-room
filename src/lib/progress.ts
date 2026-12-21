export const PROGRESS_STORAGE_KEY = 'chartroom.progress.v1';

export interface LessonProgress {
  bestScore: number;
  completedAt: string;
}

export interface EarProgress {
  completed: number;
  bestScore: number;
  totalFirstTry: number;
  totalQuestions: number;
}

export interface ProgressState {
  xp: number;
  todayXp: number;
  todayDate: string;
  streak: number;
  lastActiveDate: string | null;
  completedLessons: Record<string, LessonProgress>;
  earSessions: EarProgress;
  totalFirstTry: number;
  totalQuestions: number;
  dailyGoal: number;
  freePlay: boolean;
  muted: boolean;
}

export interface SessionResult {
  kind: 'lesson' | 'ear';
  sessionId: string;
  firstTryCorrect: number;
  total: number;
  accuracy: number;
  xp: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function keyToUtcMilliseconds(key: string): number {
  const [year, month, day] = key.split('-').map(Number);
  return Date.UTC(year, (month ?? 1) - 1, day ?? 1);
}

export function daysBetween(laterKey: string, earlierKey: string): number {
  return Math.round((keyToUtcMilliseconds(laterKey) - keyToUtcMilliseconds(earlierKey)) / DAY_MS);
}

export function createInitialProgress(now: Date = new Date()): ProgressState {
  return {
    xp: 0,
    todayXp: 0,
    todayDate: dateKey(now),
    streak: 0,
    lastActiveDate: null,
    completedLessons: {},
    earSessions: { completed: 0, bestScore: 0, totalFirstTry: 0, totalQuestions: 0 },
    totalFirstTry: 0,
    totalQuestions: 0,
    dailyGoal: 50,
    freePlay: false,
    muted: false,
  };
}

export function getTodayXp(progress: ProgressState, now: Date = new Date()): number {
  return progress.todayDate === dateKey(now) ? progress.todayXp : 0;
}

export function currentStreak(progress: ProgressState, now: Date = new Date()): number {
  if (!progress.lastActiveDate) return 0;
  const gap = daysBetween(dateKey(now), progress.lastActiveDate);
  return gap === 0 || gap === 1 ? progress.streak : 0;
}

export function dailyGoalPercent(progress: ProgressState, now: Date = new Date()): number {
  if (progress.dailyGoal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((getTodayXp(progress, now) / progress.dailyGoal) * 100)));
}

export function overallAccuracy(progress: ProgressState): number | null {
  if (progress.totalQuestions <= 0) return null;
  return progress.totalFirstTry / progress.totalQuestions;
}

export function earAccuracy(progress: ProgressState): number | null {
  if (progress.earSessions.totalQuestions <= 0) return null;
  return progress.earSessions.totalFirstTry / progress.earSessions.totalQuestions;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function sanitizeProgress(raw: unknown, now: Date = new Date()): ProgressState {
  const base = createInitialProgress(now);
  if (!isRecord(raw)) return base;

  const completedLessons: Record<string, LessonProgress> = {};
  if (isRecord(raw.completedLessons)) {
    Object.entries(raw.completedLessons).forEach(([id, entry]) => {
      if (isRecord(entry)) {
        completedLessons[id] = {
          bestScore: Math.max(0, Math.min(1, finiteNumber(entry.bestScore, 0))),
          completedAt: typeof entry.completedAt === 'string' ? entry.completedAt : now.toISOString(),
        };
      }
    });
  }

  const earRaw = isRecord(raw.earSessions) ? raw.earSessions : {};
  const lastActiveDate =
    typeof raw.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastActiveDate)
      ? raw.lastActiveDate
      : null;

  return {
    xp: Math.max(0, finiteNumber(raw.xp, base.xp)),
    todayXp: Math.max(0, finiteNumber(raw.todayXp, base.todayXp)),
    todayDate: typeof raw.todayDate === 'string' ? raw.todayDate : base.todayDate,
    streak: Math.max(0, finiteNumber(raw.streak, base.streak)),
    lastActiveDate,
    completedLessons,
    earSessions: {
      completed: Math.max(0, finiteNumber(earRaw.completed, 0)),
      bestScore: Math.max(0, Math.min(1, finiteNumber(earRaw.bestScore, 0))),
      totalFirstTry: Math.max(0, finiteNumber(earRaw.totalFirstTry, 0)),
      totalQuestions: Math.max(0, finiteNumber(earRaw.totalQuestions, 0)),
    },
    totalFirstTry: Math.max(0, finiteNumber(raw.totalFirstTry, 0)),
    totalQuestions: Math.max(0, finiteNumber(raw.totalQuestions, 0)),
    dailyGoal: Math.max(10, finiteNumber(raw.dailyGoal, base.dailyGoal)),
    freePlay: typeof raw.freePlay === 'boolean' ? raw.freePlay : base.freePlay,
    muted: typeof raw.muted === 'boolean' ? raw.muted : base.muted,
  };
}

export function recordSession(progress: ProgressState, result: SessionResult, now: Date = new Date()): ProgressState {
  const today = dateKey(now);
  const isNewDay = progress.todayDate !== today;
  const previousTodayXp = isNewDay ? 0 : progress.todayXp;

  let streak: number;
  if (progress.lastActiveDate === today) {
    streak = Math.max(1, progress.streak);
  } else if (progress.lastActiveDate && daysBetween(today, progress.lastActiveDate) === 1) {
    streak = progress.streak + 1;
  } else {
    streak = 1;
  }

  const completedLessons = { ...progress.completedLessons };
  const earSessions = { ...progress.earSessions };

  if (result.kind === 'lesson') {
    const previous = completedLessons[result.sessionId];
    completedLessons[result.sessionId] = {
      bestScore: Math.max(previous?.bestScore ?? 0, result.accuracy),
      completedAt: now.toISOString(),
    };
  } else {
    earSessions.completed += 1;
    earSessions.bestScore = Math.max(earSessions.bestScore, result.accuracy);
    earSessions.totalFirstTry += result.firstTryCorrect;
    earSessions.totalQuestions += result.total;
  }

  return {
    ...progress,
    xp: progress.xp + result.xp,
    todayXp: previousTodayXp + result.xp,
    todayDate: today,
    streak,
    lastActiveDate: today,
    completedLessons,
    earSessions,
    totalFirstTry: progress.totalFirstTry + result.firstTryCorrect,
    totalQuestions: progress.totalQuestions + result.total,
  };
}

export function toggleFreePlay(progress: ProgressState): ProgressState {
  return { ...progress, freePlay: !progress.freePlay };
}

export function toggleMuted(progress: ProgressState): ProgressState {
  return { ...progress, muted: !progress.muted };
}
