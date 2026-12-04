import { LEVELS, type Level, type Topic } from './types';

/** Planet (topic) ids per galaxy (level), in data-file order: the unlock order. */
export function planetOrder(topics: Topic[]): Record<Level, string[]> {
  const order = Object.fromEntries(LEVELS.map((l) => [l, [] as string[]])) as Record<Level, string[]>;
  for (const t of topics) order[t.level].push(t.id);
  return order;
}
