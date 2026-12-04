/** Task 19 owns this file: sound effects and music synthesised with Web Audio (no audio files). */
export type SfxName = 'shoot' | 'explode' | 'miss' | 'lifeLost' | 'powerUp' | 'bossHit' | 'win' | 'lose';

export class Sfx {
  private enabled = true;

  setEnabled(b: boolean): void {
    this.enabled = b;
  }

  play(_name: SfxName): void {
    if (!this.enabled) return;
  }
}

export class Music {
  private enabled = true;

  setEnabled(b: boolean): void {
    this.enabled = b;
  }

  /** Called on the first user gesture (browsers block audio before one). Safe to call repeatedly. */
  start(): void {
    if (!this.enabled) return;
  }

  stop(): void {}
}

export const sfx = new Sfx();
export const music = new Music();
