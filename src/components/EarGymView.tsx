import type { CSSProperties } from 'react';
import { Headphones, Play } from 'lucide-react';
import { earAccuracy, type ProgressState } from '../lib/progress';
import { DEGREE_INFO, type Progression } from '../lib/theory';

interface EarGymViewProps {
  progress: ProgressState;
  onStartEar: () => void;
}

const ROTATION: Progression[] = [
  ['1', '4', '5', '1'],
  ['1', '5', '6m', '4'],
  ['1', '6m', '4', '5'],
  ['1', '5', '4', '1'],
  ['1', '4', '1', '5'],
  ['1', '5', '1', '4'],
];

const WAVE_BARS = [24, 38, 58, 46, 72, 88, 62, 96, 78, 58, 84, 100, 74, 54, 80, 66, 48, 90, 70, 52, 36, 28, 20];
const WAVE_COLORS = ['#FFF8E8', '#F4BE4F', '#74CBB2', '#FF8756', '#FFF8E8', '#8FAEF2'];

export function EarGymView({ progress, onStartEar }: EarGymViewProps) {
  const { earSessions } = progress;
  const accuracy = earAccuracy(progress);
  const setsRun = earSessions.completed;

  return (
    <div className="view ear-view">
      <section className="ear-hero" aria-labelledby="ear-hero-heading">
        <div className="ear-copy">
          <span className="next-chip">
            <span className="next-chip-dot" aria-hidden="true" />
            10 rounds
          </span>
          <h2 id="ear-hero-heading">
            <span className="ear-title-line">No numbers.</span>{' '}
            <span className="ear-title-line">Just your ears.</span>
          </h2>
          <p className="ear-blurb">
            Chart Room plays a four-chord loop in a random key. You name the progression. Ten rounds, four
            choices, and replays are always free.
          </p>
          <div className="ear-meta">
            <span>Fresh keys each round</span>
            <span>Replay any loop</span>
            <span>About 3 minutes</span>
          </div>
          <button type="button" className="btn btn-primary ear-cta" onClick={onStartEar}>
            <Play size={17} fill="currentColor" aria-hidden="true" />
            {setsRun > 0 ? 'Start another ear session' : 'Start an ear session'}
          </button>
        </div>

        <div className="ear-deck" aria-hidden="true">
          <div className="ear-deck-head">
            <span className="ear-deck-live">
              <span className="ear-deck-dot" />
              Mystery loop
            </span>
            <span className="ear-deck-badge">4 bars</span>
          </div>
          <div className="ear-wave">
            {WAVE_BARS.map((height, index) => (
              <span
                key={index}
                style={{
                  height: `${height}%`,
                  backgroundColor: WAVE_COLORS[index % WAVE_COLORS.length],
                }}
              />
            ))}
          </div>
          <div className="ear-deck-foot">
            <Headphones size={15} />
            <span>One chord per bar. Listen for the 1, then track where it goes.</span>
          </div>
        </div>
      </section>

      <div className="ear-lower">
        <section className="sheet loop-panel" aria-labelledby="loops-heading">
          <div className="section-head">
            <h3 id="loops-heading">Loops in the rotation</h3>
            <span className="section-note">Every set mixes these in a new order and new keys.</span>
          </div>
          <div className="loop-grid">
            {ROTATION.map((loop) => (
              <div className="loop-chip" key={loop.join('-')}>
                {loop.map((token, index) => (
                  <span
                    className="loop-token"
                    key={`${token}-${index}`}
                    style={{ '--loop-color': DEGREE_INFO[token].color } as CSSProperties}
                  >
                    {token}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="sheet ear-log-panel" aria-labelledby="ear-log-heading">
          <div className="section-head">
            <h3 id="ear-log-heading">Your ear log</h3>
          </div>
          <div className="ear-log-stats">
            <div className="ear-log-stat">
              <span className="ear-log-value">{setsRun}</span>
              <span className="ear-log-label">sets run</span>
            </div>
            <div className="ear-log-stat">
              <span className="ear-log-value">
                {earSessions.totalQuestions > 0 ? `${Math.round(earSessions.bestScore * 10)}/10` : '—'}
              </span>
              <span className="ear-log-label">best score</span>
            </div>
            <div className="ear-log-stat">
              <span className="ear-log-value">{accuracy !== null ? `${Math.round(accuracy * 100)}%` : '—'}</span>
              <span className="ear-log-label">first-try accuracy</span>
            </div>
          </div>
          <p className="ear-log-note">
            A question counts as first-try when you nail it without using a take. Ear Gym sets reset after ten
            rounds, so there is always a fresh key around the corner.
          </p>
        </section>
      </div>
    </div>
  );
}
