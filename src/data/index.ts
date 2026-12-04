import type { Topic, WordEntry } from '../core/types';
import starters from './levels/starters.json';
import movers from './levels/movers.json';
import flyers from './levels/flyers.json';
import adult from './levels/adult.json';

interface LevelFile {
  topics: Topic[];
  words: WordEntry[];
}

/** One file per level; galaxy order here, and file order within a level is the planet unlock order. */
const files = [starters, movers, flyers, adult] as LevelFile[];

export const topics: Topic[] = files.flatMap((f) => f.topics);
export const words: WordEntry[] = files.flatMap((f) => f.words);
