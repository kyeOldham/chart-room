import type { ChartSpec } from '../data/curriculum';

interface ExerciseChartProps {
  chart: ChartSpec;
}

export function ExerciseChart({ chart }: ExerciseChartProps) {
  const isChords = chart.kind === 'chords';
  const spokenTokens = chart.tokens.map((token) => (token === '?' ? 'blank' : token)).join(', ');
  const label = `${isChords ? 'Chord chart' : 'Number chart'}, ${chart.label}: ${spokenTokens}.`;

  return (
    <div className={`chart-view chart-view--${chart.kind}`} role="img" aria-label={label}>
      <div className="chart-view-head" aria-hidden="true">
        <span className="chart-view-title">{isChords ? 'Chord chart' : 'Number chart'}</span>
        <span className="chart-view-key">{chart.label}</span>
      </div>
      <div className="chart-bars" aria-hidden="true">
        {chart.tokens.map((token, index) => (
          <div className={`chart-bar ${token === '?' ? 'is-blank' : ''}`} key={`${token}-${index}`}>
            <span className="chart-bar-index">{index + 1}</span>
            <span className="chart-bar-token">{token}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
