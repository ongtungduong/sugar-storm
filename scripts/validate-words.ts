import { gameConfig } from '../src/config/gameConfig';
import type { Topic, WordEntry } from '../src/core/types';
import { topics as allTopics, words as allWords } from '../src/data';

const ALLOWED = /^[a-z ]+$/;

/** Pure check of word/topic data; returns one message per problem (empty = valid). */
export function validateWordData(words: WordEntry[], topics: Topic[]): string[] {
  const errors: string[] = [];
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const seenIds = new Set<string>();
  const seenWords = new Set<string>();
  const countByTopic = new Map<string, number>();

  for (const w of words) {
    const where = `word "${w.word}" (id ${w.id})`;
    if (seenIds.has(w.id)) errors.push(`duplicate id: ${w.id}`);
    seenIds.add(w.id);

    const levelKey = `${w.level}:${w.word}`;
    if (seenWords.has(levelKey)) errors.push(`duplicate word in level ${w.level}: ${w.word}`);
    seenWords.add(levelKey);

    if (!ALLOWED.test(w.word)) errors.push(`${where}: invalid characters (allowed a-z and space)`);

    const range = gameConfig.wordLength[w.level];
    if (!range) {
      errors.push(`${where}: unknown level ${w.level}`);
    } else if (w.word.length < range[0] || w.word.length > range[1]) {
      errors.push(`${where}: length ${w.word.length} outside ${range[0]}-${range[1]} for ${w.level}`);
    }

    if (!w.vi || w.vi.trim() === '') errors.push(`${where}: empty vi`);

    const topic = topicById.get(w.topic);
    if (!topic) errors.push(`${where}: unknown topic ${w.topic}`);
    else if (topic.level !== w.level) {
      errors.push(`${where}: level ${w.level} differs from topic ${topic.id} level ${topic.level}`);
    }
    countByTopic.set(w.topic, (countByTopic.get(w.topic) ?? 0) + 1);
  }

  const seenTopicIds = new Set<string>();
  const topicsPerLevel = new Map<string, number>();
  for (const t of topics) {
    if (seenTopicIds.has(t.id)) errors.push(`duplicate topic id: ${t.id}`);
    seenTopicIds.add(t.id);
    topicsPerLevel.set(t.level, (topicsPerLevel.get(t.level) ?? 0) + 1);

    const needed = gameConfig.minWordsPerTopic[t.level];
    if (needed === undefined) {
      errors.push(`topic ${t.id}: unknown level ${t.level}`);
      continue;
    }
    const have = countByTopic.get(t.id) ?? 0;
    if (have < needed) errors.push(`topic ${t.id}: needs at least ${needed} words, has ${have}`);

    const tiers = gameConfig.boss.tiers;
    if (t.phrases.length < tiers) {
      errors.push(`topic ${t.id}: needs at least ${tiers} phrases, has ${t.phrases.length}`);
    }
    for (const p of t.phrases) {
      if (!ALLOWED.test(p)) errors.push(`topic ${t.id}: phrase "${p}" has invalid characters`);
    }
  }

  for (const [level, count] of topicsPerLevel) {
    if (count > gameConfig.planetsPerGalaxy) {
      errors.push(`level ${level} has ${count} topics, max ${gameConfig.planetsPerGalaxy}`);
    }
  }

  return errors;
}

// Accessed via globalThis so the script type-checks without @types/node (tsconfig types: vite/client).
const proc = (globalThis as unknown as {
  process?: { argv: string[]; exit(code: number): never };
}).process;

function main(): void {
  const errors = validateWordData(allWords, allTopics);
  if (errors.length > 0) {
    for (const e of errors) console.error(`ERROR ${e}`);
    console.error(`validate:words: ${errors.length} error(s)`);
    proc?.exit(1);
  }
  console.log('validate:words: OK');
}

// Run only as CLI (tsx scripts/validate-words.ts), not when imported by tests.
if (proc?.argv[1]?.replace(/\\/g, '/').endsWith('scripts/validate-words.ts')) main();
