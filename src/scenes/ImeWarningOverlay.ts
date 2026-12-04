import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import { FONT, onKeys, textButton } from './ui';

const HELP = [
  'Có vẻ bộ gõ tiếng Việt đang bật,',
  'nên chữ bạn gõ bị biến thành chữ có dấu.',
  '',
  'Windows (Unikey / EVKey): nhấn Ctrl + Shift hoặc Alt + Z',
  'để chuyển sang gõ tiếng Anh (biểu tượng E).',
  '',
  'macOS (Telex): nhấn Control + Space hoặc phím 🌐',
  'để chuyển sang bàn phím ABC.',
].join('\n');

/** Shown over the paused game when typing looks altered by an IME. */
export class ImeWarningOverlay extends Phaser.Scene {
  private returnTo = 'Game';

  constructor() {
    super('ImeWarning');
  }

  init(data: { returnTo?: string }): void {
    this.returnTo = data.returnTo ?? 'Game';
  }

  create(): void {
    const { width, height } = gameConfig;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.8).setOrigin(0).setInteractive();
    this.add.text(width / 2, 130, '⚠ Tắt bộ gõ tiếng Việt', { fontFamily: FONT, fontSize: '44px', fontStyle: 'bold', color: '#ffe066' }).setOrigin(0.5);
    this.add.text(width / 2, 340, HELP, { fontFamily: FONT, fontSize: '26px', color: '#ffffff', align: 'center', lineSpacing: 6 }).setOrigin(0.5);
    textButton(this, width / 2, 580, 'Đã tắt, chơi tiếp (Enter)', () => this.close());
    onKeys(this, (e) => {
      if (e.key === 'Enter') this.close();
    });
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume(this.returnTo);
  }
}
