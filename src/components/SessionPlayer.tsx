import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Check,
  CheckCircle2,
  CircleAlert,
  Disc3,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { playProgression, stopAllAudio } from '../audio/synth';
import type { AudioSpec, Exercise } from '../data/curriculum';
import { formatProgression } from '../lib/theory';
import type { SessionResult } from '../lib/progress';
import { BrandMark } from './BrandMark';
import { ExerciseChart } from './ExerciseChart';

export interface SessionConfig {
  kind: 'lesson' | 'ear';
  sessionId: string;
  title: string;
  exercises: Exercise[];
  completionXp: number;
  xpPerCorrect: number;
  perfectBonus: number;
}

export interface CompletionAction {
  label: string;
  onClick: () => void;
}

interface SessionPlayerProps {
  session: SessionConfig;
  muted: boolean;
  onToggleMuted: () => void;
  onExit: () => void;
  onComplete: (result: SessionResult) => void;
  primaryAction: CompletionAction;
  secondaryAction?: CompletionAction;
}

const MAX_TAKES = 4;

const PRAISE = ['Nice ear.', "That's the move.", 'Clean answer.', 'Locked in.', 'Right on the number.'];
const WRONG_LINES = ['Not quite. Give it another pass.', 'Nearly. Take another look.', 'Not this one. Try a different answer.'];

const CONFETTI_COLORS = ['#FF8756', '#F4BE4F', '#74CBB2', '#8FAEF2', '#EFA6C6'];
const CONFETTI_PIECES = Array.from({ length: 20 }, (_, index) => ({
  left: (index * 41 + 7) % 100,
  delay: (index % 5) * 0.1,
  duration: 2.1 + (index % 4) * 0.28,
  size: 8 + (index % 3) * 3,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  round: index % 3 === 0,
}));

