import Phaser from 'phaser';
import { FONT } from '../config/style';
import { gameConfig } from '../config/gameConfig';

const BASE = { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold' };

/** Score, lives, streak/multiplier, and a short centre banner. */
export class Hud {
  private readonly lives: Phaser.GameObjects.Text;
  private readonly score: Phaser.GameObjects.Text;
  private readonly streak: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene) {
    this.lives = scene.add.text(20, 16, '', { ...BASE, color: '#ff8fd8' }).setDepth(5);
    this.score = scene.add.text(gameConfig.width - 20, 16, '', { ...BASE, color: '#ffffff' }).setOrigin(1, 0).setDepth(5);
    this.streak = scene.add.text(gameConfig.width - 20, 50, '', { ...BASE, fontSize: '22px', color: '#ffe066' }).setOrigin(1, 0).setDepth(5);
  }

  update(s: { lives: number; score: number; streak: number; multiplier: number }): void {
    this.lives.setText('❤ '.repeat(Math.max(0, s.lives)).trim() || '—');
    this.score.setText(`Điểm: ${s.score}`);
    this.streak.setText(s.streak > 0 ? `Chuỗi ${s.streak}  ×${s.multiplier}` : '');
  }

  banner(text: string, ms = 1200): void {
    const t = this.scene.add
      .text(gameConfig.width / 2, gameConfig.height / 2, text, { ...BASE, fontSize: '52px', color: '#ffd1f0' })
      .setOrigin(0.5)
      .setDepth(6);
    this.scene.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
  }
}
