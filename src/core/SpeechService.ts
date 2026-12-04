import type { Accent } from './types';

/** The parts of window.speechSynthesis we use, so tests can pass a fake. */
export type SynthLike = {
  speaking: boolean;
  getVoices(): SpeechSynthesisVoice[];
  speak(u: UtteranceLike): void;
};

export type UtteranceLike = { text: string; lang: string; voice: SpeechSynthesisVoice | null };

function browserSynth(): SynthLike | undefined {
  try {
    return typeof speechSynthesis === 'undefined' ? undefined : (speechSynthesis as unknown as SynthLike);
  } catch {
    return undefined;
  }
}

function browserUtterance(text: string): UtteranceLike {
  return new SpeechSynthesisUtterance(text) as unknown as UtteranceLike;
}

/** Reads words aloud with the browser's built-in English voice; never queues behind itself. */
export class SpeechService {
  private accent: Accent = 'en-US';
  private enabled = true;

  constructor(
    private readonly synth: SynthLike | undefined = browserSynth(),
    private readonly makeUtterance: (text: string) => UtteranceLike = browserUtterance,
  ) {}

  /** Voices load asynchronously in some browsers, so this is re-checked on every call. */
  get available(): boolean {
    return this.englishVoices().length > 0;
  }

  setAccent(a: Accent): void {
    this.accent = a;
  }

  setEnabled(b: boolean): void {
    this.enabled = b;
  }

  /** Returns true if it started speaking; false when off, unavailable, or already speaking. */
  speak(text: string): boolean {
    if (!this.enabled || !this.synth || this.synth.speaking) return false;
    const voices = this.englishVoices();
    if (voices.length === 0) return false;
    const u = this.makeUtterance(text);
    u.lang = this.accent;
    u.voice = voices.find((v) => v.lang.replace('_', '-') === this.accent) ?? voices[0];
    this.synth.speak(u);
    return true;
  }

  private englishVoices(): SpeechSynthesisVoice[] {
    try {
      return this.synth?.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en')) ?? [];
    } catch {
      return [];
    }
  }
}