function arraysEqual(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function deriveStage(exercise: Exercise): string {
  if (exercise.stage) return exercise.stage;
  if (exercise.kind === 'listen') return 'Ear check';
  if (exercise.kind === 'build') return 'Build the chart';
  if (exercise.audio) return 'Ear check';
  if (exercise.chart) return 'Read the chart';
  return 'Pick the answer';
}

function audioSubtitle(audio: AudioSpec): string {
  const length = audio.progression.length;
  if (length === 1) return `Key of ${audio.key}. One chord, left to ring.`;
  if (length === 2) return `Key of ${audio.key}. Two chords: 1, then the mystery chord.`;
  return `Key of ${audio.key}. ${length} chords, one bar each.`;
}

function wrongHint(exercise: Exercise): string {
  if (exercise.kind === 'listen') {
    return 'Play it again and hum the 1. Did the loop start on 1, and where did the 4 land?';
  }
  if (exercise.kind === 'build') {
    return 'Not the chart yet. Tap a filled slot to take it back, then try again.';
  }
  if (exercise.audio) return 'Give it another listen, then try a different option.';
  if (exercise.chart) return 'Read the bar before the blank and count up from the 1.';
  return "Check the key's scale, then try a different option.";
}

function PlayerSoundButton({ muted, onToggleMuted }: { muted: boolean; onToggleMuted: () => void }) {
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={onToggleMuted}
      aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
      aria-pressed={muted}
      title={muted ? 'Unmute sounds' : 'Mute sounds'}
    >
      {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
    </button>
  );
}

function EndTop({ onExit }: { onExit: () => void }) {
  return (
    <div className="end-top">
      <div className="end-brand">
        <BrandMark size="sm" />
        <span>Chart Room</span>
      </div>
      <button type="button" className="icon-btn" onClick={onExit} aria-label="Close and leave this session" title="Close">
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}

interface CompletionScreenProps {
  session: SessionConfig;
  result: SessionResult;
  takes: number;
  primaryAction: CompletionAction;
  secondaryAction?: CompletionAction;
  onExit: () => void;
}

function CompletionScreen({ session, result, takes, primaryAction, secondaryAction, onExit }: CompletionScreenProps) {
  const perfect = result.accuracy === 1;
  const isEar = session.kind === 'ear';

  let kicker = 'Lesson complete';
  let headline = "That's a wrap.";
  let body = `“${session.title}” is in the books. One more pass and those first-try answers will be automatic.`;

  if (isEar) {
    kicker = 'Ear Gym complete';
    headline = perfect ? 'Sharp ears.' : 'Set complete.';
    body = perfect
      ? 'Ten first-try calls in a row. Your ear is dialed in, and a fresh set is waiting whenever you want it.'
      : 'You named the loops and kept the takes. New keys and a fresh order are waiting whenever you want another set.';
  } else if (perfect) {
    headline = 'Clean take.';
    body = `You ran “${session.title}” without a single slip. The numbers are starting to stick.`;
  }

  return (
    <div className="end-screen">
      <div className="confetti-layer" aria-hidden="true">
        {CONFETTI_PIECES.map((piece, index) => (
          <span
            key={index}
            className={`confetti-piece ${piece.round ? 'is-round' : ''}`}
            style={{
              left: `${piece.left}%`,
              width: piece.size,
              height: piece.size * (piece.round ? 1 : 1.7),
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
            }}
          />
        ))}
      </div>

      <EndTop onExit={onExit} />

      <main className="end-main" aria-labelledby="complete-heading">
        <div className="complete-medal" aria-hidden="true">
          <span className="complete-medal-label">
            {perfect ? <Star size={26} fill="currentColor" /> : <Disc3 size={28} />}
          </span>
        </div>
        <p className="complete-kicker">{kicker}</p>
        <h1 id="complete-heading">{headline}</h1>
        <p className="complete-copy">{body}</p>

        <div className="result-strip" role="group" aria-label="Session results">
          <div className="result-cell">
            <span className="result-value">+{result.xp} XP</span>
            <span className="result-label">XP earned</span>
          </div>
          <div className="result-cell">
            <span className="result-value">
              {result.firstTryCorrect} / {result.total}
            </span>
            <span className="result-label">first-try answers</span>
          </div>
          <div className="result-cell">
            <span className="result-value">
              {takes} / {MAX_TAKES}
            </span>
            <span className="result-label">takes left</span>
          </div>
        </div>

        <div className="end-actions">
          <button type="button" className="btn btn-primary end-primary" onClick={primaryAction.onClick}>
            {primaryAction.label}
          </button>
          {secondaryAction && (
            <button type="button" className="btn btn-outline" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

interface FailScreenProps {
  session: SessionConfig;
  firstTryCorrect: number;
  total: number;
  onRetry: () => void;
  onExit: () => void;
}

function FailScreen({ session, firstTryCorrect, total, onRetry, onExit }: FailScreenProps) {
  const backLabel = session.kind === 'ear' ? 'Back to Ear Gym' : 'Back to path';

  return (
    <div className="end-screen end-screen--fail">
      <EndTop onExit={onExit} />
      <main className="end-main" aria-labelledby="fail-heading">
        <div className="complete-medal complete-medal--fail" aria-hidden="true">
          <span className="complete-medal-label">
            <RotateCcw size={25} />
          </span>
        </div>
        <p className="complete-kicker complete-kicker--fail">Session cut</p>
        <h1 id="fail-heading">Out of takes.</h1>
        <p className="complete-copy">
          The changes got the better of this run, but nothing is lost. Shake it out and run the same session
          again.
        </p>
        <div className="fail-score">
          <span>First-try answers</span>
          <strong>
            {firstTryCorrect} of {total}
          </strong>
        </div>
        <div className="end-actions">
          <button type="button" className="btn btn-primary end-primary" onClick={onRetry}>
            Try again
          </button>
          <button type="button" className="btn btn-outline" onClick={onExit}>
            {backLabel}
          </button>
        </div>
      </main>
    </div>
  );
}

interface ExerciseStageProps {
  exercise: Exercise;
  index: number;
  total: number;
  sessionTitle: string;
  takes: number;
  muted: boolean;
  onToggleMuted: () => void;
  onExit: () => void;
  onWrong: () => void;
  onCorrect: () => void;
  onAdvance: () => void;
  onFail: () => void;
}

function ExerciseStage({
  exercise,
  index,
  total,
  sessionTitle,
  takes,
  muted,
  onToggleMuted,
  onExit,
  onWrong,
  onCorrect,
  onAdvance,
  onFail,
}: ExerciseStageProps) {
  const [status, setStatus] = useState<'answering' | 'correct' | 'wrong'>('answering');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [wrongIndices, setWrongIndices] = useState<number[]>([]);
  const [slots, setSlots] = useState<Array<string | null>>(() =>
    Array(exercise.kind === 'build' ? exercise.target.length : 0).fill(null),
  );
  const [usedTokens, setUsedTokens] = useState<number[]>([]);
  const [localMistakes, setLocalMistakes] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);

  const exhausted = takes <= 0;
  const audio = exercise.audio;

  const startAudio = () => {
    if (!audio || muted) return;
    const duration = playProgression(audio.key, audio.progression, {
      onDone: () => setIsPlayingAudio(false),
    });
    if (duration > 0) {
      setIsPlayingAudio(true);
      setHasPlayed(true);
    }
  };

  useEffect(() => {
    stopAllAudio();
    const shouldAutoplay = exercise.kind === 'listen' || Boolean(exercise.audio?.autoplay);
    let timer: number | undefined;
    if (shouldAutoplay && exercise.audio && !muted) {
      timer = window.setTimeout(() => startAudio(), 420);
    }
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      stopAllAudio();
    };
    // The stage remounts for every question, so this only needs to run on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (muted) setIsPlayingAudio(false);
  }, [muted]);

  const correctOptionIndex =
    exercise.kind === 'choice'
      ? exercise.options.indexOf(exercise.answer)
      : exercise.kind === 'listen'
        ? exercise.options.findIndex((option) => arraysEqual(option, exercise.answer))
        : -1;

  const canCheck =
    exercise.kind === 'build'
      ? slots.length > 0 && slots.every((slot) => slot !== null)
      : selectedIndex !== null;

  const progressCount = index + (status === 'correct' ? 1 : 0);
  const progressPercent = total > 0 ? (progressCount / total) * 100 : 0;

  const handleExit = () => {
    const started = index > 0 || takes < MAX_TAKES || status !== 'answering';
    if (!started || window.confirm("Leave this session? Progress in this run won't be saved.")) {
      onExit();
    }
  };

  const selectOption = (optionIndex: number) => {
    if (status === 'correct' || exhausted || wrongIndices.includes(optionIndex)) return;
    setSelectedIndex(optionIndex);
    if (status === 'wrong') setStatus('answering');
  };

  const registerCorrect = () => {
    setStatus('correct');
    if (localMistakes === 0) onCorrect();
  };

  const registerWrongOption = (optionIndex: number) => {
    setWrongIndices((current) => [...current, optionIndex]);
    setSelectedIndex(null);
    setLocalMistakes((count) => count + 1);
    setStatus('wrong');
    onWrong();
  };

  const registerWrongBuild = () => {
    setLocalMistakes((count) => count + 1);
    setStatus('wrong');
    onWrong();
  };

  const handlePrimary = () => {
    if (exhausted) {
      onFail();
      return;
    }
    if (status === 'correct') {
      onAdvance();
      return;
    }
    if (status === 'wrong' || !canCheck) return;

    if (exercise.kind === 'build') {
      const isCorrect = slots.every((token, slotIndex) => token === exercise.target[slotIndex]);
      if (isCorrect) registerCorrect();
      else registerWrongBuild();
    } else if (selectedIndex !== null) {
      if (selectedIndex === correctOptionIndex) registerCorrect();
      else registerWrongOption(selectedIndex);
    }
  };

  useEffect(() => {
    if (status !== 'correct') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.closest('button')) return;
      event.preventDefault();
      onAdvance();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, onAdvance]);

  let primaryLabel = 'Check';
  let primaryDisabled = !canCheck;
  if (exhausted) {
    primaryLabel = 'See results';
    primaryDisabled = false;
  } else if (status === 'correct') {
    primaryLabel = index === total - 1 ? 'See results' : 'Continue';
    primaryDisabled = false;
  } else if (status === 'wrong') {
    primaryLabel = 'Check';
    primaryDisabled = true;
  }

  const addToken = (tokenIndex: number) => {
    if (exercise.kind !== 'build') return;
    if (status === 'correct' || exhausted || usedTokens.includes(tokenIndex)) return;
    const emptyIndex = slots.findIndex((slot) => slot === null);
    if (emptyIndex === -1) return;
    const nextSlots = [...slots];
    nextSlots[emptyIndex] = exercise.tokens[tokenIndex];
    setSlots(nextSlots);
    setUsedTokens((current) => [...current, tokenIndex]);
    if (status === 'wrong') setStatus('answering');
  };

  const removeSlot = (slotIndex: number) => {
    if (exercise.kind !== 'build') return;
    if (status === 'correct' || exhausted) return;
    const value = slots[slotIndex];
    if (value === null || value === undefined) return;
    const nextSlots = [...slots];
    nextSlots[slotIndex] = null;
    setSlots(nextSlots);
    setUsedTokens((current) => {
      const next = [...current];
      for (let cursor = next.length - 1; cursor >= 0; cursor -= 1) {
        if (exercise.tokens[next[cursor]] === value) {
          next.splice(cursor, 1);
          break;
        }
      }
      return next;
    });
    if (status === 'wrong') setStatus('answering');
  };

  const feedbackTitle =
    status === 'correct'
      ? PRAISE[index % PRAISE.length]
      : exhausted
        ? 'That was your last take.'
        : WRONG_LINES[(Math.max(1, localMistakes) - 1) % WRONG_LINES.length];

  const feedbackText =
    status === 'correct'
      ? exercise.explanation
      : exhausted
        ? 'Finish the run to see where you landed, then run it back fresh.'
        : wrongHint(exercise);

  return (
    <div className="player">
      <header className="player-top">
        <div className="player-top-inner">
          <button type="button" className="icon-btn" onClick={handleExit} aria-label="Leave session" title="Leave session">
            <X size={20} aria-hidden="true" />
          </button>

          <div className="progress-wrap">
            <div className="progress-meta">
              <span>
                Question {index + 1} of {total}
              </span>
              <span className="progress-title">{sessionTitle}</span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Session progress"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={progressCount}
              aria-valuetext={`${progressCount} of ${total} questions complete`}
            >
              <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>

          <div className="takes" title={`${takes} of ${MAX_TAKES} takes left`}>
            <span className="takes-label" aria-hidden="true">
              Takes
            </span>
            <span className="takes-lamps" aria-hidden="true">
              {Array.from({ length: MAX_TAKES }, (_, lampIndex) => (
                <span key={lampIndex} className={`take-lamp ${lampIndex >= takes ? 'is-lost' : ''}`} />
              ))}
            </span>
            <span className="sr-only">
              {takes} of {MAX_TAKES} takes left
            </span>
          </div>

          <PlayerSoundButton muted={muted} onToggleMuted={onToggleMuted} />
        </div>
      </header>

      <main className="player-body">
        <div className="exercise">
          <span className="stage-label">{deriveStage(exercise)}</span>
          <h1 className="exercise-prompt">{exercise.prompt}</h1>
          {exercise.helper && <p className="exercise-helper">{exercise.helper}</p>}

          {exercise.chart && <ExerciseChart chart={exercise.chart} />}

          {audio && (
            <button
              type="button"
              className={`audio-pad ${isPlayingAudio ? 'is-playing' : ''}`}
              onClick={startAudio}
              disabled={muted}
              aria-label={
                muted
                  ? 'Sound is off. Unmute sounds in the top bar to hear the example.'
                  : isPlayingAudio
                    ? 'Playing the example. Press to restart.'
                    : 'Play the audio example.'
              }
            >
              <span className="audio-pad-icon" aria-hidden="true">
                {isPlayingAudio ? (
                  <span className="eq-bars">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                ) : (
                  <Volume2 size={22} />
                )}
              </span>
              <span className="audio-pad-copy">
                <span className="audio-pad-label">
                  {muted ? 'Sound is off' : isPlayingAudio ? 'Playing…' : hasPlayed ? 'Play it again' : 'Play the example'}
                </span>
                <span className="audio-pad-sub">
                  {muted ? 'Unmute in the top bar to hear it.' : audioSubtitle(audio)}
                </span>
              </span>
            </button>
          )}

          {exercise.kind === 'build' ? (
            <div className="build-area">
              <div
                className={`build-slots ${status === 'wrong' ? 'is-wrong' : ''} ${status === 'correct' ? 'is-correct' : ''}`}
                role="group"
                aria-label="Answer slots"
                style={{ '--slot-count': slots.length } as CSSProperties}
              >
                {slots.map((token, slotIndex) =>
                  token !== null ? (
                    <button
                      key={slotIndex}
                      type="button"
                      className="build-slot is-filled"
                      onClick={() => removeSlot(slotIndex)}
                      disabled={status === 'correct' || exhausted}
                      aria-label={`Slot ${slotIndex + 1}: ${token}. Tap to remove.`}
                    >
                      <span className="build-slot-index" aria-hidden="true">
                        {slotIndex + 1}
                      </span>
                      <span className="build-slot-token">{token}</span>
                    </button>
                  ) : (
                    <div key={slotIndex} className="build-slot" aria-label={`Empty slot ${slotIndex + 1}`}>
                      <span className="build-slot-index" aria-hidden="true">
                        {slotIndex + 1}
                      </span>
                    </div>
                  ),
                )}
              </div>

              <div className="token-bank" role="group" aria-label="Pieces to place">
                {exercise.tokens.map((token, tokenIndex) => {
                  const used = usedTokens.includes(tokenIndex);
                  const disabled = used || status === 'correct' || exhausted;
                  return (
                    <button
                      key={`${token}-${tokenIndex}`}
                      type="button"
                      className={`token-button ${used ? 'is-used' : ''}`}
                      onClick={() => addToken(tokenIndex)}
                      disabled={disabled}
                      aria-label={used ? `${token}, already placed` : `Place ${token}`}
                    >
                      {token}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              className={`option-grid ${exercise.kind === 'listen' ? 'is-single' : ''}`}
              role="group"
              aria-label="Answer choices"
            >
              {exercise.options.map((option, optionIndex) => {
                const isCorrectOption = status === 'correct' && optionIndex === correctOptionIndex;
                const isDimmed = status === 'correct' && optionIndex !== correctOptionIndex;
                const isWrongOption = wrongIndices.includes(optionIndex);
                const isSelected = selectedIndex === optionIndex && status !== 'correct';
                const isDisabled = status === 'correct' || exhausted || isWrongOption;
                const label = exercise.kind === 'listen' ? formatProgression(option as string[]) : (option as string);
                const letter = String.fromCharCode(65 + optionIndex);

                const classes = ['option-btn'];
                if (exercise.kind === 'listen') classes.push('option-btn--progression');
                if (isCorrectOption) classes.push('is-correct');
                if (isDimmed) classes.push('is-dimmed');
                if (isWrongOption) classes.push('is-wrong');
                if (isSelected) classes.push('is-selected');

                return (
                  <button
                    key={`${label}-${optionIndex}`}
                    type="button"
                    className={classes.join(' ')}
                    onClick={() => selectOption(optionIndex)}
                    disabled={isDisabled}
                    aria-pressed={isSelected || isCorrectOption}
                  >
                    <span className="option-key" aria-hidden="true">
                      {isCorrectOption ? (
                        <Check size={18} strokeWidth={3} />
                      ) : isWrongOption ? (
                        <X size={17} strokeWidth={3} />
                      ) : (
                        letter
                      )}
                    </span>
                    <span className="option-text">{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <footer className="player-foot">
        <div className="player-foot-inner">
          {status !== 'answering' && (
            <div
              className={`feedback feedback--${status} ${exhausted ? 'is-exhausted' : ''}`}
              role="status"
              aria-live="polite"
            >
              <span className="feedback-icon" aria-hidden="true">
                {status === 'correct' ? <CheckCircle2 size={23} /> : <CircleAlert size={23} />}
              </span>
              <div className="feedback-copy">
                <p className="feedback-title">{feedbackTitle}</p>
                <p className="feedback-text">{feedbackText}</p>
              </div>
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary btn-wide"
            onClick={handlePrimary}
            disabled={primaryDisabled}
            data-primary-action="true"
          >
            {primaryLabel}
          </button>
        </div>
      </footer>
    </div>
  );
}

export function SessionPlayer({
  session,
  muted,
  onToggleMuted,
  onExit,
  onComplete,
  primaryAction,
  secondaryAction,
}: SessionPlayerProps) {
  const total = session.exercises.length;
  const [runKey, setRunKey] = useState(0);
  const [index, setIndex] = useState(0);
  const [takes, setTakes] = useState(MAX_TAKES);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'passed' | 'failed'>('playing');
  const [passedResult, setPassedResult] = useState<SessionResult | null>(null);
  const completedRef = useRef(false);

  const exercise = session.exercises[index];

  const finishPass = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    const accuracy = total > 0 ? firstTryCorrect / total : 0;
    const xp =
      session.completionXp +
      firstTryCorrect * session.xpPerCorrect +
      (firstTryCorrect === total && total > 0 ? session.perfectBonus : 0);
    const result: SessionResult = {
      kind: session.kind,
      sessionId: session.sessionId,
      firstTryCorrect,
      total,
      accuracy,
      xp,
    };
    setPassedResult(result);
    setPhase('passed');
    onComplete(result);
  };

  const handleAdvance = () => {
    if (phase !== 'playing') return;
    if (index >= total - 1) finishPass();
    else setIndex((current) => current + 1);
  };

  const handleWrong = () => {
    setTakes((current) => Math.max(0, current - 1));
  };

  const handleCorrect = () => {
    setFirstTryCorrect((current) => current + 1);
  };

  const handleFail = () => {
    setPhase('failed');
  };

  const resetRun = () => {
    completedRef.current = false;
    setRunKey((current) => current + 1);
    setIndex(0);
    setTakes(MAX_TAKES);
    setFirstTryCorrect(0);
    setPassedResult(null);
    setPhase('playing');
  };

  if (phase === 'passed' && passedResult) {
    return (
      <CompletionScreen
        session={session}
        result={passedResult}
        takes={takes}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        onExit={onExit}
      />
    );
  }

  if (phase === 'failed') {
    return (
      <FailScreen
        session={session}
        firstTryCorrect={firstTryCorrect}
        total={total}
        onRetry={resetRun}
        onExit={onExit}
      />
    );
  }

  return (
    <ExerciseStage
      key={`${runKey}:${index}:${exercise.id}`}
      exercise={exercise}
      index={index}
      total={total}
      sessionTitle={session.title}
      takes={takes}
      muted={muted}
      onToggleMuted={onToggleMuted}
      onExit={onExit}
      onWrong={handleWrong}
      onCorrect={handleCorrect}
      onAdvance={handleAdvance}
      onFail={handleFail}
    />
  );
}
