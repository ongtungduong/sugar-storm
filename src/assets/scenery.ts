import type { Level } from '../core/types';
import { LEVELS } from '../core/types';
import type { SvgAsset } from './types';

const boss = (level: Level): SvgAsset => ({ key: `boss-${level}`, url: `assets/sprites/boss-${level}.svg`, width: 256, height: 256 });
const bg = (name: string): SvgAsset => ({ key: `bg-${name}`, url: `assets/bg/${name}.svg`, width: 1280, height: 720 });

/** Boss cakes (one per galaxy) and backgrounds (menu + one per galaxy). All art self-made, see CREDITS.md. */
export const SCENERY: SvgAsset[] = [...LEVELS.map(boss), bg('menu'), ...LEVELS.map(bg)];
