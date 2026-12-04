import type { Topic, WordEntry } from './types';

/** Word lookup per topic and wave selection that avoids clashing first letters. */
export class WordBank {
  private readonly byTopic = new Map<string, WordEntry[]>();
  private readonly topics = new Map<string, Topic>();

  constructor(words: WordEntry[], topics: Topic[]) {
    for (const t of topics) this.topics.set(t.id, t);
    for (const w of words) {
      const list = this.byTopic.get(w.topic);
      if (list) list.push(w);
      else this.byTopic.set(w.topic, [w]);
    }
  }

  forTopic(topicId: string): WordEntry[] {
    return [...(this.byTopic.get(topicId) ?? [])];
  }

  phrases(topicId: string): string[] {
    return [...(this.topics.get(topicId)?.phrases ?? [])];
  }

  /**
   * Picks `count` distinct entries (or all, if the topic is smaller). Words whose first letter
   * is neither on screen nor already picked come first; repeated first letters fill the rest.
   */
  pickWave(
    topicId: string,
    count: number,
    onScreenFirstLetters: Set<string>,
    rng: () => number = Math.random,
  ): WordEntry[] {
    const pool = shuffle(this.forTopic(topicId), rng);
    const used = new Set(onScreenFirstLetters);
    const picked: WordEntry[] = [];
    const rest: WordEntry[] = [];
    for (const w of pool) {
      if (picked.length < count && !used.has(w.word[0])) {
        picked.push(w);
        used.add(w.word[0]);
      } else {
        rest.push(w);
      }
    }
    return picked.concat(rest.slice(0, Math.max(0, count - picked.length)));
  }
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
