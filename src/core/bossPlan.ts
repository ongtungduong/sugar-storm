import type { WordEntry } from './types';

const MIN_POOL = 3;
const FALLBACK_POOL = 5;

/** One phrase per health tier, shuffled; phrases repeat only when the topic has too few. */
export function bossPhrases(phrases: string[], tiers: number, rng: () => number = Math.random): string[] {
  if (phrases.length === 0) return [];
  const shuffled = [...phrases];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return Array.from({ length: tiers }, (_, i) => shuffled[i % shuffled.length]);
}

/**
 * Words the boss's letter bullets carry: topic words within the bullet length range.
 * Adult topics have no 2-4 letter words, so fall back to the topic's shortest words.
 */
export function bulletWordPool(words: WordEntry[], [min, max]: [number, number]): string[] {
  const fitting = words.map((w) => w.word).filter((x) => !x.includes(' ') && x.length >= min && x.length <= max);
  if (fitting.length >= MIN_POOL) return fitting;
  return words
    .map((w) => w.word)
    .filter((x) => !x.includes(' '))
    .sort((a, b) => a.length - b.length)
    .slice(0, FALLBACK_POOL);
}
