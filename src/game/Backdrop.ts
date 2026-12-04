import type Phaser from 'phaser';
import type { Level } from '../core/types';

/** Draws the galaxy (or menu) background behind everything; no-op if the texture failed to load. */
export function addBackdrop(scene: Phaser.Scene, level?: Level): void {
  const key = level ? `bg-${level}` : 'bg-menu';
  if (!scene.textures.exists(key)) return;
  const { width, height } = scene.scale;
  scene.add.image(width / 2, height / 2, key).setDisplaySize(width, height).setDepth(-10);
}
