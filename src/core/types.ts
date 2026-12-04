export type Level = 'starters' | 'movers' | 'flyers' | 'adult';

export const LEVELS: readonly Level[] = ['starters', 'movers', 'flyers', 'adult'];

export interface WordEntry {
  id: string;
  word: string;
  vi: string;
  pos: string;
  level: Level;
  topic: string;
}

export interface Topic {
  id: string;
  level: Level;
  nameVi: string;
  phrases: string[];
}

/** Anything the player can lock onto and type: enemy, boss phrase, letter bullet. */
export interface Target {
  id: string;
  text: string;
  y: number;
  spawnedAt: number;
}

export type PowerUp = 'bomb' | 'freeze' | 'shield';

export type Accent = 'en-US' | 'en-GB';

export interface Settings {
  voice: boolean;
  music: boolean;
  sfx: boolean;
  accent: Accent;
}

export interface SaveData {
  schemaVersion: 1;
  unlocked: Record<Level, string[]>;
  stars: Record<string, 1 | 2 | 3>;
  bestScores: Record<string, number>;
  settings: Settings;
  wordStats: Record<string, { hit: number; miss: number }>;
}
