import { describe, expect, it } from 'vitest';
import { validateWordData } from './validate-words';
import type { Topic, WordEntry } from '../src/core/types';
import realWords from '../src/data/words.json';
import realTopics from '../src/data/topics.json';

// starters: length 2..5, needs 6+8+10 = 24 words and 3 phrases.
const STARTER_WORDS = [
  'ant', 'bat', 'bee', 'cat', 'cow', 'dog', 'duck', 'egg', 'fish', 'frog', 'goat', 'hen',
  'horse', 'lion', 'mouse', 'owl', 'pig', 'rat', 'sheep', 'tiger', 'zebra', 'bird', 'bear', 'fox',
];

function fixture(): { words: WordEntry[]; topics: Topic[] } {
  return {
    words: STARTER_WORDS.map((w) => ({
      id: `t-${w}`,
      word: w,
      vi: 'x',
      pos: 'n',
      level: 'starters' as const,
      topic: 't',
    })),
    topics: [{ id: 't', level: 'starters', nameVi: 'T', phrases: ['a cat', 'big dog', 'red hen'] }],
  };
}

describe('validateWordData', () => {
  it('accepts a valid fixture', () => {
    const { words, topics } = fixture();
    expect(validateWordData(words, topics)).toEqual([]);
  });

  it('accepts the real data files', () => {
    expect(validateWordData(realWords as WordEntry[], realTopics as Topic[])).toEqual([]);
  });

  const cases: [string, (d: ReturnType<typeof fixture>) => void, RegExp][] = [
    ['duplicate id', (d) => (d.words[1].id = d.words[0].id), /duplicate id/i],
    ['duplicate word in level', (d) => d.words.push({ ...d.words[0], id: 'x-ant', topic: 't' }), /duplicate word/i],
    ['bad chars in word', (d) => (d.words[0].word = 'Ant'), /invalid characters/i],
    ['hyphen in word', (d) => (d.words[0].word = 'an-t'), /invalid characters/i],
    ['word too long', (d) => (d.words[0].word = 'elephant'), /length/i],
    ['word too short', (d) => (d.words[0].word = 'a'), /length/i],
    ['empty vi', (d) => (d.words[0].vi = '  '), /empty vi/i],
    ['missing topic', (d) => (d.words[0].topic = 'ghost'), /unknown topic/i],
    ['too few words', (d) => d.words.pop(), /needs at least 24 words/i],
    ['too few phrases', (d) => d.topics[0].phrases.pop(), /needs at least 3 phrases/i],
    ['bad phrase chars', (d) => (d.topics[0].phrases[0] = "it's a cat"), /phrase.*invalid characters/i],
  ];

  it.each(cases)('reports %s', (_name, mutate, pattern) => {
    const d = fixture();
    mutate(d);
    const errors = validateWordData(d.words, d.topics);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => pattern.test(e))).toBe(true);
  });
});
