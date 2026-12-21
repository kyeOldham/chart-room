import { useEffect, useMemo, useRef, useState } from 'react';
import { setAudioMuted, stopAllAudio } from './audio/synth';
import { AppShell, type View, type ViewMeta } from './components/AppShell';
import { ChordLabView } from './components/ChordLabView';
import { EarGymView } from './components/EarGymView';
import { LessonsView } from './components/LessonsView';
import {
  SessionPlayer,
  type CompletionAction,
  type SessionConfig,
} from './components/SessionPlayer';
import { TodayView } from './components/TodayView';
import { findLessonRef } from './data/curriculum';
import { createEarGymExercises } from './data/earGym';
import { useProgress } from './hooks/useProgress';
import { currentStreak, dailyGoalPercent, getTodayXp } from './lib/progress';
import { getNextUnlockedAfter } from './lib/path';
import { hashSeed } from './lib/random';

const VIEW_META: Record<View, ViewMeta> = {
  today: {
    title: 'Today',
    tagline: 'A few minutes on the numbers keeps every key within reach.',
  },
  lessons: {
    title: 'Lessons',
    tagline: 'Twelve short sessions, from your first 1 to calling a chart in any key.',
  },
  ear: {
    title: 'Ear Gym',
    tagline: 'Ten progressions. No charts on screen until you answer.',
  },
  lab: {
    title: 'Chord Lab',
    tagline: 'Pick a key, tap a number, hear the chord. Build a loop and play it back.',
  },
};

type ActiveSession = { kind: 'lesson'; lessonId: string } | { kind: 'ear'; seed: number };

export default function App() {
  const { progress, completeSession, toggleFreePlay, toggleMuted, resetProgress } = useProgress();
  const [view, setView] = useState<View>('today');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const earRuns = useRef(0);

  useEffect(() => {
    setAudioMuted(progress.muted);
    if (progress.muted) stopAllAudio();
  }, [progress.muted]);

  const earExercises = useMemo(
    () => (activeSession?.kind === 'ear' ? createEarGymExercises(activeSession.seed) : []),
    [activeSession],
  );

  const navigate = (nextView: View) => {
    stopAllAudio();
    setActiveSession(null);
    setView(nextView);
  };

  const startLesson = (lessonId: string) => {
    stopAllAudio();
    setView('lessons');
    setActiveSession({ kind: 'lesson', lessonId });
  };

  const startEar = () => {
    stopAllAudio();
    earRuns.current += 1;
    const seed = hashSeed(`${Date.now()}:${earRuns.current}`);
    setView('ear');
    setActiveSession({ kind: 'ear', seed });
  };

  const exitSession = () => {
    stopAllAudio();
    setActiveSession(null);
  };

  const handleReset = () => {
    const confirmed = window.confirm('Reset all progress? This clears completed lessons, XP, and your streak.');
    if (!confirmed) return;
    stopAllAudio();
    resetProgress();
    setActiveSession(null);
    setView('today');
  };

  if (activeSession?.kind === 'lesson') {
    const ref = findLessonRef(activeSession.lessonId);
    if (ref) {
      const nextRef = getNextUnlockedAfter(progress, ref.lesson.id);
      const session: SessionConfig = {
        kind: 'lesson',
        sessionId: ref.lesson.id,
        title: ref.lesson.title,
        exercises: ref.lesson.exercises,
        completionXp: 15,
        xpPerCorrect: 10,
        perfectBonus: 10,
      };
      const primaryAction: CompletionAction = nextRef
        ? { label: 'Next lesson', onClick: () => startLesson(nextRef.lesson.id) }
        : { label: 'Back to path', onClick: exitSession };
      const secondaryAction: CompletionAction | undefined = nextRef
        ? { label: 'Back to path', onClick: exitSession }
        : undefined;

      return (
        <SessionPlayer
          key={`lesson:${ref.lesson.id}`}
          session={session}
          muted={progress.muted}
          onToggleMuted={toggleMuted}
          onExit={exitSession}
          onComplete={completeSession}
          primaryAction={primaryAction}
          secondaryAction={secondaryAction}
        />
      );
    }
  }

  if (activeSession?.kind === 'ear') {
    const session: SessionConfig = {
      kind: 'ear',
      sessionId: `ear-${activeSession.seed}`,
      title: 'Ear Gym set',
      exercises: earExercises,
      completionXp: 10,
      xpPerCorrect: 5,
      perfectBonus: 10,
    };

    return (
      <SessionPlayer
        key={`ear:${activeSession.seed}`}
        session={session}
        muted={progress.muted}
        onToggleMuted={toggleMuted}
        onExit={exitSession}
        onComplete={completeSession}
        primaryAction={{ label: 'New ear set', onClick: startEar }}
        secondaryAction={{ label: 'Done', onClick: exitSession }}
      />
    );
  }

  const now = new Date();

  return (
    <AppShell
      view={view}
      meta={VIEW_META[view]}
      streak={currentStreak(progress, now)}
      xp={progress.xp}
      todayXp={getTodayXp(progress, now)}
      dailyGoal={progress.dailyGoal}
      goalPercent={dailyGoalPercent(progress, now)}
      muted={progress.muted}
      onNavigate={navigate}
      onToggleMuted={toggleMuted}
      onReset={handleReset}
    >
      {view === 'today' && <TodayView progress={progress} onStartLesson={startLesson} onNavigate={navigate} />}
      {view === 'lessons' && (
        <LessonsView progress={progress} onStartLesson={startLesson} onToggleFreePlay={toggleFreePlay} />
      )}
      {view === 'ear' && <EarGymView progress={progress} onStartEar={startEar} />}
      {view === 'lab' && <ChordLabView muted={progress.muted} />}
    </AppShell>
  );
}
