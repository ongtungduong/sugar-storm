import { describe, expect, it } from 'vitest';
import { gameConfig } from '../config/gameConfig';
import { ProgressStore, type KV } from './ProgressStore';

const order = {
  starters: ['s1', 's2', 's3'],
  movers: ['m1', 'm2'],
  flyers: ['f1'],
  adult: [],
};

function fake(): KV & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const KEY = gameConfig.saveKey;

describe('ProgressStore', () => {
  it('returns defaults when nothing saved', () => {
    const d = new ProgressStore(order, fake()).load();
    expect(d.schemaVersion).toBe(1);
    expect(d.unlocked).toEqual({ starters: ['s1'], movers: ['m1'], flyers: ['f1'], adult: [] });
    expect(d.stars).toEqual({});
    expect(d.bestScores).toEqual({});
    expect(d.wordStats).toEqual({});
    expect(d.settings).toEqual({ voice: true, music: true, sfx: true, accent: 'en-US' });
  });

  it('falls back to defaults on corrupt JSON', () => {
    const kv = fake();
    kv.setItem(KEY, '{not json');
    expect(new ProgressStore(order, kv).load().unlocked.starters).toEqual(['s1']);
  });

  it('falls back to defaults on wrong schemaVersion or shape', () => {
    const kv = fake();
    const s = new ProgressStore(order, kv);
    const good = s.load();
    kv.setItem(KEY, JSON.stringify({ ...good, schemaVersion: 2, stars: { x: 3 } }));
    expect(s.load().stars).toEqual({});
    const { settings: _omit, ...partial } = good;
    kv.setItem(KEY, JSON.stringify(partial));
    expect(s.load().settings.voice).toBe(true);
    kv.setItem(KEY, 'null');
    expect(s.load().schemaVersion).toBe(1);
  });

  it('never decreases stars and keeps best score', () => {
    const s = new ProgressStore(order, fake());
    s.recordLevel('starters', 's1', 3, 500);
    const d = s.recordLevel('starters', 's1', 1, 200);
    expect(d.stars.s1).toBe(3);
    expect(d.bestScores.s1).toBe(500);
    expect(s.recordLevel('starters', 's1', 3, 900).bestScores.s1).toBe(900);
  });

  it('unlocks next planet without duplicates', () => {
    const s = new ProgressStore(order, fake());
    s.recordLevel('starters', 's1', 1, 10);
    const d = s.recordLevel('starters', 's1', 2, 20);
    expect(d.unlocked.starters).toEqual(['s1', 's2']);
    expect(d.stars.s1).toBe(2);
  });

  it('does not unlock or record stars on fail, but keeps best score', () => {
    const s = new ProgressStore(order, fake());
    const d = s.recordLevel('starters', 's1', 0, 42);
    expect(d.unlocked.starters).toEqual(['s1']);
    expect(d.stars).toEqual({});
    expect(d.bestScores.s1).toBe(42);
    expect(s.recordLevel('starters', 's1', 0, 10).bestScores.s1).toBe(42);
  });

  it('records no best score for a zero-score run', () => {
    const s = new ProgressStore(order, fake());
    expect(s.recordLevel('starters', 's1', 0, 0).bestScores).toEqual({});
  });

  it('does not crash on last planet', () => {
    const s = new ProgressStore(order, fake());
    const d = s.recordLevel('flyers', 'f1', 3, 1);
    expect(d.unlocked.flyers).toEqual(['f1']);
    expect(d.stars.f1).toBe(3);
  });

  it('counts word hits and misses', () => {
    const kv = fake();
    const s = new ProgressStore(order, kv);
    s.recordWord('cat', true);
    s.recordWord('cat', true);
    s.recordWord('cat', false);
    expect(new ProgressStore(order, kv).load().wordStats.cat).toEqual({ hit: 2, miss: 1 });
  });

  it('persists settings', () => {
    const kv = fake();
    const s = new ProgressStore(order, kv);
    const d = s.updateSettings({ music: false, accent: 'en-GB' });
    expect(d.settings).toEqual({ voice: true, music: false, sfx: true, accent: 'en-GB' });
    expect(new ProgressStore(order, kv).load().settings.accent).toBe('en-GB');
  });

  it('works in memory when storage throws', () => {
    const bad: KV = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    const s = new ProgressStore(order, bad);
    expect(s.load().schemaVersion).toBe(1);
    expect(() => s.recordLevel('starters', 's1', 2, 5)).not.toThrow();
    s.recordWord('a', true);
    expect(s.load().stars.s1).toBe(2);
    expect(s.load().wordStats.a).toEqual({ hit: 1, miss: 0 });
  });

  it('does not throw when merely reading globalThis.localStorage throws', () => {
    const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() { throw new Error('SecurityError'); },
    });
    try {
      const store = new ProgressStore({ starters: ['a'], movers: [], flyers: [], adult: [] });
      expect(store.load().unlocked.starters).toEqual(['a']);
    } finally {
      if (desc) Object.defineProperty(globalThis, 'localStorage', desc);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });
});
