import { describe, expect, it } from 'vitest';
import { SpeechService, type SynthLike, type UtteranceLike } from './SpeechService';

function fakeSynth(langs: string[]) {
  const spoken: UtteranceLike[] = [];
  const synth: SynthLike & { spoken: UtteranceLike[] } = {
    speaking: false,
    spoken,
    getVoices: () => langs.map((lang) => ({ lang, name: `v-${lang}` }) as SpeechSynthesisVoice),
    speak: (u) => {
      spoken.push(u);
    },
  };
  return synth;
}
const make = (text: string): UtteranceLike => ({ text, lang: '', voice: null });

describe('SpeechService', () => {
  it('speaks with an English voice matching the accent', () => {
    const synth = fakeSynth(['vi-VN', 'en-US', 'en-GB']);
    const s = new SpeechService(synth, make);
    s.setAccent('en-GB');
    expect(s.speak('cat')).toBe(true);
    expect(synth.spoken[0]).toMatchObject({ text: 'cat', lang: 'en-GB' });
    expect(synth.spoken[0].voice?.lang).toBe('en-GB');
  });

  it('falls back to any English voice when the accent is missing', () => {
    const synth = fakeSynth(['en-AU']);
    const s = new SpeechService(synth, make);
    s.speak('dog');
    expect(synth.spoken[0].voice?.lang).toBe('en-AU');
  });

  it('skips (does not queue) while already speaking', () => {
    const synth = fakeSynth(['en-US']);
    const s = new SpeechService(synth, make);
    synth.speaking = true;
    expect(s.speak('cat')).toBe(false);
    expect(synth.spoken).toHaveLength(0);
  });

  it('is unavailable without an English voice or without speech support', () => {
    expect(new SpeechService(fakeSynth(['vi-VN']), make).available).toBe(false);
    expect(new SpeechService(fakeSynth(['vi-VN']), make).speak('x')).toBe(false);
    expect(new SpeechService(undefined, make).available).toBe(false);
    expect(new SpeechService(undefined, make).speak('x')).toBe(false);
  });

  it('does not speak when disabled', () => {
    const synth = fakeSynth(['en-US']);
    const s = new SpeechService(synth, make);
    s.setEnabled(false);
    expect(s.speak('cat')).toBe(false);
    expect(synth.spoken).toHaveLength(0);
  });
});
