import Phaser from 'phaser';

const FLIGHT_MS = 120;

/** Fires a short-lived bullet from (x, y) to the target's position, then calls onHit. */
export function fireBullet(
  scene: Phaser.Scene,
  from: { x: number; y: number },
  to: { x: number; y: number },
  onHit?: () => void,
): void {
  const b = scene.add.circle(from.x, from.y, 5, 0xfff3b0);
  scene.tweens.add({
    targets: b,
    x: to.x,
    y: to.y,
    duration: FLIGHT_MS,
    onComplete: () => {
      b.destroy();
      onHit?.();
    },
  });
}
