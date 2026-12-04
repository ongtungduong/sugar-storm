import Phaser from 'phaser';
import { gameConfig } from './config/gameConfig';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { ResultScene } from './scenes/ResultScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1b1033',
  input: { keyboard: false }, // scenes listen on window directly (see GameScene)
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: gameConfig.width,
    height: gameConfig.height,
  },
  scene: [BootScene, GameScene, ResultScene],
});

// Dev-only handle for browser-driven checks; stripped from production builds.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
