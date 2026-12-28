import { onGameBridgeReady } from './bridge';

type GameAppModule = typeof import('./GameApp');

let modulePromise: Promise<GameAppModule> | null = null;
let bootPromise: Promise<boolean> | null = null;
let booted = false;

function showRuntimeFallback(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('game-boot-fallback')) return;
  const div = document.createElement('div');
  div.id = 'game-boot-fallback';
  div.className = 'boot-fallback';
  div.textContent = 'Unable to start the game canvas. Please enable WebGL or reload the page.';
  document.body.appendChild(div);
}

/**
 * D-19 (F1) — lazy boot: the DOM title screen + start menu render without parsing Phaser.
 * The Phaser runtime + GameScene live in an async chunk that is imported when the player leaves
 * the title screen. Resolves true once GameScene.create has registered its bridge.
 */
export function ensureGameStarted(): Promise<boolean> {
  if (bootPromise) return bootPromise;
  bootPromise = (async () => {
    try {
      if (!modulePromise) modulePromise = import('./GameApp');
      const mod = await modulePromise;
      const game = mod.startGame();
      if (!game) {
        showRuntimeFallback();
        bootPromise = null;
        return false;
      }
      const ready = await new Promise<boolean>((resolve) => {
        let settled = false;
        let timer = 0;
        let off: () => void = () => undefined;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          off();
          resolve(ok);
        };
        off = onGameBridgeReady(() => finish(true));
        // Safety net: if the scene never registers a bridge, do not hang the menu forever.
        timer = window.setTimeout(() => finish(false), 12000);
      });
      booted = ready;
      if (!ready) {
        showRuntimeFallback();
        bootPromise = null;
      }
      return ready;
    } catch (error) {
      console.error('[DUSKHOLLOW] Failed to load the game runtime:', error);
      showRuntimeFallback();
      bootPromise = null;
      return false;
    }
  })();
  return bootPromise;
}

export function isGameRuntimeBooted(): boolean {
  return booted;
}

/** Dev HMR cleanup: destroy the Phaser instance if it was lazily loaded. */
export function destroyLazyGame(): void {
  if (!modulePromise) return;
  void modulePromise
    .then((mod) => mod.destroyGame())
    .catch(() => undefined);
}
