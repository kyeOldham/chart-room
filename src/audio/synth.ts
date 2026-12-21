import { DEGREE_INFO, KEYS, type Degree, type KeyName, type Quality } from '../lib/theory';

export interface Voicing {
  bassMidi: number;
  notesMidi: number[];
}

export interface PlayOptions {
  onStep?: (index: number) => void;
  onDone?: () => void;
}

interface AudioContextConstructor {
  new (): AudioContext;
}

let context: AudioContext | null = null;
let masterGain: GainNode | null = null;
let activeStops: Array<() => void> = [];
let pendingTimers: number[] = [];
let muted = false;

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

const TRIAD_INTERVALS: Record<Quality, number[]> = {
  major: [0, 4, 7, 12],
  minor: [0, 3, 7, 12],
  diminished: [0, 3, 6, 12],
};

export function getChordVoicing(key: KeyName, token: Degree): Voicing {
  const rootMidi = 60 + KEYS[key].rootPc;
  const info = DEGREE_INFO[token];
  const root = rootMidi + info.semitone;
  return {
    notesMidi: TRIAD_INTERVALS[info.quality].map((interval) => root + interval),
    bassMidi: root - 12,
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (!context) {
    const maybeWindow = window as typeof window & { webkitAudioContext?: AudioContextConstructor };
    const ContextClass: AudioContextConstructor | undefined = window.AudioContext ?? maybeWindow.webkitAudioContext;
    if (!ContextClass) return null;

    try {
      context = new ContextClass();
      masterGain = context.createGain();
      masterGain.gain.value = 0.72;

      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 4200;
      lowpass.Q.value = 0.4;

      masterGain.connect(lowpass);
      lowpass.connect(context.destination);
    } catch {
      context = null;
      masterGain = null;
      return null;
    }
  }

  if (context.state === 'suspended') {
    void context.resume().catch(() => undefined);
  }

  return context;
}

export function stopAllAudio(): void {
  for (const timer of pendingTimers) {
    window.clearTimeout(timer);
  }
  pendingTimers = [];

  for (const stop of activeStops) {
    try {
      stop();
    } catch {
      // The oscillator may already have finished on its own.
    }
  }
  activeStops = [];
}

export function setAudioMuted(value: boolean): void {
  muted = value;
  if (value) stopAllAudio();
}

export function isAudioMuted(): boolean {
  return muted;
}

function scheduleVoice(
  ctx: AudioContext,
  destination: AudioNode,
  frequency: number,
  start: number,
  hold: number,
  peak: number,
  type: OscillatorType,
  role: 'bass' | 'chord',
): void {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);

  const attack = role === 'bass' ? 0.018 : 0.012;
  const decayTime = Math.min(0.3, hold * 0.45);
  const sustain = peak * (role === 'bass' ? 0.86 : 0.58);
  const releaseStart = Math.max(start + attack + decayTime, start + hold - 0.09);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0002), start + attack + decayTime);
  gain.gain.setValueAtTime(Math.max(sustain, 0.0002), releaseStart);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + hold + 0.1);

  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(start);
  oscillator.stop(start + hold + 0.14);

  activeStops.push(() => {
    try {
      oscillator.stop();
    } catch {
      // Already stopped.
    }
  });

  oscillator.onended = () => {
    try {
      oscillator.disconnect();
      gain.disconnect();
    } catch {
      // Already disconnected.
    }
  };
}

function scheduleChord(
  ctx: AudioContext,
  destination: AudioNode,
  key: KeyName,
  token: Degree,
  start: number,
  hold: number,
  volume: number,
): void {
  const voicing = getChordVoicing(key, token);

  scheduleVoice(
    ctx,
    destination,
    midiToFrequency(voicing.bassMidi),
    start,
    hold,
    0.12 * volume,
    'sine',
    'bass',
  );

  voicing.notesMidi.forEach((midi, index) => {
    const strum = index * 0.021;
    scheduleVoice(
      ctx,
      destination,
      midiToFrequency(midi),
      start + strum,
      Math.max(0.2, hold - strum),
      0.082 * volume,
      'triangle',
      'chord',
    );
  });
}

function stepDurationFor(length: number): number {
  if (length <= 1) return 1.45;
  if (length === 2) return 0.84;
  return 0.66;
}

/**
 * Schedules a chord progression with a warm electric-piano style synth.
 * Returns the length of the scheduled playback in seconds, or 0 when audio is unavailable or muted.
 */
export function playProgression(key: KeyName, progression: readonly Degree[], options: PlayOptions = {}): number {
  stopAllAudio();
  if (muted || progression.length === 0) return 0;

  const ctx = getAudioContext();
  if (!ctx || !masterGain) return 0;

  const now = ctx.currentTime + 0.07;
  const stepDuration = stepDurationFor(progression.length);
  const hold = stepDuration - 0.07;

  progression.forEach((token, index) => {
    const start = now + index * stepDuration;
    scheduleChord(ctx, masterGain as GainNode, key, token, start, hold, 1);

    const delay = Math.max(0, (start - ctx.currentTime) * 1000);
    pendingTimers.push(
      window.setTimeout(() => {
        options.onStep?.(index);
      }, delay),
    );
  });

  const totalMilliseconds = Math.max(0, (now + progression.length * stepDuration - ctx.currentTime) * 1000);
  pendingTimers.push(
    window.setTimeout(() => {
      options.onDone?.();
    }, totalMilliseconds + 70),
  );

  return totalMilliseconds / 1000;
}

export function playChord(key: KeyName, token: Degree, options: PlayOptions = {}): number {
  return playProgression(key, [token], options);
}
