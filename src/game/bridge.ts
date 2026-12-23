export interface GameBridge {
  /** Rebuild the simulation and reset the camera/FX. UI state is reset separately. */
  restartRun(): void;
  /** Sister Elowen's free blessing at Cinderhold: restore life, potions and dodge charges. */
  restAtHub(): void;
}

let bridge: GameBridge | null = null;

export function registerGameBridge(next: GameBridge | null): void {
  bridge = next;
}

export function getGameBridge(): GameBridge | null {
  return bridge;
}
