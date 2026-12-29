import type { BufferedAction } from '../sim/types';

/**
 * D-21 — Mobile virtual joystick / button input state.
 *
 * Written by the DOM `TouchControls` overlay (pointer events, multi-touch safe) and read by
 * `GameScene.buildInput()` when the `touchControls` setting is enabled. Pure state, no DOM or
 * Phaser imports so it can be unit tested in Node.
 */
export const VIRTUAL_STICK_DEADZONE = 0.16;
const MAX_BUFFERED_ACTIONS = 8;

function clampUnit(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
}

/** Clamp a raw joystick vector to unit length (preserving direction) and zero it inside the deadzone. */
export function normalizeStickVector(x: number, y: number, deadzone = VIRTUAL_STICK_DEADZONE): { x: number; y: number } {
  let nx = typeof x === 'number' && Number.isFinite(x) ? x : 0;
  let ny = typeof y === 'number' && Number.isFinite(y) ? y : 0;
  const len = Math.hypot(nx, ny);
  if (!Number.isFinite(len) || len < deadzone) return { x: 0, y: 0 };
  if (len > 1) {
    nx /= len;
    ny /= len;
  }
  return { x: clampUnit(nx), y: clampUnit(ny) };
}

class VirtualInput {
  private moveX = 0;
  private moveY = 0;
  private lastMoveX = 0;
  private lastMoveY = 0;
  private aimX = 0;
  private aimY = 0;
  private rmbHeld = false;
  private actions: BufferedAction[] = [];

  /** Left stick, screen-space axes (x right, y down), magnitude 0–1. */
  setMove(x: number, y: number): void {
    const v = normalizeStickVector(x, y);
    this.moveX = v.x;
    this.moveY = v.y;
    // Remember the last non-zero left-stick direction for stationary dodge rolls.
    if (v.x !== 0 || v.y !== 0) {
      this.lastMoveX = v.x;
      this.lastMoveY = v.y;
    }
  }

  /** Last non-zero left-stick direction (screen-space axes), or zero if never pushed. */
  getLastMove(): { x: number; y: number } {
    return { x: this.lastMoveX, y: this.lastMoveY };
  }

  /** Right stick, screen-space axes; zero vector means "not aiming". */
  setAim(x: number, y: number): void {
    const v = normalizeStickVector(x, y);
    this.aimX = v.x;
    this.aimY = v.y;
  }

  getMove(): { x: number; y: number } {
    return { x: this.moveX, y: this.moveY };
  }

  getAim(): { x: number; y: number } {
    return { x: this.aimX, y: this.aimY };
  }

  /** True while the right stick is deflected beyond the deadzone (aim + hold basic attack). */
  isAimActive(): boolean {
    return this.aimX !== 0 || this.aimY !== 0;
  }

  /** RMB skill button held state. */
  setRmbHeld(held: boolean): void {
    this.rmbHeld = held;
  }

  isRmbHeld(): boolean {
    return this.rmbHeld;
  }

  /** Queue an edge-triggered action (Q/E/R skill, dodge, potion). */
  pressAction(action: BufferedAction): void {
    if (this.actions.length >= MAX_BUFFERED_ACTIONS) this.actions.shift();
    this.actions.push(action);
  }

  /** Peek whether an action is queued for this tick (used to pick the dodge direction). */
  hasPendingAction(action: BufferedAction): boolean {
    return this.actions.includes(action);
  }

  drainActions(): BufferedAction[] {
    if (this.actions.length === 0) return [];
    const out = this.actions;
    this.actions = [];
    return out;
  }

  /** Clear every held state and queued action (pause, dialog, unmount, zone change). */
  reset(): void {
    this.moveX = 0;
    this.moveY = 0;
    this.lastMoveX = 0;
    this.lastMoveY = 0;
    this.aimX = 0;
    this.aimY = 0;
    this.rmbHeld = false;
    this.actions = [];
  }
}

export const virtualInput = new VirtualInput();
