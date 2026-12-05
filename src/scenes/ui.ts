import Phaser from 'phaser';

export { FONT } from '../config/style';
import { FONT } from '../config/style';

/** Listens to window keydown for the life of the scene (Phaser's keyboard plugin is off). */
export function onKeys(scene: Phaser.Scene, handler: (e: KeyboardEvent) => void): void {
  window.addEventListener('keydown', handler);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', handler));
}

/** Three star shapes, `earned` filled (drawn, since the UI font has no ★ glyph). */
export function starRow(scene: Phaser.Scene, x: number, y: number, earned: number, size: number): Phaser.GameObjects.Container {
  const gap = size * 1.15;
  const stars = [0, 1, 2].map((i) => {
    const on = i < earned;
    return scene.add
      .star((i - 1) * gap, 0, 5, size * 0.21, size * 0.5, 0xffe066, on ? 1 : 0)
      .setStrokeStyle(Math.max(2, size * 0.06), 0xffe066);
  });
  return scene.add.container(x, y, stars);
}

export function textButton(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, size = 26): Phaser.GameObjects.Text {
  const b = scene.add
    .text(x, y, label, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color: '#1b1033', backgroundColor: '#ff8fd8', padding: { x: 20, y: 10 } })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  b.on('pointerdown', onClick);
  return b;
}
