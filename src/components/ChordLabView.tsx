import { useEffect, useState, type CSSProperties } from 'react';
import { Lightbulb, Music2, Play, Trash2, Undo2, VolumeX, X } from 'lucide-react';
import { playChord, playProgression, stopAllAudio } from '../audio/synth';
import {
  DEGREES,
  DEGREE_INFO,
  formatProgression,
  getChord,
  KEY_NAMES,
  progressionToChords,
  qualityLabel,
  type Degree,
  type KeyName,
  type Progression,
} from '../lib/theory';

interface ChordLabViewProps {
  muted: boolean;
}

const PRESETS: Progression[] = [
  ['1', '4', '5', '1'],
  ['1', '5', '6m', '4'],
  ['1', '6m', '4', '5'],
  ['1', '4', '1', '5'],
];

const DEFAULT_SEQUENCE: Progression = ['1', '5', '6m', '4'];

export function ChordLabView({ muted }: ChordLabViewProps) {
  const [key, setKey] = useState<KeyName>('G');
  const [sequence, setSequence] = useState<Progression>(DEFAULT_SEQUENCE);
  const [lastPlayed, setLastPlayed] = useState<Degree | null>(null);
  const [playingPad, setPlayingPad] = useState<Degree | null>(null);
  const [playingStep, setPlayingStep] = useState<number | null>(null);

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  useEffect(() => {
    if (muted) {
      setPlayingPad(null);
      setPlayingStep(null);
    }
  }, [muted]);

  const stopPlayback = () => {
    stopAllAudio();
    setPlayingPad(null);
    setPlayingStep(null);
  };

  const handleKeyChange = (nextKey: KeyName) => {
    stopPlayback();
    setKey(nextKey);
    setLastPlayed(null);
  };

  const handlePad = (token: Degree) => {
    stopPlayback();
    setSequence((current) => [...current, token]);
    setLastPlayed(token);

    const duration = playChord(key, token, {
      onDone: () => {
        setPlayingPad((current) => (current === token ? null : current));
      },
    });
    setPlayingPad(duration > 0 ? token : null);
  };

  const playSequence = (target: Progression) => {
    if (target.length === 0) return;
    stopPlayback();
    if (muted) return;

    const duration = playProgression(key, target, {
      onStep: (index) => {
        const token = target[index];
        setPlayingStep(index);
        setLastPlayed(token);
      },
      onDone: () => {
        setPlayingStep(null);
      },
    });
    if (duration > 0) setPlayingStep(0);
  };

  const handlePreset = (preset: Progression) => {
    const next = [...preset];
    setSequence(next);
    setLastPlayed(null);
    playSequence(next);
  };

  const handleRemove = (index: number) => {
    stopPlayback();
    setSequence((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setLastPlayed(null);
  };

  const handleUndo = () => {
    stopPlayback();
    setSequence((current) => current.slice(0, -1));
    setLastPlayed(null);
  };

  const handleClear = () => {
    stopPlayback();
    setSequence([]);
    setLastPlayed(null);
  };

  const loadedPreset = sequence.join('|');
  const lastPlayedInfo = lastPlayed ? DEGREE_INFO[lastPlayed] : null;
  const readout = muted
    ? 'Sound is off. Unmute up top to hear the chords.'
    : lastPlayed && lastPlayedInfo
      ? `Now hearing: ${lastPlayed} in ${key} — ${getChord(key, lastPlayed)} (${qualityLabel(lastPlayedInfo.quality)})`
      : 'Tap a pad or play your tape.';

  return (
    <div className="view lab-view">
      <section className="sheet lab-board-panel" aria-labelledby="board-heading">
        <div className="lab-board-head">
          <div className="lab-key-group">
            <h3 id="board-heading">Pick a key</h3>
            <div className="key-picker" role="group" aria-label="Choose a key">
              {KEY_NAMES.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`key-pill ${key === name ? 'is-active' : ''}`}
                  onClick={() => handleKeyChange(name)}
                  aria-pressed={key === name}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className={`lab-readout ${lastPlayed && !muted ? 'is-active' : ''}`} role="status" aria-live="polite">
            {muted && <VolumeX size={16} aria-hidden="true" />}
            <span>{readout}</span>
          </div>
        </div>

        <div className="pads" role="group" aria-label={`Chords in the key of ${key}`}>
          {DEGREES.map((token) => {
            const info = DEGREE_INFO[token];
            const chord = getChord(key, token);
            const active = playingPad === token;
            return (
              <button
                key={token}
                type="button"
                className={`pad ${active ? 'is-playing' : ''}`}
                style={{ '--pad-color': info.color } as CSSProperties}
                onClick={() => handlePad(token)}
                aria-label={`Play ${info.spoken} chord. ${chord} ${qualityLabel(info.quality)} in the key of ${key}.`}
              >
                <span className="pad-top">
                  <span className="pad-degree">
                    {info.number}
                    {info.suffix && <span className="pad-suffix">{info.suffix}</span>}
                  </span>
                  {active && <span className="pad-live" aria-hidden="true" />}
                </span>
                <span className="pad-bottom">
                  <span className="pad-chord">{chord}</span>
                  <span className="pad-quality">{qualityLabel(info.quality)}</span>
                </span>
              </button>
            );
          })}

          <div className="pad-hint-block" aria-hidden="true">
            <Lightbulb size={16} />
            <span>Odd one out. 7dim is diminished and rarely used.</span>
          </div>
        </div>

        <p className="lab-tip">
          <Lightbulb size={16} aria-hidden="true" />
          Tap a pad to hear the chord and drop it onto your tape. Change the key and the numbers stay put.
        </p>
      </section>

      <div className="lab-lower">
        <section className="lab-tape-panel" aria-labelledby="tape-heading">
          <div className="tape-head">
            <h3 id="tape-heading">Your tape</h3>
            <span className="tape-count">
              {sequence.length} {sequence.length === 1 ? 'bar' : 'bars'}
            </span>
          </div>

          <div className={`tape-sequence ${sequence.length === 0 ? 'is-empty' : ''}`} aria-label="Current progression">
            {sequence.length === 0 ? (
              <div className="tape-empty">
                <Music2 size={22} aria-hidden="true" />
                <span>Your tape is empty. Tap a pad above or load a classic on the right.</span>
              </div>
            ) : (
              sequence.map((token, index) => {
                const info = DEGREE_INFO[token];
                const chord = getChord(key, token);
                const active = playingStep === index;
                return (
                  <div
                    key={`${index}-${token}`}
                    className={`tape-chip ${active ? 'is-playing' : ''}`}
                    style={{ '--chip-color': info.color } as CSSProperties}
                  >
                    <span className="tape-chip-main">
                      <span className="tape-chip-number">{token}</span>
                      <span className="tape-chip-chord">{chord}</span>
                    </span>
                    <button
                      type="button"
                      className="tape-chip-remove"
                      onClick={() => handleRemove(index)}
                      aria-label={`Remove bar ${index + 1}, ${token}, ${chord}`}
                      title="Remove this bar"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="tape-controls">
            <button
              type="button"
              className="btn btn-primary tape-play"
              onClick={() => playSequence(sequence)}
              disabled={sequence.length === 0 || muted}
            >
              <Play size={17} fill="currentColor" aria-hidden="true" />
              Play tape
            </button>
            <button
              type="button"
              className="tape-icon-btn"
              onClick={handleUndo}
              disabled={sequence.length === 0}
              aria-label="Undo last bar"
              title="Undo last bar"
            >
              <Undo2 size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="tape-icon-btn"
              onClick={handleClear}
              disabled={sequence.length === 0}
              aria-label="Clear tape"
              title="Clear tape"
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
          <p className="tape-tip">Each pad you tap adds one bar. Undo takes the last bar back; Clear wipes the tape.</p>
        </section>

        <section className="sheet presets-panel" aria-labelledby="presets-heading">
          <div className="section-head">
            <h3 id="presets-heading">Load a classic</h3>
          </div>
          <p className="presets-sub">One tap replaces your tape and plays the loop in {key}.</p>
          <div className="preset-list">
            {PRESETS.map((preset) => {
              const chords = progressionToChords(key, preset);
              const loaded = loadedPreset === preset.join('|');
              return (
                <button
                  key={preset.join('-')}
                  type="button"
                  className={`preset-btn ${loaded ? 'is-loaded' : ''}`}
                  onClick={() => handlePreset(preset)}
                  aria-label={`Load and play ${formatProgression(preset)} in ${key}: ${chords.join(', ')}`}
                >
                  <span className="preset-text">
                    <span className="preset-nums">{formatProgression(preset)}</span>
                    <span className="preset-chords">{chords.join(' – ')}</span>
                  </span>
                  <span className="preset-play" aria-hidden="true">
                    <Play size={14} fill="currentColor" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
