import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import type { DifficultyDirector } from '../core/DifficultyDirector';
import type { Level } from '../core/types';
import { Enemy } from './Enemy';

export interface BossCallbacks {
  onBulletBottom(bullet: Enemy): void;
  onTierLost(tiersLeft: number): void;
  onDefeated(x: number, y: number): void;
}

const BOSS_Y = 150;
const ENTRY_MS = 1200;
const BAR_WIDTH = 240;
const BOTTOM_Y = gameConfig.height - 70;

/**
 * Giant-cake boss (one cake per galaxy, `boss-<level>` texture): carries one phrase per health tier
 * and fires short-word letter bullets that cost a life if they reach the bottom.
 */
export class Boss {
  private body?: Enemy;
  private readonly bullets = new Set<Enemy>();
  private readonly hpBar: Phaser.GameObjects.Rectangle;
  private readonly hpBack: Phaser.GameObjects.Rectangle;
  private tier = 0;
  /** Bomb hits on the current tier; three of them cost the tier (spec: boss loses 1/3 tier per bomb). */
  private chips = 0;
  private entered = false;
  private sinceFire = 0;
  private elapsed = 0;
  private nextId = 0;
  private x = gameConfig.width / 2;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly level: Level,
    private readonly phrases: string[],
    private readonly bulletWords: string[],
    private readonly director: DifficultyDirector,
    private readonly cb: BossCallbacks,
  ) {
    this.hpBack = scene.add.rectangle(this.x, BOSS_Y - 92, BAR_WIDTH, 12, 0x000000, 0.5).setDepth(4);
    this.hpBar = scene.add.rectangle(this.x - BAR_WIDTH / 2, BOSS_Y - 92, BAR_WIDTH, 12, 0xff5fa2).setOrigin(0, 0.5).setDepth(4);
    this.hpBack.setAlpha(0);
    this.hpBar.setAlpha(0);
    this.spawnBody(-120);
    scene.tweens.add({
      targets: this.body,
      y: BOSS_Y,
      duration: ENTRY_MS,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.entered = true;
        this.hpBack.setAlpha(1);
        this.hpBar.setAlpha(1);
      },
    });
  }

  /** Everything the player can lock onto right now. */
  get targets(): Enemy[] {
    const list = [...this.bullets];
    if (this.body && this.entered) list.push(this.body);
    return list;
  }

  isBody(e: Enemy): boolean {
    return e === this.body;
  }

  /**
   * The phrase on `body` was finished (typed or bombed): lose one tier, then next phrase or defeat.
   * Ignored if `body` is no longer the current phrase, so a late bullet cannot cost a second tier.
   */
  phraseCompleted(body: Enemy | undefined = this.body): void {
    if (!body || body !== this.body) return;
    const old = this.body;
    this.body = undefined;
    old?.destroy();
    this.tier += 1;
    this.chips = 0;
    const left = this.phrases.length - this.tier;
    this.renderHp();
    this.cb.onTierLost(left);
    if (left <= 0) {
      this.bullets.forEach((b) => b.destroy());
      this.bullets.clear();
      this.hpBack.destroy();
      this.hpBar.destroy();
      this.cb.onDefeated(this.x, BOSS_Y);
      return;
    }
    this.spawnBody(BOSS_Y);
    this.scene.tweens.add({ targets: this.body, scale: { from: 1.25, to: 1 }, duration: 300 });
  }

  /** Bomb: take a third of a tier; the third bomb on one tier finishes that tier. */
  chip(): void {
    if (!this.entered || !this.body) return;
    this.chips += 1;
    if (this.chips >= 3) {
      this.phraseCompleted();
      return;
    }
    this.renderHp();
  }

  /** Bomb: removes every letter bullet and returns them for the explosion. */
  clearBullets(): Enemy[] {
    const all = [...this.bullets];
    this.bullets.clear();
    return all;
  }

  removeBullet(b: Enemy): void {
    this.bullets.delete(b);
  }

  update(delta: number, slowFactor = 1): void {
    this.elapsed += delta;
    if (!this.entered || !this.body) return;

    this.x = gameConfig.width / 2 + Math.sin(this.elapsed / 1500) * 220;
    this.body.x = this.x;
    this.hpBack.x = this.x;
    this.hpBar.x = this.x - BAR_WIDTH / 2;

    this.sinceFire += delta * slowFactor;
    if (this.sinceFire >= gameConfig.boss.fireIntervalMs[this.level] && this.bullets.size < gameConfig.boss.maxBullets && this.bulletWords.length > 0) {
      this.sinceFire = 0;
      this.fire();
    }

    const fall = (this.director.fallSpeed * slowFactor * delta) / 1000;
    for (const b of [...this.bullets]) {
      b.y += fall;
      if (b.y >= BOTTOM_Y) {
        this.bullets.delete(b);
        this.cb.onBulletBottom(b);
      }
    }
  }

  private renderHp(): void {
    const left = this.phrases.length - this.tier - this.chips / 3;
    this.hpBar.width = Math.max(0, (BAR_WIDTH * left) / this.phrases.length);
  }

  private spawnBody(y: number): void {
    const phrase = this.phrases[this.tier];
    this.body = new Enemy(this.scene, this.x, y, `boss-${this.tier}`, phrase, this.scene.time.now, {
      radius: 64,
      color: 0xff8fd8,
      fontSize: 30,
      texture: `boss-${this.level}`,
    });
  }

  private fire(): void {
    const word = this.bulletWords[Math.floor(Math.random() * this.bulletWords.length)];
    const b = new Enemy(this.scene, this.x + Phaser.Math.Between(-60, 60), BOSS_Y + 70, `bullet-${this.nextId++}`, word, this.scene.time.now, {
      radius: 14,
      color: 0xffe066,
      fontSize: 24,
    });
    this.bullets.add(b);
  }
}
