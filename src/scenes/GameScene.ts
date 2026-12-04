import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import { TypingEngine, type TypingEvent } from '../core/TypingEngine';
import { Enemy } from '../game/Enemy';
import { Ship } from '../game/Ship';
import { fireBullet } from '../game/Bullet';

/** Thin slice (Task 3): hard-coded words; WordBank and waves arrive in Task 8. */
const SLICE_WORDS = ['cat', 'dog', 'fish', 'bird', 'apple', 'red', 'sun', 'book', 'milk', 'jump'];
const SPAWN_EVERY_MS = 1500;
const LEVEL = 'starters' as const;

export class GameScene extends Phaser.Scene {
  private engine!: TypingEngine;
  private enemies: Enemy[] = [];
  private ship!: Ship;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private livesText!: Phaser.GameObjects.Text;
  private overlay?: Phaser.GameObjects.Text;
  private lives = 0;
  private queue: string[] = [];
  private nextId = 0;
  private sinceSpawn = 0;
  private state: 'playing' | 'paused' | 'over' | 'won' = 'playing';

  constructor() {
    super('Game');
  }

  create(): void {
    const { width, height } = gameConfig;
    this.engine = new TypingEngine();
    this.enemies = [];
    this.lives = gameConfig.lives;
    this.queue = [...SLICE_WORDS];
    this.sinceSpawn = SPAWN_EVERY_MS;
    this.state = 'playing';
    this.overlay = undefined;

    if (!this.textures.exists('spark')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff).fillCircle(4, 4, 4).generateTexture('spark', 8, 8);
      g.destroy();
    }
    this.sparks = this.add.particles(0, 0, 'spark', {
      speed: { min: 80, max: 280 },
      lifespan: 600,
      scale: { start: 1.2, end: 0 },
      tint: [0xff8fd8, 0xffe066, 0x7ee8fa, 0xb8ff9f],
      emitting: false,
    });

    this.ship = new Ship(this, width / 2, height - 40);
    this.livesText = this.add.text(20, 16, '', { fontFamily: 'sans-serif', fontSize: '28px', color: '#ff8fd8' });
    this.renderLives();

    this.input.keyboard?.on('keydown', this.onKey, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.onBlur, this);
    this.game.events.on(Phaser.Core.Events.FOCUS, this.onFocus, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown', this.onKey, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.onBlur, this);
      this.game.events.off(Phaser.Core.Events.FOCUS, this.onFocus, this);
    });
  }

  update(_time: number, delta: number): void {
    if (this.state !== 'playing') return;

    this.sinceSpawn += delta;
    if (this.sinceSpawn >= SPAWN_EVERY_MS && this.queue.length > 0 && this.enemies.length < gameConfig.maxOnScreen[LEVEL]) {
      this.sinceSpawn = 0;
      this.spawn(this.queue.shift()!);
    }

    const dy = (gameConfig.baseFallSpeed[LEVEL] * delta) / 1000;
    for (const e of [...this.enemies]) {
      e.y += dy;
      if (e.y >= gameConfig.height - 70) this.enemyReachedBottom(e);
    }

    if (this.queue.length === 0 && this.enemies.length === 0) this.finish('won');
  }

  private spawn(word: string): void {
    const x = Phaser.Math.Between(90, gameConfig.width - 90);
    this.enemies.push(new Enemy(this, x, -30, `e${this.nextId++}`, word, this.time.now));
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key === ' ') e.preventDefault(); // no page scroll
    if (e.repeat) return;
    if (this.state === 'over' || this.state === 'won') {
      if (e.key === 'Enter') this.scene.restart();
      return;
    }
    if (this.state !== 'playing') return;
    if (e.key === 'Escape') {
      this.engine.cancel();
      this.enemies.forEach((en) => en.setTyped(0));
      return;
    }
    this.handle(this.engine.input(e.key, this.enemies.map((en) => en.toTarget())));
  }

  private handle(ev: TypingEvent): void {
    const target = this.enemies.find((en) => en.enemyId === ev.targetId);
    switch (ev.kind) {
      case 'lock':
      case 'hit':
        if (!target) return;
        // A lock may switch away from an enemy that had progress: reset the others.
        this.enemies.forEach((en) => en !== target && en.setTyped(0));
        target.setTyped(this.engine.locked?.typed ?? 0);
        this.shoot(target);
        return;
      case 'complete':
        if (!target) return;
        target.setTyped(target.word.length);
        this.enemies = this.enemies.filter((en) => en !== target);
        this.shoot(target, () => this.explode(target));
        return;
      case 'miss':
        if (target) this.shake(target);
        else this.cameras.main.shake(80, 0.003);
        return;
      case 'ignored':
        return;
    }
  }

  private shoot(target: Enemy, onHit?: () => void): void {
    this.ship.aimAt(target.x, target.y);
    fireBullet(this, this.ship, target, onHit);
  }

  private explode(target: Enemy): void {
    this.sparks.explode(24, target.x, target.y);
    target.destroy();
  }

  private shake(target: Enemy): void {
    this.tweens.add({ targets: target, x: target.x + 6, duration: 40, yoyo: true, repeat: 2 });
  }

  private enemyReachedBottom(e: Enemy): void {
    this.engine.release(e.enemyId);
    this.enemies = this.enemies.filter((en) => en !== e);
    this.cameras.main.shake(150, 0.008);
    e.destroy();
    this.lives -= 1;
    this.renderLives();
    if (this.lives <= 0) this.finish('over');
  }

  private finish(result: 'over' | 'won'): void {
    this.state = result;
    const msg = result === 'over' ? 'Thua rồi!\nNhấn Enter để chơi lại' : 'Thắng rồi!\nNhấn Enter để chơi lại';
    this.showOverlay(msg);
  }

  private onBlur(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.showOverlay('Tạm dừng\nBấm vào game để chơi tiếp');
  }

  private onFocus(): void {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.overlay?.destroy();
    this.overlay = undefined;
  }

  private showOverlay(msg: string): void {
    this.overlay?.destroy();
    this.overlay = this.add
      .text(gameConfig.width / 2, gameConfig.height / 2, msg, {
        fontFamily: 'sans-serif', fontSize: '48px', color: '#ffd1f0', align: 'center',
        backgroundColor: '#000000aa', padding: { x: 32, y: 24 },
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  private renderLives(): void {
    this.livesText.setText('❤ '.repeat(Math.max(0, this.lives)).trim() || '—');
  }
}
