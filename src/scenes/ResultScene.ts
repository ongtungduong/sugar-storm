import Phaser from 'phaser';
import { gameConfig } from '../config/gameConfig';
import type { ScoreSummary } from '../core/Scoring';
import type { Level } from '../core/types';
import type { ReviewRow } from '../core/WordReview';
import { speech, store } from '../services';

export interface ResultData {
  topicId: string;
  level: Level;
  won: boolean;
  summary: ScoreSummary;
  rows: ReviewRow[];
}

const COLS = 4;
const ROWS_PER_COL = 12;
const STATUS_STYLE = {
  hit: { color: '#ffffff', mark: '' },
  typo: { color: '#ffe066', mark: ' !' },
  missed: { color: '#ff6b6b', mark: ' ✗' },
} as const;

/** End of level: score, stars, and the word list to review with pronunciation. */
export class ResultScene extends Phaser.Scene {
  private result!: ResultData;

  constructor() {
    super('Result');
  }

  init(data: ResultData): void {
    this.result = data;
  }

  create(): void {
    const { won, summary, rows, level, topicId } = this.result;
    const cx = gameConfig.width / 2;

    store.recordLevel(level, topicId, summary.stars, summary.score);
    rows.forEach((r) => store.recordWord(r.id, !r.struggled));

    this.add.text(cx, 50, won ? 'Thắng rồi!' : 'Thua rồi!', { fontFamily: 'sans-serif', fontSize: '48px', fontStyle: 'bold', color: '#ffd1f0' }).setOrigin(0.5);
    const stars = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
    this.add.text(cx, 110, stars, { fontFamily: 'sans-serif', fontSize: '52px', color: '#ffe066' }).setOrigin(0.5);
    this.add
      .text(cx, 165, `Điểm ${summary.score}   ·   ${summary.wpm} WPM   ·   Chính xác ${Math.round(summary.accuracy * 100)}%   ·   Chuỗi dài nhất ${summary.maxStreak}`, {
        fontFamily: 'sans-serif', fontSize: '24px', color: '#ffffff',
      })
      .setOrigin(0.5);

    this.renderWords(rows);
    this.renderButtons();
  }

  private renderWords(rows: ReviewRow[]): void {
    const colWidth = (gameConfig.width - 80) / COLS;
    const top = 225;
    const canSpeak = speech.available;
    this.add.text(40, 200, 'Từ trong màn  ( ! gõ sai   ✗ bị lọt )', { fontFamily: 'sans-serif', fontSize: '18px', color: '#b9a7d9' }).setOrigin(0, 0.5);

    rows.slice(0, COLS * ROWS_PER_COL).forEach((r, i) => {
      const x = 40 + Math.floor(i / ROWS_PER_COL) * colWidth;
      const y = top + (i % ROWS_PER_COL) * 30;
      let left = x;
      if (canSpeak) {
        const icon = this.add.text(x, y, '🔊', { fontSize: '18px' }).setInteractive({ useHandCursor: true });
        icon.on('pointerdown', () => speech.speak(r.word));
        left += 30;
      }
      const st = STATUS_STYLE[r.status];
      const word = this.add.text(left, y, r.word + st.mark, { fontFamily: 'sans-serif', fontSize: '19px', fontStyle: 'bold', color: st.color });
      this.add.text(left + word.width + 10, y + 1, r.vi, { fontFamily: 'sans-serif', fontSize: '17px', color: '#c9bde6' });
    });
    const hidden = rows.length - COLS * ROWS_PER_COL;
    if (hidden > 0) this.add.text(40, top + ROWS_PER_COL * 30, `… và ${hidden} từ khác`, { fontFamily: 'sans-serif', fontSize: '17px', color: '#b9a7d9' });
  }

  private renderButtons(): void {
    const y = gameConfig.height - 50;
    const hasMap = this.scene.manager.keys['Map'] !== undefined;
    const replay = () => this.scene.start('Game', { topicId: this.result.topicId });
    const map = () => this.scene.start('Map', { level: this.result.level });
    this.button(gameConfig.width / 2 - (hasMap ? 140 : 0), y, 'Chơi lại (Enter)', replay);
    if (hasMap) this.button(gameConfig.width / 2 + 140, y, 'Bản đồ (M)', map);

    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Enter') replay();
      else if (hasMap && (e.key === 'm' || e.key === 'M')) map();
    };
    window.addEventListener('keydown', keys);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', keys));
  }

  private button(x: number, y: number, label: string, onClick: () => void): void {
    const b = this.add
      .text(x, y, label, { fontFamily: 'sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#1b1033', backgroundColor: '#ff8fd8', padding: { x: 20, y: 10 } })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    b.on('pointerdown', onClick);
  }
}
