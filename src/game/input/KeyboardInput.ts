import type { BufferedAction } from '../sim/types';

const ACTION_KEYS: Record<string, BufferedAction> = {
  KeyQ: 'skill2',
  KeyE: 'skill3',
  KeyR: 'skill4',
  Space: 'dodge',
  Digit1: 'potion',
  Digit2: 'potion',
  Digit3: 'potion',
  Digit4: 'potion',
  Numpad1: 'potion',
  Numpad2: 'potion',
  Numpad3: 'potion',
  Numpad4: 'potion',
};

const PREVENT_CODES = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'KeyR',
  'Space',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Numpad1',
  'Numpad2',
  'Numpad3',
  'Numpad4',
]);

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * DOM keyboard listener for gameplay. It translates physical keys into held
 * state and a queue of edge-triggered actions, and ignores input while disabled.
 */
export class KeyboardInput {
  private readonly held = new Set<string>();
  private actionQueue: BufferedAction[] = [];
  private enabled = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  setEnabled(enabled: boolean): void {
    if (!enabled) {
      this.held.clear();
      this.actionQueue = [];
    }
    this.enabled = enabled;
  }

  drainActions(): BufferedAction[] {
    if (this.actionQueue.length === 0) return [];
    const out = this.actionQueue;
    this.actionQueue = [];
    return out;
  }

  clearActions(): void {
    this.actionQueue = [];
  }

  isDown(code: string): boolean {
    return this.held.has(code);
  }

  isShiftDown(): boolean {
    return this.held.has('ShiftLeft') || this.held.has('ShiftRight');
  }

  /** Raw screen-space axes: x = right, y = down. */
  getScreenAxes(): { x: number; y: number } {
    const x = (this.held.has('KeyD') ? 1 : 0) - (this.held.has('KeyA') ? 1 : 0);
    const y = (this.held.has('KeyS') ? 1 : 0) - (this.held.has('KeyW') ? 1 : 0);
    return { x, y };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.enabled) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypingTarget(event.target)) return;
    if (event.code.startsWith('Shift')) {
      this.held.add(event.code);
      return;
    }
    if (event.code === 'KeyW' || event.code === 'KeyA' || event.code === 'KeyS' || event.code === 'KeyD') {
      this.held.add(event.code);
      if (PREVENT_CODES.has(event.code)) event.preventDefault();
      return;
    }
    const action = ACTION_KEYS[event.code];
    if (!action) return;
    event.preventDefault();
    if (event.repeat) return;
    this.actionQueue.push(action);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private readonly onBlur = (): void => {
    this.held.clear();
    this.actionQueue = [];
  };
}
