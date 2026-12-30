/**
 * D-22: fullscreen helpers for the mobile build.
 *
 * - Android Chrome / iPad Safari / desktop support the Element Fullscreen API and can toggle it.
 * - iPhone Safari does not allow arbitrary web pages to enter fullscreen; there the main-menu
 *   button shows a short "add to Home Screen" hint instead (the web app manifest + apple meta
 *   tags make a Home Screen launch run fullscreen).
 */

import { Capacitor } from '@capacitor/core';

type FsDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FsElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export type FullscreenMode = 'hidden' | 'toggle' | 'hint';

/** Pure decision helper (unit-tested): already standalone hides the button entirely. */
export function fullscreenModeFor(supported: boolean, standalone: boolean): FullscreenMode {
  if (standalone) return 'hidden';
  return supported ? 'toggle' : 'hint';
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (typeof window.matchMedia === 'function') {
      if (window.matchMedia('(pointer: coarse)').matches) return true;
      if (window.matchMedia('(hover: none) and (pointer: none)').matches) return true;
    }
  } catch {
    // Fall through to touch-points check.
  }
  return (navigator.maxTouchPoints ?? 0) > 0 && typeof window.matchMedia === 'function'
    ? window.matchMedia('(hover: none)').matches
    : false;
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  // D-27: the Capacitor Android shell is always immersive full-screen; hide the web fullscreen button.
  try {
    if (Capacitor.isNativePlatform()) return true;
  } catch {
    // Ignore native bridge failures.
  }
  try {
    if (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches
    ) {
      return true;
    }
  } catch {
    // Ignore unsupported display-mode media queries.
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true;
}

export function fullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FsDocument;
  const root = document.documentElement as FsElement | null;
  if (!root) return false;
  const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? false;
  const request = root.requestFullscreen ?? root.webkitRequestFullscreen;
  return Boolean(enabled && typeof request === 'function');
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FsDocument;
  return Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null);
}

export async function enterFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement as FsElement;
  try {
    if (typeof root.requestFullscreen === 'function') {
      await root.requestFullscreen({ navigationUI: 'hide' });
      return true;
    }
    if (typeof root.webkitRequestFullscreen === 'function') {
      await root.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // User gesture denied or API restricted (e.g. iPhone Safari).
  }
  return false;
}

export async function exitFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  const doc = document as FsDocument;
  try {
    if (typeof doc.exitFullscreen === 'function' && doc.fullscreenElement) {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function' && doc.webkitFullscreenElement) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore: already exited or restricted.
  }
}

export function subscribeFullscreen(onChange: () => void): () => void {
  if (typeof document === 'undefined') return () => undefined;
  document.addEventListener('fullscreenchange', onChange);
  document.addEventListener('webkitfullscreenchange', onChange);
  return () => {
    document.removeEventListener('fullscreenchange', onChange);
    document.removeEventListener('webkitfullscreenchange', onChange);
  };
}
