import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import type { Settings } from '../core/types';
import { speech, store } from '../services';
import { music } from '../game/Sfx';
import { applySettings } from '../settings';
import { FONT, onKeys, textButton } from './ui';

interface Row {
  key: string;
  label: (s: Settings) => string;
  toggle: (s: Settings) => Partial<Settings>;
}

const onOff = (b: boolean) => (b ? 'Bật' : 'Tắt');
const ROWS: Row[] = [
  { key: '1', label: (s) => `Giọng đọc từ: ${onOff(s.voice)}`, toggle: (s) => ({ voice: !s.voice }) },
  { key: '2', label: (s) => `Nhạc nền: ${onOff(s.music)}`, toggle: (s) => ({ music: !s.music }) },
  { key: '3', label: (s) => `Hiệu ứng âm thanh: ${onOff(s.sfx)}`, toggle: (s) => ({ sfx: !s.sfx }) },
  { key: '4', label: (s) => `Giọng: ${s.accent === 'en-US' ? 'Anh-Mỹ' : 'Anh-Anh'}`, toggle: (s) => ({ accent: s.accent === 'en-US' ? 'en-GB' : 'en-US' }) },
];

/** Overlay launched over a paused scene; changes are saved at once and applied to speech. */
export class SettingsOverlay extends Phaser.Scene {
  private returnTo = 'Menu';
  private texts: Phaser.GameObjects.Text[] = [];

  constructor() {
    super('Settings');
  }

  init(data: { returnTo?: string }): void {
    this.returnTo = data.returnTo ?? 'Menu';
  }

  create(): void {
    const { width, height } = gameConfig;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive(); // swallow clicks below
    this.add.text(width / 2, 170, 'Cài đặt', { fontFamily: FONT, fontSize: '48px', fontStyle: 'bold', color: '#ffd1f0' }).setOrigin(0.5);

    this.texts = ROWS.map((row, i) => {
      const t = this.add
        .text(width / 2, 260 + i * 60, '', { fontFamily: FONT, fontSize: '28px', color: '#ffffff', backgroundColor: '#2d1b55', padding: { x: 16, y: 8 } })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => this.toggle(row));
      return t;
    });
    if (!speech.available) {
      this.add.text(width / 2, 260 + ROWS.length * 60, 'Máy này không có giọng đọc tiếng Anh.', { fontFamily: FONT, fontSize: '20px', color: '#ffe066' }).setOrigin(0.5);
    }
    textButton(this, width / 2, 560, 'Xong (Esc)', () => this.close());
    this.render();

    onKeys(this, (e) => {
      const row = ROWS.find((r) => r.key === e.key);
      if (row) this.toggle(row);
      else if (e.key === 'Escape' || e.key === 'Enter') this.close();
    });
  }

  private toggle(row: Row): void {
    const s = store.updateSettings(row.toggle(store.load().settings)).settings;
    applySettings(s);
    if (s.music) music.start(); // a click/key here is a user gesture, so audio may start
    this.render();
  }

  private render(): void {
    const s = store.load().settings;
    ROWS.forEach((row, i) => this.texts[i].setText(`${row.key}  ${row.label(s)}`));
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume(this.returnTo);
  }
}
