import type { BufferedAction } from '../sim/types';
import type { TargetMode } from './targeting';

/**
 * D-21 / D-28 — Mobile virtual stick + tap-button input state.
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
  private attackHeld = false;
  private attackTap = false;
  private rmbHeld = false;
  private targetMode: TargetMode = 'normal';
  private actions: BufferedAction[] = [];

  /** Left stick, screen-space axes (x right, y down), magnitude 0..1. */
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

  getMove(): { x: number; y: number } {
    return { x: this.moveX, y: this.moveY };
  }

  /** Hold state for the dedicated basic-attack button. */
  setAttackHeld(held: boolean): void {
    this.attackHeld = held;
    if (held) this.attackTap = true;
  }

  isAttackHeld(): boolean {
    return this.attackHeld;
  }

  /** One-frame tap latch so a very quick tap still triggers a basic attack. */
  consumeAttackTap(): boolean {
    const tap = this.attackTap;
    this.attackTap = false;
    return tap;
  }

  /** RMB skill button held state. */
  setRmbHeld(held: boolean): void {
    this.rmbHeld = held;
  }

  isRmbHeld(): boolean {
    return this.rmbHeld;
  }

  /** Aim-button target preference (persists across pause/unmount until changed). */
  getTargetMode(): TargetMode {
    return this.targetMode;
  }

  setTargetMode(mode: TargetMode): void {
    this.targetMode = mode;
  }

  toggleTargetMode(): TargetMode {
    this.targetMode = this.targetMode === 'normal' ? 'strong' : 'normal';
    return this.targetMode;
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

  /** Clear held inputs and queued actions (pause, dialog, unmount, zone change). Keeps target mode. */
  reset(): void {
    this.moveX = 0;
    this.moveY = 0;
    this.lastMoveX = 0;
    this.lastMoveY = 0;
    this.attackHeld = false;
    this.attackTap = false;
    this.rmbHeld = false;
    this.actions = [];
  }
}

export const virtualInput = new VirtualInput();
