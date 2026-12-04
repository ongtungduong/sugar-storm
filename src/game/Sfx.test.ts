import { describe, expect, it } from 'vitest';
import { Music, Sfx, type SfxName } from './Sfx';

const NAMES: SfxName[] = ['shoot', 'explode', 'miss', 'lifeLost', 'powerUp', 'bossHit', 'win', 'lose'];

describe('Sfx/Music without AudioContext', () => {
  it('never throws', () => {
    const s = new Sfx();
    const m = new Music();
    expect(() => {
      for (const n of NAMES) s.play(n);
      s.setEnabled(false);
      for (const n of NAMES) s.play(n);
      s.setEnabled(true);
      m.start();
      m.start();
      m.stop();
      m.setEnabled(false);
      m.start();
      m.setEnabled(true);
      m.start();
      m.stop();
      m.stop();
    }).not.toThrow();
  });
});
