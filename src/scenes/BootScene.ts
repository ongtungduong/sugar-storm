import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import { isTouchOnly } from '../core/inputGuard';
import { FONT, textButton } from './ui';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    if (!isTouchOnly()) {
      this.scene.start('Menu');
      return;
    }
    // Phones/tablets: typing practice needs a physical keyboard (spec: Giao diện và nền tảng).
    const { width } = gameConfig;
    this.add.text(width / 2, 260, '⌨ Game cần bàn phím máy tính', { fontFamily: FONT, fontSize: '52px', fontStyle: 'bold', color: '#ffd1f0' }).setOrigin(0.5);
    this.add
      .text(width / 2, 350, 'Hãy mở Sugar Storm trên máy tính hoặc laptop để luyện gõ.', { fontFamily: FONT, fontSize: '28px', color: '#ffffff' })
      .setOrigin(0.5);
    textButton(this, width / 2, 480, 'Tôi có bàn phím rời, vẫn chơi', () => this.scene.start('Menu'), 24);
  }
}
