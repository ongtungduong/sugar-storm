import { describe, expect, it } from 'vitest';
import { WordBank } from './WordBank';
import type { Topic, WordEntry } from './types';

const topic = (id: string): Topic => ({ id, level: 'starters', nameVi: id, phrases: [] });
const entry = (word: string, topicId = 't'): WordEntry => ({
  id: `${topicId}-${word}`,
  word,
  vi: word,
  pos: 'n',
  level: 'starters',
  topic: topicId,
});

/** Deterministic LCG so shuffles are reproducible. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const firstLetters = (ws: WordEntry[]) => ws.map((w) => w.word[0]);

describe('WordBank', () => {
  const words = ['cat', 'cow', 'dog', 'duck', 'egg', 'fish', 'frog', 'goat'].map((w) => entry(w));
  const bank = new WordBank([...words, entry('bee', 'other')], [topic('t'), topic('other')]);

  it('forTopic returns only that topic', () => {
    expect(bank.forTopic('t')).toHaveLength(8);
    expect(bank.forTopic('other').map((w) => w.word)).toEqual(['bee']);
    expect(bank.forTopic('missing')).toEqual([]);
  });

  it('phrases returns the topic phrases, empty for unknown topic', () => {
    const b = new WordBank([], [{ ...topic('t'), phrases: ['a big cat'] }]);
    expect(b.phrases('t')).toEqual(['a big cat']);
    expect(b.phrases('nope')).toEqual([]);
  });

  it('pickWave returns distinct entries with distinct first letters avoiding on-screen letters', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const picked = bank.pickWave('t', 3, new Set(['c']), seeded(seed));
      expect(picked).toHaveLength(3);
      expect(new Set(picked.map((w) => w.id)).size).toBe(3);
      const letters = firstLetters(picked);
      expect(letters).not.toContain('c');
      expect(new Set(letters).size).toBe(3);
    }
  });

  it('pickWave falls back to repeated first letters only when unique letters run out', () => {
    // letters available: c,d,e,f,g (5). On screen: d,e. Fresh letters: c,f,g -> 3 unique, then repeats.
    for (let seed = 1; seed <= 20; seed++) {
      const picked = bank.pickWave('t', 6, new Set(['d', 'e']), seeded(seed));
      expect(picked).toHaveLength(6);
      expect(new Set(picked.map((w) => w.id)).size).toBe(6);
      const firstThree = firstLetters(picked.slice(0, 3)).sort();
      expect(firstThree).toEqual(['c', 'f', 'g']);
    }
  });

  it('pickWave returns all words when topic is shorter than count', () => {
    const picked = bank.pickWave('other', 5, new Set(), seeded(3));
    expect(picked.map((w) => w.word)).toEqual(['bee']);
    expect(bank.pickWave('t', 20, new Set(), seeded(3))).toHaveLength(8);
  });

  it('pickWave is deterministic for the same rng seed', () => {
    const a = bank.pickWave('t', 4, new Set(), seeded(42)).map((w) => w.id);
    const b = bank.pickWave('t', 4, new Set(), seeded(42)).map((w) => w.id);
    expect(a).toEqual(b);
  });
});
