import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import { addBackdrop } from '../game/Backdrop';
import { music } from '../game/Sfx';
import { FONT, onKeys, textButton } from './ui';

/** Title screen. The first key or click here also counts as the user gesture browsers need for audio. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    addBackdrop(this);
    const cx = gameConfig.width / 2;
    this.add.text(cx, 200, 'Sugar Storm', { fontFamily: FONT, fontSize: '88px', fontStyle: 'bold', color: '#ffd1f0' }).setOrigin(0.5);
    this.add.text(cx, 290, 'Gõ từ tiếng Anh để bắn hạ đội quân kẹo!', { fontFamily: FONT, fontSize: '28px', color: '#ffffff' }).setOrigin(0.5);

    const play = () => this.scene.start('Map');
    const settings = () => this.openSettings();
    textButton(this, cx, 410, 'Chơi (Enter)', play, 32);
    textButton(this, cx, 490, 'Cài đặt (S)', settings, 24);

    this.add
      .text(cx, gameConfig.height - 60, '⚠ Hãy tắt bộ gõ tiếng Việt (Unikey, EVKey, Telex) trước khi chơi', { fontFamily: FONT, fontSize: '22px', color: '#ffe066' })
      .setOrigin(0.5);

    // First gesture: browsers allow audio only after one.
    this.input.once('pointerdown', () => music.start());
    onKeys(this, (e) => {
      music.start();
      if (!this.scene.isActive()) return; // paused under the settings overlay
      if (e.key === 'Enter') play();
      else if (e.key === 's' || e.key === 'S') settings();
    });
  }

  private openSettings(): void {
    this.scene.pause();
    this.scene.launch('Settings', { returnTo: this.scene.key });
  }
}
