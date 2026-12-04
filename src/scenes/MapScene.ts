import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import { planetOrder } from '../core/planets';
import { LEVELS, type Level } from '../core/types';
import { store, topics } from '../services';
import { addBackdrop } from '../game/Backdrop';
import { FONT, onKeys } from './ui';

const GALAXY_NAMES: Record<Level, string> = { starters: 'Starters', movers: 'Movers', flyers: 'Flyers', adult: 'Người lớn' };
const order = planetOrder(topics);

/** Four galaxy tabs (levels), each with up to six planets (topics); locked planets cannot start. */
export class MapScene extends Phaser.Scene {
  private level: Level = 'starters';
  private layer?: Phaser.GameObjects.Container;
  private tabs: Phaser.GameObjects.Text[] = [];

  constructor() {
    super('Map');
  }

  init(data: { level?: Level }): void {
    if (data?.level) this.level = data.level;
  }

  create(): void {
    const { width, height } = gameConfig;
    addBackdrop(this, this.level);
    this.add.text(width / 2, 50, 'Chọn hành tinh', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffd1f0' }).setOrigin(0.5);
    this.tabs = LEVELS.map((lv, i) => {
      const t = this.add
        .text(width / 2 + (i - 1.5) * 230, 120, GALAXY_NAMES[lv], { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', padding: { x: 18, y: 8 } })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => this.show(lv));
      return t;
    });
    this.add
      .text(width / 2, height - 40, '← → đổi thiên hà   ·   1–6 chọn hành tinh   ·   S cài đặt   ·   Esc về menu', { fontFamily: FONT, fontSize: '20px', color: '#b9a7d9' })
      .setOrigin(0.5);
    this.show(this.level);

    onKeys(this, (e) => {
      if (!this.scene.isActive()) return;
      const idx = LEVELS.indexOf(this.level);
      if (e.key === 'ArrowRight') this.show(LEVELS[(idx + 1) % LEVELS.length]);
      else if (e.key === 'ArrowLeft') this.show(LEVELS[(idx + LEVELS.length - 1) % LEVELS.length]);
      else if (e.key === 'Escape') this.scene.start('Menu');
      else if (e.key === 's' || e.key === 'S') {
        this.scene.pause();
        this.scene.launch('Settings', { returnTo: this.scene.key });
      } else if (/^[1-6]$/.test(e.key)) this.tryStart(order[this.level][Number(e.key) - 1]);
    });
  }

  private show(level: Level): void {
    this.level = level;
    this.tabs.forEach((t, i) => {
      const on = LEVELS[i] === level;
      t.setColor(on ? '#1b1033' : '#ffffff').setBackgroundColor(on ? '#ff8fd8' : '#2d1b55');
    });

    this.layer?.destroy();
    this.layer = this.add.container(0, 0);
    const save = store.load();
    const planets = order[level];
    if (planets.length === 0) {
      this.layer.add(this.add.text(gameConfig.width / 2, 380, 'Sắp có!', { fontFamily: FONT, fontSize: '32px', color: '#b9a7d9' }).setOrigin(0.5));
      return;
    }
    planets.forEach((id, i) => {
      const topic = topics.find((t) => t.id === id)!;
      const unlocked = save.unlocked[level].includes(id);
      const stars = save.stars[id] ?? 0;
      const x = 160 + i * 192;
      const y = 380 + Math.sin(i * 1.2) * 80;
      const planet = this.add.circle(x, y, 52, unlocked ? 0xff8fd8 : 0x4a3a6a).setStrokeStyle(4, unlocked ? 0xffe066 : 0x6b5a8e);
      const num = this.add.text(x, y, unlocked ? String(i + 1) : '🔒', { fontFamily: FONT, fontSize: '36px', fontStyle: 'bold', color: '#1b1033' }).setOrigin(0.5);
      const name = this.add.text(x, y + 76, topic.nameVi, { fontFamily: FONT, fontSize: '22px', color: unlocked ? '#ffffff' : '#8a7aab' }).setOrigin(0.5);
      const starText = this.add.text(x, y + 106, '★'.repeat(stars) + '☆'.repeat(3 - stars), { fontFamily: FONT, fontSize: '22px', color: '#ffe066' }).setOrigin(0.5);
      if (unlocked) planet.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.tryStart(id));
      this.layer!.add([planet, num, name, starText]);
    });
  }

  private tryStart(topicId: string | undefined): void {
    if (!topicId) return;
    if (!store.load().unlocked[this.level].includes(topicId)) {
      this.cameras.main.shake(120, 0.004);
      return;
    }
    this.scene.start('Game', { topicId });
  }
}
