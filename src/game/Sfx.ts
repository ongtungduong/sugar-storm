/** Task 19 owns this file: sound effects and music synthesised with Web Audio (no audio files). */
import { BASS_PATTERN, MELODY_PATTERN, MUSIC_BPM, MUSIC_STEPS, midiToFreq, stepTime } from './synth';

export type SfxName = 'shoot' | 'explode' | 'miss' | 'lifeLost' | 'powerUp' | 'bossHit' | 'win' | 'lose';

const SFX_GAIN = 0.25;
const MUSIC_GAIN = 0.08;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.1;

interface Audio {
  ctx: AudioContext;
  sfxBus: GainNode;
  musicBus: GainNode;
  noise: AudioBuffer;
}

let audio: Audio | null = null;
let failed = false;
let visibilityHooked = false;

function getAudio(): Audio | null {
  if (audio) return audio;
  if (failed) return null;
  try {
    const Ctor: typeof AudioContext | undefined =
      (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ??
      (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      failed = true;
      return null;
    }
    const ctx = new Ctor();
    const sfxBus = ctx.createGain();
    sfxBus.gain.value = SFX_GAIN;
    sfxBus.connect(ctx.destination);
    const musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_GAIN;
    musicBus.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 0.4);
    const noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    audio = { ctx, sfxBus, musicBus, noise };
    hookVisibility(ctx);
    return audio;
  } catch {
    failed = true;
    return null;
  }
}

function hookVisibility(ctx: AudioContext): void {
  if (visibilityHooked || typeof document === 'undefined') return;
  visibilityHooked = true;
  document.addEventListener('visibilitychange', () => {
    try {
      if (document.hidden) void ctx.suspend();
      else void ctx.resume();
    } catch {
      /* ignore */
    }
  });
}

function resume(a: Audio): void {
  try {
    if (a.ctx.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) void a.ctx.resume();
  } catch {
    /* ignore */
  }
}

function tone(
  a: Audio,
  dest: AudioNode,
  type: OscillatorType,
  freq: number,
  t: number,
  dur: number,
  vol: number,
  endFreq?: number,
): void {
  const osc = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== undefined) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(a: Audio, t: number, dur: number, vol: number, cutoff: number): void {
  const src = a.ctx.createBufferSource();
  src.buffer = a.noise;
  const filter = a.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(100, cutoff / 4), t + dur);
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(a.sfxBus);
  src.start(t);
  src.stop(t + dur + 0.02);
}

function arpeggio(a: Audio, notes: number[], t: number, gap: number, dur: number, type: OscillatorType, vol: number): void {
  notes.forEach((n, i) => tone(a, a.sfxBus, type, midiToFreq(n), t + i * gap, dur, vol));
}

function render(a: Audio, name: SfxName): void {
  const t = a.ctx.currentTime;
  switch (name) {
    case 'shoot':
      tone(a, a.sfxBus, 'sine', 1200, t, 0.045, 0.35, 1800);
      break;
    case 'explode':
      noiseBurst(a, t, 0.22, 0.9, 3500);
      tone(a, a.sfxBus, 'triangle', 300, t, 0.15, 0.3, 90);
      break;
    case 'miss':
      tone(a, a.sfxBus, 'triangle', 180, t, 0.16, 0.5, 110);
      break;
    case 'lifeLost':
      tone(a, a.sfxBus, 'triangle', midiToFreq(67), t, 0.18, 0.5);
      tone(a, a.sfxBus, 'triangle', midiToFreq(60), t + 0.2, 0.3, 0.5);
      break;
    case 'powerUp':
      arpeggio(a, [72, 76, 79, 84], t, 0.07, 0.12, 'square', 0.25);
      break;
    case 'bossHit':
      tone(a, a.sfxBus, 'sine', 140, t, 0.25, 0.9, 45);
      noiseBurst(a, t, 0.18, 0.5, 1800);
      break;
    case 'win':
      arpeggio(a, [60, 64, 67, 72, 76, 79], t, 0.11, 0.25, 'triangle', 0.5);
      [60, 64, 67, 72].forEach((n) => tone(a, a.sfxBus, 'triangle', midiToFreq(n), t + 0.7, 0.45, 0.3));
      break;
    case 'lose':
      arpeggio(a, [69, 67, 64, 60], t, 0.22, 0.3, 'triangle', 0.5);
      tone(a, a.sfxBus, 'triangle', midiToFreq(57), t + 0.88, 0.5, 0.5);
      break;
  }
}

export class Sfx {
  private enabled = true;

  setEnabled(b: boolean): void {
    this.enabled = b;
  }

  play(name: SfxName): void {
    if (!this.enabled) return;
    try {
      const a = getAudio();
      if (!a) return;
      resume(a);
      render(a, name);
    } catch {
      /* audio must never break the game */
    }
  }
}

export class Music {
  private enabled = true;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private voices: { osc: OscillatorNode; gain: GainNode }[] = [];

  setEnabled(b: boolean): void {
    this.enabled = b;
    if (!b) this.stop();
  }

  /** Called on the first user gesture (browsers block audio before one). Safe to call repeatedly. */
  start(): void {
    if (!this.enabled || this.timer !== null) return;
    try {
      const a = getAudio();
      if (!a) return;
      resume(a);
      this.step = 0;
      this.nextTime = a.ctx.currentTime + 0.05;
      this.timer = setInterval(() => this.tick(), LOOKAHEAD_MS);
      this.tick();
    } catch {
      this.stop();
    }
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const a = audio;
    if (!a) return;
    try {
      const now = a.ctx.currentTime;
      for (const v of this.voices) {
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setValueAtTime(v.gain.gain.value, now);
        v.gain.gain.linearRampToValueAtTime(0.0001, now + 0.03);
        v.osc.stop(now + 0.05);
      }
    } catch {
      /* ignore */
    }
    this.voices = [];
  }

  private tick(): void {
    const a = audio;
    if (!a || this.timer === null) return;
    try {
      const now = a.ctx.currentTime;
      if (this.nextTime < now) this.nextTime = now; // e.g. after a suspend
      const stepDur = 15 / MUSIC_BPM;
      while (this.nextTime < now + SCHEDULE_AHEAD) {
        this.scheduleStep(a, this.step, this.nextTime, stepDur);
        this.step = (this.step + 1) % MUSIC_STEPS;
        this.nextTime = stepTime(this.nextTime, 1, MUSIC_BPM);
      }
    } catch {
      this.stop();
    }
  }

  private scheduleStep(a: Audio, step: number, t: number, stepDur: number): void {
    const bass = BASS_PATTERN[step];
    const lead = MELODY_PATTERN[step];
    if (bass != null) this.note(a, 'triangle', midiToFreq(bass), t, stepDur * 3.5, 1);
    if (lead != null) this.note(a, 'square', midiToFreq(lead), t, stepDur * 1.8, 0.5);
  }

  private note(a: Audio, type: OscillatorType, freq: number, t: number, dur: number, vol: number): void {
    const osc = a.ctx.createOscillator();
    const g = a.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(a.musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    const voice = { osc, gain: g };
    this.voices.push(voice);
    osc.onended = () => {
      this.voices = this.voices.filter((v) => v !== voice);
    };
  }
}

export const sfx = new Sfx();
export const music = new Music();
