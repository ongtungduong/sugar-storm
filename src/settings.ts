import type { Settings } from './core/types';
import { music, sfx } from './game/Sfx';
import { speech } from './services';

/** Applies saved settings to every audio output; call at boot and after each change. */
export function applySettings(s: Settings): void {
  speech.setEnabled(s.voice);
  speech.setAccent(s.accent);
  sfx.setEnabled(s.sfx);
  music.setEnabled(s.music);
  if (!s.music) music.stop();
}
