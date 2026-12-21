import type { CSSProperties } from 'react';
import { Disc3 } from 'lucide-react';
import type { LessonPreview } from '../data/curriculum';
import { DEGREE_INFO, formatProgression, getChord, isDegree } from '../lib/theory';

interface ChartCardProps {
  preview: LessonPreview;
  className?: string;
}

export function ChartCard({ preview, className = '' }: ChartCardProps) {
  const { key, progression } = preview;
  const chordNames = progression.map((token) => getChord(key, token)).join(' – ');
  const label = `Sample session chart in ${key}: ${formatProgression(progression)}, which is ${chordNames}.`;

  return (
    <figure className={`chart-card ${className}`} aria-label={label}>
      <div className="chart-card-head" aria-hidden="true">
        <span className="chart-card-label">
          <Disc3 size={15} />
          Session chart
        </span>
        <span className="key-badge">Key of {key}</span>
      </div>

      <div className="chart-strip" aria-hidden="true">
        {progression.map((token, index) => {
          const info = DEGREE_INFO[token];
          return (
            <div
              className="chart-tile"
              key={`${token}-${index}`}
              style={{ '--tile-accent': info.color } as CSSProperties}
            >
              <span className="chart-tile-number">{token}</span>
              <span className="chart-tile-chord">{getChord(key, token)}</span>
            </div>
          );
        })}
      </div>

      <figcaption className="chart-card-foot">
        <span className="chart-card-chords">{chordNames}</span>
        <span className="chart-card-note">Numbers hold. The key can move.</span>
      </figcaption>
    </figure>
  );
}

export function degreeAccent(token: string): string {
  return isDegree(token) ? DEGREE_INFO[token].color : '#B9C3D4';
}
