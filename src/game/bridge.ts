export interface GameBridge {
  /** Rebuild the simulation and reset the camera/FX. UI state is reset separately. */
  restartRun(): void;
  /** Sister Elowen's free blessing at Cinderhold: restore life, potions and dodge charges. */
  restAtHub(): void;
}

let bridge: GameBridge | null = null;
const readyListeners = new Set<() => void>();

/**
 * D-19 (F1): notify when the lazily booted Phaser scene has registered its bridge (GameScene.create).
 * Calls the listener immediately when the bridge is already available.
 */
export function onGameBridgeReady(listener: () => void): () => void {
  if (bridge) {
    listener();
    return () => undefined;
  }
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

export function registerGameBridge(next: GameBridge | null): void {
  bridge = next;
  if (next) {
    for (const listener of [...readyListeners]) listener();
    readyListeners.clear();
  }
}

export function getGameBridge(): GameBridge | null {
  return bridge;
}
