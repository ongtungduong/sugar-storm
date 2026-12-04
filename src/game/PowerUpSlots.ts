import Phaser from 'phaser';
import { FONT } from '../config/style';
import { gameConfig } from '../config/gameConfig';
import type { PowerUpInventory } from '../core/PowerUpInventory';
import type { PowerUp } from '../core/types';

const LABELS: Record<PowerUp, string> = { bomb: '1 Bom', freeze: '2 Băng', shield: '3 Khiên' };
const COLORS: Record<PowerUp, number> = { bomb: 0xff6b6b, freeze: 0x7ee8fa, shield: 0xb8ff9f };
const ORDER: PowerUp[] = ['bomb', 'freeze', 'shield'];

/** Bottom-left boxes, one per power-up type with its key and count; blinks while usable. */
export class PowerUpSlots {
  private readonly boxes = new Map<PowerUp, { bg: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text; blink: Phaser.Tweens.Tween }>();

  constructor(scene: Phaser.Scene) {
    ORDER.forEach((type, i) => {
      const x = 20 + i * 130;
      const y = gameConfig.height - 50;
      const bg = scene.add.rectangle(x, y, 120, 36, COLORS[type], 0.25).setOrigin(0, 0.5).setStrokeStyle(2, COLORS[type]).setDepth(5);
      const text = scene.add
        .text(x + 60, y, '', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#ffffff' })
        .setOrigin(0.5)
        .setDepth(5);
      const blink = scene.tweens.add({ targets: bg, alpha: 0.4, duration: 400, yoyo: true, repeat: -1, paused: true });
      this.boxes.set(type, { bg, text, blink });
    });
  }

  update(inv: PowerUpInventory): void {
    for (const type of ORDER) {
      const box = this.boxes.get(type)!;
      const n = inv.count(type);
      box.text.setText(`${LABELS[type]} ×${n}`);
      if (n > 0) {
        box.bg.setFillStyle(COLORS[type], 0.6);
        if (box.blink.isPaused()) box.blink.resume();
      } else {
        box.bg.setFillStyle(COLORS[type], 0.15);
        box.blink.pause();
        box.bg.setAlpha(1);
      }
    }
  }
}
