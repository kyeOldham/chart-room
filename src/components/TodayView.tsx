import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Headphones,
  LayoutGrid,
  ListMusic,
  Lock,
  Play,
  Star,
} from 'lucide-react';
import { UNITS, type LessonPreview } from '../data/curriculum';
import { dailyGoalPercent, getTodayXp, type ProgressState } from '../lib/progress';
import { getNextLessonRef, getUnitCompletedCount } from '../lib/path';
import { getChord, isDegree } from '../lib/theory';
import type { View } from './AppShell';
import { ChartCard } from './ChartCard';

interface TodayViewProps {
  progress: ProgressState;
  onStartLesson: (lessonId: string) => void;
  onNavigate: (view: View) => void;
}

const EAR_BAR_HEIGHTS = [34, 58, 86, 48, 100, 72, 42, 64, 30];
const EAR_BAR_COLORS = ['#F4BE4F', '#FFF8E8', '#74CBB2', '#FF8756', '#FFF8E8'];
const LAB_PREVIEW = ['1', '4', '5', '1'];

export function TodayView({ progress, onStartLesson, onNavigate }: TodayViewProps) {
  const nextRef = getNextLessonRef(progress);
  const now = new Date();
  const goalPercent = dailyGoalPercent(progress, now);
  const goalHit = goalPercent >= 100;
  const hasStarted = progress.xp > 0;
  const todayXp = getTodayXp(progress, now);

  const preview: LessonPreview = nextRef ? nextRef.lesson.preview : { key: 'G', progression: ['1', '5', '6m', '4'] };

  const handleHeroAction = () => {
    if (nextRef) onStartLesson(nextRef.lesson.id);
    else onNavigate('ear');
  };

  return (
    <div className="view today-view">
      <section className={`hero ${nextRef ? '' : 'hero--complete'}`} aria-labelledby="hero-heading">
        <div className="hero-copy">
          <div className="hero-status-row">
            <span className="next-chip">
              <span className="next-chip-dot" aria-hidden="true" />
              {nextRef ? 'Up next' : 'All twelve done'}
            </span>
            {goalHit && (
              <span className="goal-chip">
                <Star size={13} fill="currentColor" aria-hidden="true" />
                Daily goal hit
              </span>
            )}
          </div>

          {nextRef ? (
            <>
              <p className="hero-unit">
                <span>Unit {nextRef.unit.number}</span>
                <span className="hero-unit-sep" aria-hidden="true">
                  /
                </span>
                <span>{nextRef.unit.title}</span>
              </p>
              <h2 id="hero-heading">{nextRef.lesson.title}</h2>
              <p className="hero-blurb">{nextRef.lesson.blurb}</p>
              <div className="hero-meta">
                <span>
                  <BookOpen size={16} aria-hidden="true" />
                  Lesson {nextRef.lessonNumber}
                </span>
                <span>
                  <ListMusic size={16} aria-hidden="true" />
                  {nextRef.lesson.exercises.length} questions
                </span>
                <span>
                  <Clock size={16} aria-hidden="true" />
                  About 2 minutes
                </span>
              </div>
            </>
          ) : (
            <>
              <p className="hero-unit">
                <span>Chart Room complete</span>
              </p>
              <h2 id="hero-heading">You ran the whole book.</h2>
              <p className="hero-blurb">
                Every lesson is in the books. Keep your ear sharp in the Ear Gym or call a new key in the Chord Lab.
              </p>
              <div className="hero-meta">
                <span>
                  <Check size={16} aria-hidden="true" />
                  {todayXp} XP today
                </span>
                <span>
                  <ListMusic size={16} aria-hidden="true" />
                  12 sessions done
                </span>
              </div>
            </>
          )}

          <button type="button" className="btn btn-primary hero-cta" onClick={handleHeroAction}>
            {nextRef ? (
              <>
                <Play size={17} fill="currentColor" aria-hidden="true" />
                {hasStarted ? 'Keep going' : "Start today's session"}
              </>
            ) : (
              <>
                <Headphones size={18} aria-hidden="true" />
                Open Ear Gym
              </>
            )}
          </button>
        </div>

        <div className="hero-art">
          <div className="hero-disc" aria-hidden="true" />
          <ChartCard preview={preview} />
        </div>
      </section>

      <div className="today-grid">
        <section className="path-panel sheet" aria-labelledby="path-heading">
          <div className="section-head">
            <h3 id="path-heading">Your path</h3>
            <button type="button" className="text-link" onClick={() => onNavigate('lessons')}>
              All lessons
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="unit-list">
            {UNITS.map((unit) => {
              const done = getUnitCompletedCount(progress, unit);
              const total = unit.lessons.length;
              const percent = Math.round((done / total) * 100);
              const isCurrent = nextRef?.unit.id === unit.id;
              const isDone = done === total;
              const isOpen = progress.freePlay || isCurrent || done > 0 || unit.number === 1;

              let stateLabel = 'Locked';
              let stateClass = 'is-locked';
              let stateIcon = <Lock size={13} aria-hidden="true" />;
              if (isDone) {
                stateLabel = 'Done';
                stateClass = 'is-done';
                stateIcon = <Check size={14} aria-hidden="true" />;
              } else if (isCurrent) {
                stateLabel = 'Up next';
                stateClass = 'is-current';
                stateIcon = <Play size={12} fill="currentColor" aria-hidden="true" />;
              } else if (isOpen) {
                stateLabel = 'Open';
                stateClass = 'is-open';
                stateIcon = <Play size={12} fill="currentColor" aria-hidden="true" />;
              }

              return (
                <button
                  key={unit.id}
                  type="button"
                  className={`unit-row ${isCurrent ? 'is-current' : ''}`}
                  onClick={() => onNavigate('lessons')}
                  aria-label={`Unit ${unit.number}, ${unit.title}. ${done} of ${total} lessons done. ${stateLabel}.`}
                >
                  <span className="unit-dot" style={{ backgroundColor: unit.accent }}>
                    {unit.number}
                  </span>
                  <span className="unit-main">
                    <span className="unit-name">{unit.title}</span>
                    <span className="unit-sub">
                      {done} of {total} lessons done
                    </span>
                    <span className="unit-bar" aria-hidden="true">
                      <span
                        className="unit-bar-fill"
                        style={{ width: `${percent}%`, backgroundColor: unit.accent }}
                      />
                    </span>
                  </span>
                  <span className={`unit-state ${stateClass}`}>
                    {stateIcon}
                    {stateLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="practice-panel" aria-labelledby="practice-heading">
          <div className="section-head">
            <h3 id="practice-heading">Practice room</h3>
          </div>

          <div className="practice-tiles">
            <button type="button" className="practice-tile ear-tile" onClick={() => onNavigate('ear')}>
              <span className="practice-tile-top">
                <span className="practice-icon">
                  <Headphones size={20} aria-hidden="true" />
                </span>
                <span className="practice-meta">10 rounds</span>
              </span>
              <span className="practice-title">Ear Gym</span>
              <span className="practice-copy">Hear a loop, name the numbers. Fresh keys every round.</span>
              <span className="practice-bottom">
                <span className="practice-cta">
                  Train your ear
                  <ArrowRight size={17} aria-hidden="true" />
                </span>
                <span className="ear-bars" aria-hidden="true">
                  {EAR_BAR_HEIGHTS.map((height, index) => (
                    <span
                      key={index}
                      style={{
                        height: `${height}%`,
                        backgroundColor: EAR_BAR_COLORS[index % EAR_BAR_COLORS.length],
                      }}
                    />
                  ))}
                </span>
              </span>
            </button>

            <button type="button" className="practice-tile lab-tile" onClick={() => onNavigate('lab')}>
              <span className="practice-tile-top">
                <span className="practice-icon">
                  <LayoutGrid size={19} aria-hidden="true" />
                </span>
                <span className="practice-meta">All 8 keys</span>
              </span>
              <span className="practice-title">Chord Lab</span>
              <span className="practice-copy">Tap a number, hear the chord, and build a loop on tape.</span>
              <span className="practice-bottom">
                <span className="practice-cta">
                  Open Chord Lab
                  <ArrowRight size={17} aria-hidden="true" />
                </span>
                <span className="lab-mini" aria-hidden="true">
                  {LAB_PREVIEW.map((token, index) => (
                    <span className="lab-mini-tile" key={`${token}-${index}`}>
                      <span className="lab-mini-number">{token}</span>
                      <span className="lab-mini-chord">
                        {getChord('G', isDegree(token) ? token : '1')}
                      </span>
                    </span>
                  ))}
                </span>
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
