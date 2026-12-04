import { gameConfig } from '../config/gameConfig';

export interface ScoreSummary {
  score: number;
  wpm: number;
  accuracy: number;
  stars: 0 | 1 | 2 | 3;
  maxStreak: number;
}

export class Scoring {
  private correctKeys = 0;
  private totalKeys = 0;
  private score = 0;
  private _streak = 0;
  private maxStreak = 0;
  private lifeLost = false;
  /** A wrong key since the last completed word: that word does not count toward the streak. */
  private wordDirty = false;

  onKey(correct: boolean): void {
    this.totalKeys++;
    if (correct) this.correctKeys++;
    else {
      this._streak = 0;
      this.wordDirty = true;
    }
  }

  onWordComplete(len: number): { points: number; earnedPowerUp: boolean } {
    if (this.wordDirty) this.wordDirty = false;
    else this._streak++;
    this.maxStreak = Math.max(this.maxStreak, this._streak);
    const points = len * 10 * this.multiplier;
    this.score += points;
    const earnedPowerUp = this._streak > 0 && this._streak % gameConfig.powerUps.streakForPowerUp === 0;
    return { points, earnedPowerUp };
  }

  onLifeLost(): void {
    this.lifeLost = true;
  }

  summary(elapsedMs: number, won: boolean): ScoreSummary {
    const accuracy = this.totalKeys === 0 ? 1 : this.correctKeys / this.totalKeys;
    const wpm =
      elapsedMs > 0
        ? Math.round((this.correctKeys / 5 / (elapsedMs / 60000)) * 10) / 10
        : 0;
    let stars: 0 | 1 | 2 | 3 = 1;
    if (!won) stars = 0;
    else if (accuracy >= gameConfig.stars.threeStarAccuracy && !this.lifeLost) stars = 3;
    else if (accuracy >= gameConfig.stars.twoStarAccuracy) stars = 2;
    return { score: this.score, wpm, accuracy, stars, maxStreak: this.maxStreak };
  }

  get streak(): number {
    return this._streak;
  }

  get multiplier(): number {
    let x = 1;
    for (const m of gameConfig.comboMultipliers) if (this._streak >= m.streak) x = m.x;
    return x;
  }
}
