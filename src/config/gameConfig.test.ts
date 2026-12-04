import { describe, expect, it } from 'vitest';
import { gameConfig } from './gameConfig';
import type { Level } from '../core/types';

const levels: Level[] = ['starters', 'movers', 'flyers', 'adult'];

describe('gameConfig matches the approved design', () => {
  it('word length ranges per level', () => {
    expect(gameConfig.wordLength).toEqual({
      starters: [2, 5], movers: [3, 7], flyers: [4, 9], adult: [6, 14],
    });
  });

  it('wave sizes: starters 6/8/10, +2 per higher level', () => {
    expect(gameConfig.waveSizes.starters).toEqual([6, 8, 10]);
    expect(gameConfig.waveSizes.movers).toEqual([8, 10, 12]);
    expect(gameConfig.waveSizes.flyers).toEqual([10, 12, 14]);
    expect(gameConfig.waveSizes.adult).toEqual([12, 14, 16]);
  });

  it('min words per topic: 15/18/21/24', () => {
    expect(gameConfig.minWordsPerTopic).toEqual({ starters: 15, movers: 18, flyers: 21, adult: 24 });
  });

  it('max on-screen enemies: starters 4 .. adult 8, non-decreasing', () => {
    expect(gameConfig.maxOnScreen.starters).toBe(4);
    expect(gameConfig.maxOnScreen.adult).toBe(8);
    const v = levels.map((l) => gameConfig.maxOnScreen[l]);
    expect([...v].sort((a, b) => a - b)).toEqual(v);
  });

  it('adaptive difficulty thresholds', () => {
    expect(gameConfig.difficulty).toEqual({
      missesToSlow: 2, missWindowMs: 20_000, slowStep: 0.15, minMultiplier: 0.6,
      killsToSpeedUp: 8, speedUpStep: 0.05, maxMultiplier: 1.3,
    });
  });

  it('stars, lives, combo and power-ups', () => {
    expect(gameConfig.stars).toEqual({ twoStarAccuracy: 0.85, threeStarAccuracy: 0.95 });
    expect(gameConfig.lives).toBe(3);
    expect(gameConfig.powerUps).toEqual({ streakForPowerUp: 10, maxSlots: 3, freezeMs: 5000, freezeFactor: 0.5 });
    expect(gameConfig.comboMultipliers).toEqual([{ streak: 0, x: 1 }, { streak: 5, x: 2 }, { streak: 15, x: 3 }]);
  });

  it('boss: 3 health tiers, letter-bullet words 2-4 chars', () => {
    expect(gameConfig.boss.tiers).toBe(3);
    expect(gameConfig.boss.bulletWordLength).toEqual([2, 4]);
    expect(gameConfig.boss.maxBullets).toBe(3);
  });

  it('save key and topics per galaxy', () => {
    expect(gameConfig.saveKey).toBe('sugarstorm:v1');
    expect(gameConfig.planetsPerGalaxy).toBe(6);
  });
});
