import type { CSSProperties } from 'react';
import { Check, Lock, Play, Unlock } from 'lucide-react';
import { LESSON_SEQUENCE, UNITS, type Unit } from '../data/curriculum';
import type { ProgressState } from '../lib/progress';
import { getLessonStatus, getTotalCompleted, getUnitCompletedCount, type LessonStatus } from '../lib/path';

interface LessonsViewProps {
  progress: ProgressState;
  onStartLesson: (lessonId: string) => void;
  onToggleFreePlay: () => void;
}

const STATUS_COPY: Record<LessonStatus, string> = {
  done: 'Done',
  next: 'Up next',
  open: 'Open',
  locked: 'Locked',
};

function StatusIcon({ status }: { status: LessonStatus }) {
  if (status === 'done') return <Check size={13} strokeWidth={3} aria-hidden="true" />;
  if (status === 'locked') return <Lock size={12} aria-hidden="true" />;
  return <Play size={11} fill="currentColor" aria-hidden="true" />;
}

function UnitBlock({
  unit,
  progress,
  onStartLesson,
}: {
  unit: Unit;
  progress: ProgressState;
  onStartLesson: (lessonId: string) => void;
}) {
  const done = getUnitCompletedCount(progress, unit);
  const total = unit.lessons.length;
  const percent = Math.round((done / total) * 100);
  const unitRefs = LESSON_SEQUENCE.filter((ref) => ref.unit.id === unit.id);

  return (
    <section className="unit-block" aria-labelledby={`${unit.id}-title`}>
      <header className="unit-head">
        <span className="unit-emblem" style={{ backgroundColor: unit.accent }} aria-hidden="true">
          {unit.number}
        </span>
        <div className="unit-info">
          <p className="unit-kicker">Unit {unit.number}</p>
          <h2 id={`${unit.id}-title`}>{unit.title}</h2>
          <p className="unit-desc">{unit.description}</p>
        </div>
        <div className="unit-progress" aria-label={`${done} of ${total} lessons done`}>
          <span className="unit-progress-label">
            {done} of {total} done
          </span>
          <span className="unit-progress-track" aria-hidden="true">
            <span
              className="unit-progress-fill"
              style={{ width: `${percent}%`, backgroundColor: unit.accent }}
            />
          </span>
        </div>
      </header>

      <div className="lesson-track">
        {unitRefs.map((ref) => {
          const { lesson, lessonNumber } = ref;
          const status = getLessonStatus(progress, ref);
          const best = progress.completedLessons[lesson.id]?.bestScore;
          const locked = status === 'locked';
          const statusCopy = STATUS_COPY[status];
          const accessibleStatus = locked
            ? 'Locked. Finish the previous lesson or turn on Free play.'
            : status === 'done'
              ? `Done${best !== undefined ? `, best ${Math.round(best * 100)} percent first try` : ''}`
              : status === 'next'
                ? 'Up next'
                : 'Open in Free play';

          return (
            <button
              key={lesson.id}
              type="button"
              className={`lesson-step lesson-step--${status}`}
              style={{ '--unit-accent': unit.accent } as CSSProperties}
              disabled={locked}
              onClick={() => onStartLesson(lesson.id)}
              aria-label={`Lesson ${lessonNumber}, ${lesson.title}. ${accessibleStatus}. ${lesson.exercises.length} questions.`}
            >
              <span className="lesson-marker" aria-hidden="true">
                {status === 'done' && <Check size={24} strokeWidth={3} />}
                {status === 'locked' && <Lock size={20} />}
                {(status === 'next' || status === 'open') && (
                  <span className="lesson-marker-number">{lessonNumber}</span>
                )}
              </span>

              <span className="lesson-body">
                <span className="lesson-topline">
                  <span className={`lesson-badge lesson-badge--${status}`}>
                    <StatusIcon status={status} />
                    {statusCopy}
                  </span>
                  {status === 'done' && best !== undefined && (
                    <span className="lesson-best">{Math.round(best * 100)}% first try</span>
                  )}
                </span>
                <span className="lesson-title">{lesson.title}</span>
                <span className="lesson-blurb">{lesson.blurb}</span>
                {!locked && (
                  <span className="lesson-meta">
                    {lesson.exercises.length} questions, about 2 min
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function LessonsView({ progress, onStartLesson, onToggleFreePlay }: LessonsViewProps) {
  const completed = getTotalCompleted(progress);
  const total = LESSON_SEQUENCE.length;

  return (
    <div className="view lessons-view">
      <div className="lessons-toolbar">
        <div className="lessons-summary">
          <strong>
            {completed} of {total} sessions done
          </strong>
          <span>
            {progress.freePlay
              ? 'Free play is on. Every lesson is open, so jump to any chart you like.'
              : 'Follow the path in order, or turn on Free play to explore every lesson.'}
          </span>
        </div>
        <button
          type="button"
          className={`freeplay-toggle ${progress.freePlay ? 'is-on' : ''}`}
          onClick={onToggleFreePlay}
          aria-pressed={progress.freePlay}
          title="Unlock every lesson for exploring"
        >
          {progress.freePlay ? <Unlock size={16} aria-hidden="true" /> : <Lock size={15} aria-hidden="true" />}
          {progress.freePlay ? 'Free play on' : 'Free play off'}
        </button>
      </div>

      <div className="units">
        {UNITS.map((unit) => (
          <UnitBlock key={unit.id} unit={unit} progress={progress} onStartLesson={onStartLesson} />
        ))}
      </div>
    </div>
  );
}
