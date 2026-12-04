import { gameConfig } from '../src/config/gameConfig';
import type { Topic, WordEntry } from '../src/core/types';
import wordsJson from '../src/data/words.json';
import topicsJson from '../src/data/topics.json';

const ALLOWED = /^[a-z ]+$/;

/** Pure check of word/topic data; returns one message per problem (empty = valid). */
export function validateWordData(words: WordEntry[], topics: Topic[]): string[] {
  const errors: string[] = [];
  const topicIds = new Set(topics.map((t) => t.id));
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

    if (!topicIds.has(w.topic)) errors.push(`${where}: unknown topic ${w.topic}`);
    countByTopic.set(w.topic, (countByTopic.get(w.topic) ?? 0) + 1);
  }

  for (const t of topics) {
    const sizes = gameConfig.waveSizes[t.level];
    if (!sizes) {
      errors.push(`topic ${t.id}: unknown level ${t.level}`);
      continue;
    }
    const needed = sizes.reduce((a, b) => a + b, 0);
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

  return errors;
}

// Accessed via globalThis so the script type-checks without @types/node (tsconfig types: vite/client).
const proc = (globalThis as unknown as {
  process?: { argv: string[]; exit(code: number): never };
}).process;

function main(): void {
  const errors = validateWordData(wordsJson as WordEntry[], topicsJson as Topic[]);
  if (errors.length > 0) {
    for (const e of errors) console.error(`ERROR ${e}`);
    console.error(`validate:words: ${errors.length} error(s)`);
    proc?.exit(1);
  }
  console.log('validate:words: OK');
}

// Run only as CLI (tsx scripts/validate-words.ts), not when imported by tests.
if (proc?.argv[1]?.replace(/\\/g, '/').endsWith('scripts/validate-words.ts')) main();
