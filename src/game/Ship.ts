import Phaser from 'phaser';

/** Placeholder rocket (art comes in Task 17). Points its nose at the locked target. */
export class Ship extends Phaser.GameObjects.Triangle {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 0, 28, 16, -20, 32, 28, 0x7ee8fa);
    scene.add.existing(this);
  }

  aimAt(x: number, y: number): void {
    this.rotation = Phaser.Math.Angle.Between(this.x, this.y, x, y) + Math.PI / 2;
  }
}
