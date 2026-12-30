import { afterEach, describe, expect, it } from 'vitest';
import { NATIVE_BACK_EVENT, handleNativeBack, initNativeShell, isNativePlatform } from './native';
import {
  getUiState,
  setBuildOpen,
  setDead,
  setInventoryOpen,
  setPauseOpen,
  setPhase,
  setZoneAction,
} from './store';

describe('D-27 — Android native shell back-button logic', () => {
  afterEach(() => {
    setPauseOpen(false);
    setBuildOpen(false);
    setInventoryOpen(false);
    setDead(false);
    setZoneAction('hub');
  });

  it('treats the web build as non-native and keeps initNativeShell a safe no-op in Node', async () => {
    expect(isNativePlatform()).toBe(false);
    await expect(initNativeShell()).resolves.toBeUndefined();
  });

  it('closes overlays, toggles pause outside the hub, and exits from the hub', () => {
    setPhase('playing');
    setZoneAction('hub');
    setDead(false);
    setPauseOpen(false);
    let exits = 0;
    const exit = () => {
      exits += 1;
    };
    // Hub with nothing open: back exits the app.
    handleNativeBack(exit);
    expect(exits).toBe(1);

    // Combat zone: back opens the pause menu, then closes it.
    setZoneAction('ch1-a');
    handleNativeBack(exit);
    expect(getUiState().pauseOpen).toBe(true);
    expect(exits).toBe(1);
    handleNativeBack(exit);
    expect(getUiState().pauseOpen).toBe(false);

    // Build / inventory drawers close first.
    setBuildOpen(true);
    handleNativeBack(exit);
    expect(getUiState().buildOpen).toBe(false);
    setInventoryOpen(true);
    handleNativeBack(exit);
    expect(getUiState().inventoryOpen).toBe(false);

    // Dead state and intro phase never open the pause menu.
    setDead(true);
    handleNativeBack(exit);
    expect(getUiState().pauseOpen).toBe(false);
    setDead(false);
    setPhase('intro');
    handleNativeBack(exit);
    expect(exits).toBe(2);
  });

  it('forwards hardware back to open dialogs via the native-back event', () => {
    const target = new EventTarget();
    let fired = 0;
    target.addEventListener(NATIVE_BACK_EVENT, () => {
      fired += 1;
    });
    const prevWindow = globalThis.window;
    const prevDocument = globalThis.document;
    (globalThis as unknown as { window: unknown }).window = target;
    (globalThis as unknown as { document: unknown }).document = {
      querySelector: (selector: string) => (selector === 'dialog[open]' ? {} : null),
    };
    try {
      let exits = 0;
      handleNativeBack(() => {
        exits += 1;
      });
      expect(fired).toBe(1);
      expect(exits).toBe(0);
    } finally {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
      (globalThis as unknown as { document: unknown }).document = prevDocument;
    }
  });
});
