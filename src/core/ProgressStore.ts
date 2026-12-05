import { gameConfig } from '../config/gameConfig';
import { LEVELS, type Level, type SaveData, type Settings } from './types';

export type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): KV | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined; // access itself can throw when storage is blocked
  }
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export class ProgressStore {
  /** Fallback used only when storage access throws (e.g. private mode). */
  private memory: SaveData | null = null;

  constructor(
    private planetOrder: Record<Level, string[]>,
    private storage: KV | undefined = defaultStorage(),
  ) {}

  private defaults(): SaveData {
    const unlocked = {} as Record<Level, string[]>;
    for (const l of LEVELS) {
      const first = this.planetOrder[l]?.[0];
      unlocked[l] = first === undefined ? [] : [first];
    }
    return {
      schemaVersion: 1,
      unlocked,
      stars: {},
      bestScores: {},
      wordStats: {},
      settings: { voice: true, music: true, sfx: true, accent: 'en-US' },
    };
  }

  load(): SaveData {
    let raw: string | null;
    try {
      raw = this.storage ? this.storage.getItem(gameConfig.saveKey) : null;
    } catch {
      return this.memory ?? this.defaults();
    }
    if (raw === null) return this.memory ?? this.defaults();
    try {
      const p: unknown = JSON.parse(raw);
      if (
        isObj(p) &&
        p.schemaVersion === 1 &&
        isObj(p.unlocked) &&
        isObj(p.stars) &&
        isObj(p.bestScores) &&
        isObj(p.wordStats) &&
        isObj(p.settings) &&
        LEVELS.every((l) => Array.isArray((p.unlocked as Record<string, unknown>)[l]))
      ) {
        const d = this.defaults();
        return { ...(p as unknown as SaveData), settings: { ...d.settings, ...(p.settings as Partial<Settings>) } };
      }
    } catch {
      /* corrupt JSON: fall through to defaults */
    }
    return this.defaults();
  }

  save(d: SaveData): void {
    this.memory = d;
    try {
      this.storage?.setItem(gameConfig.saveKey, JSON.stringify(d));
    } catch {
      /* storage unavailable: keep in memory only */
    }
  }

  recordLevel(level: Level, planetId: string, stars: 0 | 1 | 2 | 3, score: number): SaveData {
    const d = this.load();
    if (score > 0) d.bestScores[planetId] = Math.max(d.bestScores[planetId] ?? 0, score);
    if (stars > 0) {
      const s = Math.max(d.stars[planetId] ?? 0, stars) as 1 | 2 | 3;
      d.stars[planetId] = s;
      const order = this.planetOrder[level] ?? [];
      const next = order[order.indexOf(planetId) + 1];
      if (order.includes(planetId) && next !== undefined && !d.unlocked[level].includes(next)) {
        d.unlocked[level].push(next);
      }
    }
    this.save(d);
    return d;
  }

  recordWord(wordId: string, hit: boolean): void {
    const d = this.load();
    const w = d.wordStats[wordId] ?? { hit: 0, miss: 0 };
    if (hit) w.hit += 1;
    else w.miss += 1;
    d.wordStats[wordId] = w;
    this.save(d);
  }

  updateSettings(p: Partial<Settings>): SaveData {
    const d = this.load();
    d.settings = { ...d.settings, ...p };
    this.save(d);
    return d;
  }
}
