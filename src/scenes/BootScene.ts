import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.add
      .text(gameConfig.width / 2, gameConfig.height / 2, 'Sugar Storm', {
        fontFamily: 'sans-serif',
        fontSize: '64px',
        color: '#ffd1f0',
      })
      .setOrigin(0.5);
  }
}
