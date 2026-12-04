import type { SvgAsset } from './types';

const sprite = (key: string, width: number, height: number): SvgAsset => ({ key, url: `assets/sprites/${key}.svg`, width, height });

/** Keys of the candy enemy textures; WaveController picks one at random per enemy. */
export const ENEMY_TEXTURES: string[] = ['enemy-lollipop', 'enemy-gummybear', 'enemy-donut', 'enemy-icecream', 'enemy-cookie'];

/** Task 17 owns this file: candy enemy sprites and the player ship. All art self-made. */
export const SPRITES: SvgAsset[] = [...ENEMY_TEXTURES.map((k) => sprite(k, 128, 128)), sprite('ship', 64, 80)];
