import Phaser from 'phaser';
import { getUiState } from '../app/store';
import { APP_VIEWPORT_EVENT } from '../app/viewport';
import { sfx } from './audio/Sfx';
import { GameScene } from './render/GameScene';

let game: Phaser.Game | null = null;
let resizeCleanup: (() => void) | null = null;

function measureParent(): { width: number; height: number } {
  const parent = document.getElementById('game-root');
  const rect = parent?.getBoundingClientRect();
  return {
    width: Math.max(1, Math.round(rect?.width ?? window.innerWidth)),
    height: Math.max(1, Math.round(rect?.height ?? window.innerHeight)),
  };
}

/**
 * D-22: iOS Safari fires `resize` before the visual viewport settles after rotation / toolbar
 * collapse. Re-measure the fixed parent and force Phaser's RESIZE scale mode to match, with a
 * couple of delayed retries so the canvas never ends up smaller/larger than the visible frame.
 */
function installResizeSync(instance: Phaser.Game): () => void {
  let timers: number[] = [];
  const sync = () => {
    if (!game || !game.canvas) return;
    const { width, height } = measureParent();
    const size = instance.scale.gameSize;
    if (size.width !== width || size.height !== height) {
      instance.scale.resize(width, height);
    } else {
      instance.scale.refresh();
    }
  };
  const schedule = () => {
    sync();
    timers.forEach((id) => window.clearTimeout(id));
    timers = [window.setTimeout(sync, 80), window.setTimeout(sync, 350)];
  };

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  window.addEventListener(APP_VIEWPORT_EVENT, schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  return () => {
    timers.forEach((id) => window.clearTimeout(id));
    window.removeEventListener('resize', schedule);
    window.removeEventListener('orientationchange', schedule);
    window.removeEventListener(APP_VIEWPORT_EVENT, schedule);
    window.visualViewport?.removeEventListener('resize', schedule);
  };
}

export function startGame(): Phaser.Game | null {
  if (game) return game;
  const parent = document.getElementById('game-root');
  if (!parent) return null;

  const initial = measureParent();
  try {
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      backgroundColor: '#07080c',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: initial.width,
        height: initial.height,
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
    resizeCleanup = installResizeSync(game);
    sfx.setEnabled(getUiState().settings.sound);
    return game;
  } catch (error) {
    console.error('[DUSKHOLLOW] Failed to start Phaser:', error);
    return null;
  }
}

export function destroyGame(): void {
  if (resizeCleanup) {
    resizeCleanup();
    resizeCleanup = null;
  }
  if (game) {
    game.destroy(true);
    game = null;
  }
}
