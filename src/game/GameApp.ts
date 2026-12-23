import Phaser from 'phaser';
import { getUiState } from '../app/store';
import { sfx } from './audio/Sfx';
import { GameScene } from './render/GameScene';

let game: Phaser.Game | null = null;

export function startGame(): Phaser.Game | null {
  if (game) return game;
  const parent = document.getElementById('game-root');
  if (!parent) return null;

  try {
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      backgroundColor: '#07080c',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: parent.clientWidth || window.innerWidth,
        height: parent.clientHeight || window.innerHeight,
      },
      render: {
        antialias: true,
        roundPixels: false,
      },
      disableContextMenu: true,
      input: {
        keyboard: false,
      },
      audio: {
        noAudio: true,
      },
      banner: false,
      scene: [GameScene],
    });
    sfx.setEnabled(getUiState().settings.sound);
    return game;
  } catch (error) {
    console.error('[DUSKHOLLOW] Failed to start Phaser:', error);
    return null;
  }
}

export function destroyGame(): void {
  if (game) {
    game.destroy(true);
    game = null;
  }
}
