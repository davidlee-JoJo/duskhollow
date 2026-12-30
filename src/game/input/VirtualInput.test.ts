import { beforeEach, describe, expect, it } from 'vitest';
import { migrateSettings } from '../../app/store';
import { VIRTUAL_STICK_DEADZONE, normalizeStickVector, virtualInput } from './VirtualInput';

describe('D-21 / D-28 — mobile virtual input state', () => {
  beforeEach(() => {
    virtualInput.reset();
    virtualInput.setTargetMode('normal');
  });

  it('applies the deadzone, clamps to unit length and keeps analog values', () => {
    expect(VIRTUAL_STICK_DEADZONE).toBeGreaterThan(0);
    expect(normalizeStickVector(0, 0)).toEqual({ x: 0, y: 0 });
    expect(normalizeStickVector(0.05, 0.05)).toEqual({ x: 0, y: 0 });
    expect(normalizeStickVector(1, 0)).toEqual({ x: 1, y: 0 });
    expect(normalizeStickVector(-0.5, 0)).toEqual({ x: -0.5, y: 0 });
    const diag = normalizeStickVector(3, 4);
    expect(diag.x).toBeCloseTo(0.6, 6);
    expect(diag.y).toBeCloseTo(0.8, 6);
    expect(normalizeStickVector(Number.NaN, Infinity)).toEqual({ x: 0, y: 0 });
  });

  it('tracks the left stick and its last held direction', () => {
    virtualInput.setMove(0.8, -0.2);
    expect(virtualInput.getMove()).toEqual({ x: 0.8, y: -0.2 });
    expect(virtualInput.getLastMove()).toEqual({ x: 0.8, y: -0.2 });
    // Releasing the stick zeroes the live move but keeps the last direction for dodge rolls.
    virtualInput.setMove(0, 0);
    expect(virtualInput.getMove()).toEqual({ x: 0, y: 0 });
    expect(virtualInput.getLastMove()).toEqual({ x: 0.8, y: -0.2 });
  });

  it('tracks held/tapped basic attack, RMB hold and target-mode toggling', () => {
    expect(virtualInput.isAttackHeld()).toBe(false);
    expect(virtualInput.consumeAttackTap()).toBe(false);
    virtualInput.setAttackHeld(true);
    expect(virtualInput.isAttackHeld()).toBe(true);
    expect(virtualInput.consumeAttackTap()).toBe(true);
    expect(virtualInput.consumeAttackTap()).toBe(false);
    virtualInput.setAttackHeld(false);
    expect(virtualInput.isAttackHeld()).toBe(false);

    expect(virtualInput.getTargetMode()).toBe('normal');
    expect(virtualInput.toggleTargetMode()).toBe('strong');
    expect(virtualInput.getTargetMode()).toBe('strong');
    expect(virtualInput.toggleTargetMode()).toBe('normal');

    virtualInput.setRmbHeld(true);
    expect(virtualInput.isRmbHeld()).toBe(true);
  });

  it('queues edge actions up to the buffer cap, drains them in order and resets held state', () => {
    virtualInput.pressAction('skill2');
    virtualInput.pressAction('dodge');
    virtualInput.pressAction('potion');
    expect(virtualInput.hasPendingAction('dodge')).toBe(true);
    expect(virtualInput.hasPendingAction('skill3')).toBe(false);
    expect(virtualInput.drainActions()).toEqual(['skill2', 'dodge', 'potion']);
    expect(virtualInput.hasPendingAction('dodge')).toBe(false);
    expect(virtualInput.drainActions()).toEqual([]);
    for (let i = 0; i < 12; i += 1) virtualInput.pressAction('skill4');
    const drained = virtualInput.drainActions();
    expect(drained).toHaveLength(8);
    expect(drained.every((a) => a === 'skill4')).toBe(true);

    virtualInput.setMove(1, 0);
    virtualInput.setAttackHeld(true);
    virtualInput.setRmbHeld(true);
    virtualInput.setTargetMode('strong');
    virtualInput.pressAction('skill3');
    virtualInput.reset();
    expect(virtualInput.getMove()).toEqual({ x: 0, y: 0 });
    expect(virtualInput.getLastMove()).toEqual({ x: 0, y: 0 });
    expect(virtualInput.isAttackHeld()).toBe(false);
    expect(virtualInput.consumeAttackTap()).toBe(false);
    expect(virtualInput.isRmbHeld()).toBe(false);
    expect(virtualInput.drainActions()).toEqual([]);
    // Target preference is a mode, not a held input: it survives pause/unmount resets.
    expect(virtualInput.getTargetMode()).toBe('strong');
  });

  it('persists the touchControls setting and defaults it off outside touch devices', () => {
    const base = { locale: 'zh-TW', screenShake: true, damageNumbers: true, sound: true };
    expect(migrateSettings({}).touchControls).toBe(false);
    expect(migrateSettings({ ...base, touchControls: true }).touchControls).toBe(true);
    expect(migrateSettings({ ...base, touchControls: false }).touchControls).toBe(false);
    const legacy = migrateSettings({ locale: 'en', screenShake: true, damageNumbers: true, sound: true });
    expect(legacy.touchControls).toBe(false);
  });
});
