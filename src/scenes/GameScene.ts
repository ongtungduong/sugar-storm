import Phaser from 'phaser';
import { FONT } from '../config/style';
import { gameConfig } from '../config/gameConfig';
import { bossPhrases, bulletWordPool } from '../core/bossPlan';
import { DifficultyDirector } from '../core/DifficultyDirector';
import { detectImeIssue } from '../core/inputGuard';
import { POWER_UP_KEYS, PowerUpInventory, randomPowerUp } from '../core/PowerUpInventory';
import { Scoring } from '../core/Scoring';
import { TypingEngine, type TypingEvent } from '../core/TypingEngine';
import type { Level, PowerUp, WordEntry } from '../core/types';
import { WordReview } from '../core/WordReview';
import { bank, speech, topics } from '../services';
import { addBackdrop } from '../game/Backdrop';
import { sfx } from '../game/Sfx';
import type { ResultData } from './ResultScene';
import { Boss } from '../game/Boss';
import { fireBullet } from '../game/Bullet';
import { Enemy } from '../game/Enemy';
import { Hud } from '../game/Hud';
import { PowerUpSlots } from '../game/PowerUpSlots';
import { Ship } from '../game/Ship';
import { WaveController } from '../game/WaveController';

const DEFAULT_TOPIC = 'starters-animals';

export interface GameSceneData {
  topicId?: string;
}

export class GameScene extends Phaser.Scene {
  private topicId = DEFAULT_TOPIC;
  private level: Level = 'starters';
  private engine!: TypingEngine;
  private scoring!: Scoring;
  private director!: DifficultyDirector;
  private waves!: WaveController;
  private boss?: Boss;
  private inventory!: PowerUpInventory;
  private slots!: PowerUpSlots;
  private freezeUntil = 0;
  private freezeTint!: Phaser.GameObjects.Rectangle;
  private entryOf = new Map<string, WordEntry>();
  private review = new WordReview();
  private hud!: Hud;
  private ship!: Ship;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private overlay?: Phaser.GameObjects.Text;
  private lives = 0;
  private startedAt = 0;
  private lastMultiplier = 1;
  private state: 'playing' | 'paused' | 'over' | 'won' = 'playing';

  constructor() {
    super('Game');
  }

  init(data: GameSceneData): void {
    const topic = topics.find((t) => t.id === data?.topicId) ?? topics.find((t) => t.id === DEFAULT_TOPIC)!;
    this.topicId = topic.id;
    this.level = topic.level;
  }

