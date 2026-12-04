import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import type { DifficultyDirector } from '../core/DifficultyDirector';
import type { Level } from '../core/types';
import type { WordBank } from '../core/WordBank';
import { ENEMY_TEXTURES } from '../assets/sprites';
import { Enemy } from './Enemy';
import { FORMATION_ORDER, formationPositions } from './formations';

type Mode = 'entering' | 'formation' | 'diving';

interface Slot {
  mode: Mode;
  slotX: number;
  diveStartX: number;
  diveT: number;
}

export interface WaveCallbacks {
  onWaveStart(index: number, total: number): void;
  onEnemyBottom(enemy: Enemy): void;
  onWavesComplete(): void;
}

const ENTRY_MS = 700;
const ENTRY_STAGGER_MS = 70;
const BOTTOM_Y = gameConfig.height - 70;

/**
 * Runs the three formation waves of a level: enemies fly into a formation, sway,
 * and break off one at a time to dive. Only divers can reach the bottom.
 */
export class WaveController {
  private readonly slots = new Map<Enemy, Slot>();
  private wave = -1;
  private sinceDive = 0;
  private elapsed = 0;
  private between = false;
  private nextId = 0;
  private done = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly level: Level,
    private readonly topicId: string,
    private readonly bank: WordBank,
    private readonly director: DifficultyDirector,
    private readonly cb: WaveCallbacks,
  ) {}

  start(): void {
    this.startWave(0);
  }

  get enemies(): Enemy[] {
    return [...this.slots.keys()];
  }

  /** Called when the player destroys an enemy. */
  remove(enemy: Enemy): void {
    this.slots.delete(enemy);
  }

  /** Bomb: removes every enemy of the current wave and returns them for the explosion. */
  clearAll(): Enemy[] {
    const all = [...this.slots.keys()];
    this.slots.clear();
    return all;
  }

  update(delta: number, slowFactor = 1): void {
    if (this.done) return;
    this.elapsed += delta;
    const sway = Math.sin(this.elapsed / 900) * gameConfig.formationSwayPx;
    const fall = (this.director.fallSpeed * slowFactor * delta) / 1000;

    let diving = 0;
    for (const [enemy, s] of this.slots) {
      if (s.mode === 'formation') enemy.x = s.slotX + sway;
      if (s.mode === 'diving') {
        diving++;
        s.diveT += delta;
        enemy.y += fall;
        enemy.x = s.diveStartX + Math.sin(s.diveT / 600) * 40;
        if (enemy.y >= BOTTOM_Y) {
          this.slots.delete(enemy);
          this.cb.onEnemyBottom(enemy);
        }
      }
    }

    this.sinceDive += delta * slowFactor;
    if (this.sinceDive >= gameConfig.diveIntervalMs[this.level] && diving < gameConfig.maxOnScreen[this.level]) {
      const waiting = [...this.slots].filter(([, s]) => s.mode === 'formation');
      if (waiting.length > 0) {
        this.sinceDive = 0;
        const [enemy, s] = waiting[Math.floor(Math.random() * waiting.length)];
        s.mode = 'diving';
        s.diveStartX = enemy.x;
      }
    }

    if (this.slots.size === 0 && !this.between) this.waveCleared();
  }

  private startWave(index: number): void {
    this.wave = index;
    this.between = false;
    this.sinceDive = 0;
    const size = gameConfig.waveSizes[this.level][index];
    const words = this.bank.pickWave(this.topicId, size, new Set());
    const slots = formationPositions(FORMATION_ORDER[index], words.length, gameConfig.width);
    this.cb.onWaveStart(index, FORMATION_ORDER.length);

    words.forEach((w, i) => {
      const p = slots[i];
      const texture = Phaser.Utils.Array.GetRandom(ENEMY_TEXTURES) as string;
      const enemy = new Enemy(this.scene, p.x, -40, `e${this.nextId++}`, w.word, this.scene.time.now + i, { texture });
      const slot: Slot = { mode: 'entering', slotX: p.x, diveStartX: p.x, diveT: 0 };
      this.slots.set(enemy, slot);
      this.scene.tweens.add({
        targets: enemy,
        y: p.y,
        duration: ENTRY_MS,
        delay: i * ENTRY_STAGGER_MS,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (this.slots.get(enemy) === slot) slot.mode = 'formation';
        },
      });
    });
  }

  private waveCleared(): void {
    this.between = true;
    if (this.wave + 1 >= FORMATION_ORDER.length) {
      this.done = true;
      this.cb.onWavesComplete();
      return;
    }
    this.scene.time.delayedCall(gameConfig.waveBreakMs, () => this.startWave(this.wave + 1));
  }
}
