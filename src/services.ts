import { planetOrder } from './core/planets';
import { ProgressStore } from './core/ProgressStore';
import { SpeechService } from './core/SpeechService';
import { WordBank } from './core/WordBank';
import { topics, words } from './data';

/** App-wide singletons shared by the scenes. */
export { topics };
export const bank = new WordBank(words, topics);
export const store = new ProgressStore(planetOrder(topics));
export const speech = new SpeechService();