  create(): void {
    const { width, height } = gameConfig;
    addBackdrop(this, this.level);
    this.engine = new TypingEngine();
    this.scoring = new Scoring();
    this.director = new DifficultyDirector(this.level);
    this.lives = gameConfig.lives;
    this.state = 'playing';
    this.overlay = undefined;
    this.startedAt = this.time.now;
    this.lastMultiplier = this.director.speedMultiplier;
    this.entryOf = new Map(bank.forTopic(this.topicId).map((w) => [w.word, w]));
    this.review = new WordReview();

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
    this.hud = new Hud(this);
    this.inventory = new PowerUpInventory();
    this.slots = new PowerUpSlots(this);
    this.slots.update(this.inventory);
    this.freezeUntil = 0;
    this.freezeTint = this.add.rectangle(0, 0, width, height, 0x7ee8fa, 0.12).setOrigin(0).setDepth(3).setVisible(false);
    this.refreshHud();

    this.waves = new WaveController(this, this.level, this.topicId, bank, this.director, {
      onWaveStart: (i, total) => this.hud.banner(`Đợt ${i + 1}/${total}`),
      onEnemyBottom: (e) => this.enemyReachedBottom(e),
      onWavesComplete: () => this.events.emit('waves-complete'),
    });
    this.boss = undefined;
    this.events.once('waves-complete', () => this.startBoss());
    this.waves.start();

    // Raw DOM listener, not Phaser's keyboard plugin: the plugin replays earlier keys when
    // several arrive in one frame (fast typing), which turned correct letters into misses.
    const keyListener = (e: KeyboardEvent) => this.onKey(e);
    window.addEventListener('keydown', keyListener);
    this.game.events.on(Phaser.Core.Events.BLUR, this.onBlur, this);
    this.game.events.on(Phaser.Core.Events.FOCUS, this.onFocus, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', keyListener);
      this.game.events.off(Phaser.Core.Events.BLUR, this.onBlur, this);
      this.game.events.off(Phaser.Core.Events.FOCUS, this.onFocus, this);
    });
  }

  update(_time: number, delta: number): void {
    if (this.state !== 'playing') return;
    const frozen = this.time.now < this.freezeUntil;
    this.freezeTint.setVisible(frozen);
    const slow = frozen ? gameConfig.powerUps.freezeFactor : 1;
    this.waves.update(delta, slow);
    this.boss?.update(delta, slow);
  }

  /** Everything lockable: wave enemies, the boss phrase, and letter bullets. */
  private targets(): Enemy[] {
    return this.boss ? [...this.waves.enemies, ...this.boss.targets] : this.waves.enemies;
  }

  private startBoss(): void {
    const phrases = bossPhrases(bank.phrases(this.topicId), gameConfig.boss.tiers);
    if (phrases.length === 0) {
      this.finish('won'); // no phrases for this topic: the validator should prevent this
      return;
    }
    this.hud.banner('BOSS!');
    this.boss = new Boss(this, this.level, phrases, bulletWordPool(bank.forTopic(this.topicId), gameConfig.boss.bulletWordLength), this.director, {
      onBulletBottom: (b) => this.enemyReachedBottom(b),
      onTierLost: () => {
        sfx.play('bossHit');
        this.cameras.main.shake(200, 0.01);
      },
      onDefeated: (x, y) => {
        this.sparks.explode(120, x, y);
        this.finish('won');
      },
    });
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key === ' ') e.preventDefault(); // no page scroll
    if (e.repeat) return;
    if (this.state !== 'playing' || !this.scene.isActive()) return;
    if (detectImeIssue(e)) {
      // Altered keystrokes would read as typos: stop and explain instead of scoring them.
      this.scene.pause();
      this.scene.launch('ImeWarning', { returnTo: this.scene.key });
      return;
    }
    const powerUp = POWER_UP_KEYS[e.key];
    if (powerUp) {
      this.usePowerUp(powerUp);
      return;
    }
    if (e.key === 'Escape') {
      this.engine.cancel();
      this.targets().forEach((en) => en.setTyped(0));
      return;
    }
    this.handle(this.engine.input(e.key, this.targets().map((en) => en.toTarget())));
  }

  private handle(ev: TypingEvent): void {
    const enemies = this.targets();
    const target = enemies.find((en) => en.enemyId === ev.targetId);
    switch (ev.kind) {
      case 'lock':
      case 'hit':
        if (!target) return;
        this.scoring.onKey(true);
        // A lock may switch away from an enemy that had progress: reset the others.
        enemies.forEach((en) => en !== target && en.setTyped(0));
        target.setTyped(this.engine.locked?.typed ?? 0);
        this.shoot(target);
        break;
      case 'complete':
        if (!target) return;
        this.scoring.onKey(true);
        if (this.scoring.onWordComplete(target.word.length).earnedPowerUp) this.earnPowerUp();
        this.director.onKill();
        target.setTyped(target.word.length);
        this.revealWord(target);
        if (this.boss?.isBody(target)) {
          this.shoot(target, () => this.boss?.phraseCompleted(target));
        } else {
          this.track(target, 'hit');
          this.waves.remove(target);
          this.boss?.removeBullet(target);
          this.shoot(target, () => this.explode(target));
        }
        break;
      case 'miss':
        this.scoring.onKey(false);
        sfx.play('miss');
        if (target) this.track(target, 'typo');
        if (target) this.shake(target);
        else this.cameras.main.shake(80, 0.003);
        break;
      case 'ignored':
        return;
    }
    this.refreshHud();
  }

  /** Learning moment: show the Vietnamese meaning where the word died and say the word. */
  private revealWord(target: Enemy): void {
    speech.speak(target.word);
    const vi = this.entryOf.get(target.word)?.vi;
    if (!vi) return; // boss phrases have no stored meaning
    const t = this.add
      .text(target.x, target.y - 20, vi, {
        fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#b8ff9f',
        backgroundColor: '#00000088', padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(7);
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, delay: gameConfig.meaningPopupMs * 0.6, duration: gameConfig.meaningPopupMs * 0.4, onComplete: () => t.destroy() });
  }

  private earnPowerUp(): void {
    if (this.inventory.add(randomPowerUp())) {
      sfx.play('powerUp');
      this.slots.update(this.inventory);
      this.hud.banner('+1 vật phẩm!', 600);
    }
  }

  private usePowerUp(type: PowerUp): void {
    if (type === 'shield' && this.lives >= gameConfig.lives) {
      this.hud.banner('Mạng đã đầy', 600); // keep the shield for later
      return;
    }
    if (!this.inventory.use(type)) return;
    this.slots.update(this.inventory);
    switch (type) {
      case 'bomb': {
        this.engine.cancel(); // the locked enemy may be among those destroyed
        const hit = [...this.waves.clearAll(), ...(this.boss?.clearBullets() ?? [])];
        hit.forEach((en) => this.explode(en));
        this.boss?.chip();
        this.cameras.main.flash(200, 255, 220, 240);
        break;
      }
      case 'freeze':
        this.freezeUntil = this.time.now + gameConfig.powerUps.freezeMs;
        break;
      case 'shield':
        this.lives += 1;
        break;
    }
    this.refreshHud();
  }

  private shoot(target: Enemy, onHit?: () => void): void {
    this.ship.aimAt(target.x, target.y);
    sfx.play('shoot');
    fireBullet(this, this.ship, target, onHit);
  }

  private explode(target: Enemy): void {
    this.sparks.explode(24, target.x, target.y);
    sfx.play('explode');
    target.destroy();
  }

  /** Wobble by angle so it also shows on enemies whose x is driven by the formation. */
  private shake(target: Enemy): void {
    this.tweens.add({ targets: target, angle: 8, duration: 40, yoyo: true, repeat: 2, onComplete: () => target.setAngle(0) });
  }

  /** Boss phrases are not vocabulary entries, so only topic words are tracked. */
  private track(target: Enemy, outcome: 'hit' | 'typo' | 'missed'): void {
    const entry = this.entryOf.get(target.word);
    if (!entry || this.boss?.isBody(target)) return;
    this.review[outcome](entry);
  }

  private enemyReachedBottom(e: Enemy): void {
    this.track(e, 'missed');
    this.engine.release(e.enemyId);
    this.director.onMiss(this.time.now);
    this.scoring.onLifeLost();
    this.cameras.main.shake(150, 0.008);
    sfx.play('lifeLost');
    e.destroy();
    this.lives -= 1;
    this.refreshHud();
    if (this.lives <= 0) this.finish('over');
  }

  private refreshHud(): void {
    this.hud.update({ lives: this.lives, score: this.scoring.summary(1, true).score, streak: this.scoring.streak, multiplier: this.scoring.multiplier });
    if (import.meta.env.DEV && this.director.speedMultiplier !== this.lastMultiplier) {
      this.lastMultiplier = this.director.speedMultiplier;
      console.debug(`[difficulty] speedMultiplier=${this.lastMultiplier}`);
    }
  }

  private finish(result: 'over' | 'won'): void {
    if (this.state === 'over' || this.state === 'won') return;
    this.state = result;
    sfx.play(result === 'won' ? 'win' : 'lose');
    const s = this.scoring.summary(this.time.now - this.startedAt, result === 'won');
    this.events.emit(result === 'won' ? 'level-complete' : 'level-failed', s);
    this.showOverlay(result === 'over' ? 'Thua rồi!' : 'Thắng rồi! Đã hạ boss!');
    const data: ResultData = { topicId: this.topicId, level: this.level, won: result === 'won', summary: s, rows: this.review.rows() };
    this.time.delayedCall(1200, () => this.scene.start('Result', data));
  }

  private onBlur(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.tweens.pauseAll();
    this.time.paused = true;
    this.showOverlay('Tạm dừng\nBấm vào game để chơi tiếp');
  }

  private onFocus(): void {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.tweens.resumeAll();
    this.time.paused = false;
    this.overlay?.destroy();
    this.overlay = undefined;
  }

  private showOverlay(msg: string): void {
    this.overlay?.destroy();
    this.overlay = this.add
      .text(gameConfig.width / 2, gameConfig.height / 2, msg, {
        fontFamily: FONT, fontSize: '40px', color: '#ffd1f0', align: 'center',
        backgroundColor: '#000000aa', padding: { x: 32, y: 24 },
      })
      .setOrigin(0.5)
      .setDepth(10);
  }
}
