import { describe, expect, it } from 'vitest';
import { bossPhrases, bulletWordPool } from './bossPlan';
import type { WordEntry } from './types';

const w = (word: string): WordEntry => ({ id: word, word, vi: 'x', pos: 'n', level: 'starters', topic: 't' });

describe('bossPhrases', () => {
  it('returns one distinct phrase per tier', () => {
    const p = bossPhrases(['a b', 'c d', 'e f', 'g h'], 3, () => 0.5);
    expect(p).toHaveLength(3);
    expect(new Set(p).size).toBe(3);
  });

  it('repeats phrases only when there are fewer than tiers', () => {
    const p = bossPhrases(['a b', 'c d'], 3, () => 0);
    expect(p).toHaveLength(3);
    expect(new Set(p)).toEqual(new Set(['a b', 'c d']));
  });

  it('empty phrase list yields an empty plan (caller skips the boss)', () => {
    expect(bossPhrases([], 3)).toEqual([]);
  });
});

describe('bulletWordPool', () => {
  it('keeps topic words whose length is within the bullet range', () => {
    const pool = bulletWordPool([w('cat'), w('go'), w('fish'), w('horse'), w('elephant')], [2, 4]);
    expect(pool.sort()).toEqual(['cat', 'fish', 'go']);
  });

  it('falls back to the five shortest words when fewer than three fit (adult topics)', () => {
    const words = ['salary', 'office', 'manager', 'deadline', 'agenda', 'budget', 'profession'].map(w);
    const pool = bulletWordPool(words, [2, 4]);
    expect(pool).toHaveLength(5);
    expect(pool).not.toContain('profession');
    expect(Math.max(...pool.map((x) => x.length))).toBeLessThanOrEqual(7);
  });
});
