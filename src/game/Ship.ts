import Phaser from 'phaser';

const SHIP_TEXTURE = 'ship';
const SHIP_W = 44;
const SHIP_H = 55;

/** Player rocket (texture `ship`, falls back to a triangle). Points its nose at the locked target. */
export class Ship extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    const body = scene.textures.exists(SHIP_TEXTURE)
      ? scene.add.image(0, 0, SHIP_TEXTURE).setDisplaySize(SHIP_W, SHIP_H)
      : scene.add.triangle(0, 0, 0, 28, 16, -20, 32, 28, 0x7ee8fa);
    this.add(body);
    scene.add.existing(this);
  }

  aimAt(x: number, y: number): void {
    this.rotation = Phaser.Math.Angle.Between(this.x, this.y, x, y) + Math.PI / 2;
  }
}
