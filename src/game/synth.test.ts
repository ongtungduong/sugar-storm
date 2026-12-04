import { describe, expect, it } from 'vitest';
import { BASS_PATTERN, MELODY_PATTERN, MUSIC_BPM, midiToFreq, stepTime } from './synth';

describe('midiToFreq', () => {
  it('maps reference pitches', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 6);
    expect(midiToFreq(81)).toBeCloseTo(880, 6);
    expect(midiToFreq(57)).toBeCloseTo(220, 6);
    expect(midiToFreq(60)).toBeCloseTo(261.6256, 3);
  });
});

describe('stepTime', () => {
  it('spaces 16th notes by 15/bpm seconds', () => {
    expect(stepTime(1, 0, 120)).toBeCloseTo(1, 9);
    expect(stepTime(1, 4, 120)).toBeCloseTo(1.5, 9);
    expect(stepTime(0, 16, 60)).toBeCloseTo(4, 9);
  });
});

describe('music pattern', () => {
  it('has 16 steps and ~110 bpm', () => {
    expect(BASS_PATTERN).toHaveLength(16);
    expect(MELODY_PATTERN).toHaveLength(16);
    expect(MUSIC_BPM).toBe(110);
  });
  it('uses sane MIDI notes', () => {
    for (const n of [...BASS_PATTERN, ...MELODY_PATTERN]) {
      if (n === null) continue;
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(24);
      expect(n).toBeLessThanOrEqual(96);
    }
    expect(MELODY_PATTERN.some((n) => n !== null)).toBe(true);
    expect(BASS_PATTERN.some((n) => n !== null)).toBe(true);
  });
});
