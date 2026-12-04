import { gameConfig } from '../config/gameConfig';
import type { Level } from './types';

const round2 = (n: number): number => Math.round(n * 100) / 100;

export class DifficultyDirector {
  private multiplier = 1;
  private misses: number[] = [];
  private killStreak = 0;

  constructor(private readonly level: Level) {}

  onMiss(nowMs: number): void {
    const d = gameConfig.difficulty;
    this.killStreak = 0;
    this.misses.push(nowMs);
    this.misses = this.misses.filter((t) => nowMs - t <= d.missWindowMs);
    if (this.misses.length >= d.missesToSlow) {
      this.multiplier = round2(Math.max(d.minMultiplier, this.multiplier - d.slowStep));
      this.misses = [];
    }
  }

  onKill(): void {
    const d = gameConfig.difficulty;
    this.killStreak += 1;
    if (this.killStreak >= d.killsToSpeedUp) {
      this.multiplier = round2(Math.min(d.maxMultiplier, this.multiplier + d.speedUpStep));
      this.killStreak = 0;
    }
  }

  get speedMultiplier(): number {
    return this.multiplier;
  }

  get fallSpeed(): number {
    return gameConfig.baseFallSpeed[this.level] * this.multiplier;
  }
}
