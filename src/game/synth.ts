/** Pure helpers for the synthesised audio (no Web Audio types). */

/** MIDI note number to frequency in Hz (A4 = 69 = 440 Hz). */
export function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

/** Start time (seconds) of 16th-note `step` for a pattern starting at `startTime`. */
export function stepTime(startTime: number, step: number, bpm: number): number {
  return startTime + (step * 15) / bpm;
}

export const MUSIC_BPM = 110;
export const MUSIC_STEPS = 16;

/** C major, 16 sixteenth-note steps; null = rest. MIDI notes. */
export const BASS_PATTERN: readonly (number | null)[] = [
  48, null, null, null, 55, null, null, null, 53, null, null, null, 55, null, 55, null,
];
export const MELODY_PATTERN: readonly (number | null)[] = [
  72, null, 76, null, 79, null, 76, null, 77, null, 74, null, 71, null, 74, null,
];
