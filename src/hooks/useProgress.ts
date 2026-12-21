import { useCallback, useEffect, useState } from 'react';
import {
  createInitialProgress,
  PROGRESS_STORAGE_KEY,
  recordSession,
  sanitizeProgress,
  toggleFreePlay as toggleFreePlayInState,
  toggleMuted as toggleMutedInState,
  type ProgressState,
  type SessionResult,
} from '../lib/progress';

export function loadProgress(now: Date = new Date()): ProgressState {
  if (typeof window === 'undefined') return createInitialProgress(now);
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createInitialProgress(now);
    return sanitizeProgress(JSON.parse(raw), now);
  } catch {
    return createInitialProgress(now);
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Storage can be unavailable in private contexts; progress still lives in memory.
    }
  }, [progress]);

  const completeSession = useCallback((result: SessionResult) => {
    setProgress((current) => recordSession(current, result, new Date()));
  }, []);

  const toggleFreePlay = useCallback(() => {
    setProgress((current) => toggleFreePlayInState(current));
  }, []);

  const toggleMuted = useCallback(() => {
    setProgress((current) => toggleMutedInState(current));
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(createInitialProgress(new Date()));
  }, []);

  return { progress, completeSession, toggleFreePlay, toggleMuted, resetProgress };
}
