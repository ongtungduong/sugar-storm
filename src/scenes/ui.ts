import Phaser from 'phaser';

export { FONT } from '../config/style';
import { FONT } from '../config/style';

/** Listens to window keydown for the life of the scene (Phaser's keyboard plugin is off). */
export function onKeys(scene: Phaser.Scene, handler: (e: KeyboardEvent) => void): void {
  window.addEventListener('keydown', handler);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', handler));
}

export function textButton(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, size = 26): Phaser.GameObjects.Text {
  const b = scene.add
    .text(x, y, label, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color: '#1b1033', backgroundColor: '#ff8fd8', padding: { x: 20, y: 10 } })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  b.on('pointerdown', onClick);
  return b;
}
