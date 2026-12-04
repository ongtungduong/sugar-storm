import { planetOrder } from './core/planets';
import { ProgressStore } from './core/ProgressStore';
import { SpeechService } from './core/SpeechService';
import type { Topic, WordEntry } from './core/types';
import { WordBank } from './core/WordBank';
import wordsJson from './data/words.json';
import topicsJson from './data/topics.json';

/** App-wide singletons shared by the scenes. */
export const topics = topicsJson as Topic[];
export const bank = new WordBank(wordsJson as WordEntry[], topics);
export const store = new ProgressStore(planetOrder(topics));
export const speech = new SpeechService();
