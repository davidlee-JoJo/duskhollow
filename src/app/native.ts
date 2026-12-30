import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { StatusBar } from '@capacitor/status-bar';
import { audioDirector } from '../game/audio/AudioDirector';
import { getUiState, setBuildOpen, setInventoryOpen, setPauseOpen } from './store';

/**
 * D-27 — Android native shell (Capacitor WebView).
 *
 * Only runs when Capacitor reports a native platform; on the web build every function is a no-op.
 *  - Landscape lock (sensorLandscape is also set in AndroidManifest.xml as a belt-and-braces default).
 *  - Immersive edge-to-edge: status bar hidden (MainActivity also hides navigation bars).
 *  - Hardware back button: closes the top modal, then overlays, then pause/menu, then exits on hub.
 *  - App lifecycle: background pauses audio + (outside the hub) opens the pause dialog.
 */

let initialised = false;

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** Custom event consumed by Modal.tsx to dismiss dismissible dialogs on hardware back. */
export const NATIVE_BACK_EVENT = 'duskhollow:native-back';

export function handleNativeBack(exitApp: () => void): void {
  if (typeof document !== 'undefined' && typeof window !== 'undefined' && document.querySelector('dialog[open]')) {
    window.dispatchEvent(new Event(NATIVE_BACK_EVENT));
    return;
  }
  const s = getUiState();
  if (s.phase !== 'playing') {
    exitApp();
    return;
  }
  if (s.dead) return;
  if (s.buildOpen) {
    setBuildOpen(false);
    return;
  }
  if (s.inventoryOpen) {
    setInventoryOpen(false);
    return;
  }
  if (s.pauseOpen) {
    setPauseOpen(false);
    return;
  }
  if (s.zoneId === 'hub') {
    exitApp();
    return;
  }
  setPauseOpen(true);
}

async function applyImmersive(): Promise<void> {
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.hide();
  } catch {
    // Status bar plugin is optional; native MainActivity also hides system bars.
  }
}

export async function initNativeShell(): Promise<void> {
  if (initialised || !isNativePlatform()) return;
  initialised = true;
  try {
    document.documentElement.dataset.native = 'android';
  } catch {
    // Ignore DOM failures.
  }
  await applyImmersive();
  try {
    await ScreenOrientation.lock({ orientation: 'landscape' });
  } catch {
    // Manifest sensorLandscape still keeps the app in landscape.
  }
  try {
    await App.addListener('backButton', () => {
      handleNativeBack(() => {
        void App.exitApp();
      });
    });
    await App.addListener('appStateChange', ({ isActive }) => {
      audioDirector.setPageHidden(!isActive);
      if (!isActive) {
        const s = getUiState();
        if (
          s.phase === 'playing' &&
          s.zoneId !== 'hub' &&
          !s.dead &&
          !s.pauseOpen &&
          !s.buildOpen &&
          !s.inventoryOpen
        ) {
          setPauseOpen(true);
        }
      } else {
        void applyImmersive();
      }
    });
  } catch {
    // Listener registration is best-effort.
  }
}
