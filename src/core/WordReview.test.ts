import { describe, expect, it } from 'vitest';
import { WordReview } from './WordReview';
import type { WordEntry } from './types';

const e = (word: string): WordEntry => ({ id: `t-${word}`, word, vi: `vi-${word}`, pos: 'n', level: 'starters', topic: 't' });

describe('WordReview', () => {
  it('lists each word once, in first-seen order, with its meaning', () => {
    const r = new WordReview();
    r.hit(e('cat'));
    r.hit(e('dog'));
    r.hit(e('cat'));
    expect(r.rows().map((x) => [x.word, x.vi, x.status])).toEqual([
      ['cat', 'vi-cat', 'hit'],
      ['dog', 'vi-dog', 'hit'],
    ]);
  });

  it('worst outcome wins: missed > typo > hit', () => {
    const r = new WordReview();
    r.typo(e('cat'));
    r.hit(e('cat'));
    r.missed(e('dog'));
    r.hit(e('dog'));
    r.hit(e('sun'));
    r.typo(e('sun'));
    r.missed(e('sun'));
    expect(Object.fromEntries(r.rows().map((x) => [x.word, x.status]))).toEqual({ cat: 'typo', dog: 'missed', sun: 'missed' });
  });

  it('wordStats: hit counts as hit; typo and missed count as miss (struggled)', () => {
    const r = new WordReview();
    r.hit(e('cat'));
    r.typo(e('dog'));
    r.missed(e('sun'));
    expect(r.rows().map((x) => [x.id, x.struggled])).toEqual([
      ['t-cat', false],
      ['t-dog', true],
      ['t-sun', true],
    ]);
  });
});
