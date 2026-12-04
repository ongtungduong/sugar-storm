import type { Level } from '../core/types';

type PerLevel<T> = Record<Level, T>;

/** Every tunable number lives here (spec: Design; plan: Global constraints). */
export const gameConfig = {
  width: 1280,
  height: 720,
  saveKey: 'sugarstorm:v1',
  planetsPerGalaxy: 6,
  lives: 3,

  wordLength: {
    starters: [2, 5],
    movers: [3, 7],
    flyers: [4, 9],
    adult: [6, 14],
  } as PerLevel<[number, number]>,

  waveSizes: {
    starters: [6, 8, 10],
    movers: [8, 10, 12],
    flyers: [10, 12, 14],
    adult: [12, 14, 16],
  } as PerLevel<[number, number, number]>,

  /** Minimum words per topic, about 1.5x the largest wave; waves may repeat words (plan Decisions, approved 2026-12-04). */
  minWordsPerTopic: { starters: 15, movers: 18, flyers: 21, adult: 24 } as PerLevel<number>,

  maxOnScreen: { starters: 4, movers: 5, flyers: 6, adult: 8 } as PerLevel<number>,

  /** Base fall speed in px/s before the difficulty multiplier (my call, tune after playtest). */
  baseFallSpeed: { starters: 40, movers: 50, flyers: 60, adult: 70 } as PerLevel<number>,

  /** How often a formation enemy breaks off and dives, in ms (my call, tune after playtest). */
  diveIntervalMs: { starters: 2600, movers: 2200, flyers: 1900, adult: 1600 } as PerLevel<number>,
  waveBreakMs: 1500,
  formationSwayPx: 30,

  difficulty: {
    missesToSlow: 2,
    missWindowMs: 20_000,
    slowStep: 0.15,
    minMultiplier: 0.6,
    killsToSpeedUp: 8,
    speedUpStep: 0.05,
    maxMultiplier: 1.3,
  },

  stars: { twoStarAccuracy: 0.85, threeStarAccuracy: 0.95 },

  comboMultipliers: [
    { streak: 0, x: 1 },
    { streak: 5, x: 2 },
    { streak: 15, x: 3 },
  ],

  powerUps: { streakForPowerUp: 10, maxSlots: 3, freezeMs: 5000, freezeFactor: 0.5 },

  boss: {
    tiers: 3,
    bulletWordLength: [2, 4] as [number, number],
    /** Time between letter bullets, ms (my call, tune after playtest). */
    fireIntervalMs: { starters: 4500, movers: 4000, flyers: 3500, adult: 3000 } as PerLevel<number>,
    maxBullets: 3,
  },

  meaningPopupMs: 1500,
} as const;
