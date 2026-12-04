import Phaser from 'phaser';
import { FONT } from '../config/style';
import type { Target } from '../core/types';

const TYPED_COLOR = '#ffe066';
const REST_COLOR = '#ffffff';

export interface EnemyLook {
  radius?: number;
  color?: number;
  fontSize?: number;
  /** Texture key from the asset manifests; falls back to a coloured circle if missing. */
  texture?: string;
}

/** Placeholder enemy: a candy-coloured circle carrying its word (art comes in Task 17). */
export class Enemy extends Phaser.GameObjects.Container {
  readonly word: string;
  readonly enemyId: string;
  readonly spawnedAt: number;
  private readonly typedText: Phaser.GameObjects.Text;
  private readonly restText: Phaser.GameObjects.Text;
  private readonly underline: Phaser.GameObjects.Rectangle;
  private readonly labelBg: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number, id: string, word: string, spawnedAt: number, look: EnemyLook = {}) {
    super(scene, x, y);
    this.enemyId = id;
    this.word = word;
    this.spawnedAt = spawnedAt;

    const radius = look.radius ?? 26;
    const fontSize = look.fontSize ?? 26;
    const labelY = radius + 18;
    const body =
      look.texture && scene.textures.exists(look.texture)
        ? scene.add.image(0, 0, look.texture).setDisplaySize(radius * 2, radius * 2)
        : scene.add.circle(0, 0, radius, look.color ?? Phaser.Display.Color.RandomRGB(120, 255).color);
    const style = { fontFamily: FONT, fontSize: `${fontSize}px`, fontStyle: 'bold' };
    this.labelBg = scene.add.rectangle(0, labelY, 10, fontSize + 8, 0x000000, 0.55).setOrigin(0.5);
    this.typedText = scene.add.text(0, labelY, '', { ...style, color: TYPED_COLOR }).setOrigin(0, 0.5);
    this.restText = scene.add.text(0, labelY, word, { ...style, color: REST_COLOR }).setOrigin(0, 0.5);
    this.underline = scene.add.rectangle(0, labelY + fontSize / 2 + 3, 0, 3, 0xffe066).setOrigin(0, 0.5);
    this.add([body, this.labelBg, this.typedText, this.restText, this.underline]);
    this.setTyped(0);
    scene.add.existing(this);
  }

  /** Typed letters change colour AND get underlined, so state is not colour-only. */
  setTyped(n: number): void {
    this.typedText.setText(this.word.slice(0, n));
    this.restText.setText(this.word.slice(n));
    const total = this.typedText.width + this.restText.width;
    const left = -total / 2;
    this.typedText.setX(left);
    this.restText.setX(left + this.typedText.width);
    this.underline.setX(left).setSize(this.typedText.width, 3);
    this.labelBg.setSize(total + 16, this.labelBg.height);
  }

  toTarget(): Target {
    return { id: this.enemyId, text: this.word, y: this.y, spawnedAt: this.spawnedAt };
  }
}
