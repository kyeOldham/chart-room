import { describe, expect, it } from 'vitest';
import { getChordVoicing, midiToFrequency } from './synth';

describe('synth voicings', () => {
  it('voices a major 1 chord with root, third, fifth, and octave', () => {
    expect(getChordVoicing('C', '1')).toEqual({
      bassMidi: 48,
      notesMidi: [60, 64, 67, 72],
    });
  });

  it('uses a minor third for minor chords', () => {
    expect(getChordVoicing('A', '6m')).toEqual({
      bassMidi: 66,
      notesMidi: [78, 81, 85, 90],
    });
  });

  it('transposes voicings with the key', () => {
    expect(getChordVoicing('Bb', '4')).toEqual({
      bassMidi: 63,
      notesMidi: [75, 79, 82, 87],
    });
  });

  it('uses a diminished triad for 7dim', () => {
    expect(getChordVoicing('C', '7dim').notesMidi).toEqual([71, 74, 77, 83]);
  });

  it('converts MIDI note numbers to concert pitch', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 5);
    expect(midiToFrequency(81)).toBeCloseTo(880, 5);
    expect(midiToFrequency(60)).toBeCloseTo(261.6256, 3);
  });
});
