/**
 * D-22: mobile viewport adaptation (iPhone Safari).
 *
 * iOS Safari reports several heights for the same screen (layout viewport, visual viewport,
 * dynamic toolbar). Fixed overlays and the Phaser canvas must share one box, otherwise the
 * battlefield appears shifted to one side after rotation, toolbar collapse or keyboard use.
 *
 * - Keeps `--app-w` / `--app-h` in sync with `window.visualViewport` (or innerWidth/Height).
 * - Fires `appviewportchange` after each sync so the Phaser scale manager can resize immediately.
 * - Clears leftover page scroll after text-input blur (Safari otherwise keeps the viewport
 *   panned/zoomed after the character-name field closes and the whole battle looks offset).
 */

export const APP_VIEWPORT_EVENT = 'appviewportchange';

function readViewport(): { width: number; height: number } {
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  const width = Math.max(1, Math.round(vv?.width ?? window.innerWidth));
  const height = Math.max(1, Math.round(vv?.height ?? window.innerHeight));
  return { width, height };
}

export function syncAppViewport(): { width: number; height: number } {
  const size = readViewport();
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--app-w', `${size.width}px`);
    root.style.setProperty('--app-h', `${size.height}px`);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(APP_VIEWPORT_EVENT));
  }
  return size;
}

/** Reset any accidental page scroll / keyboard pan so the game frame starts at (0, 0). */
export function resetPageOffset(): void {
  if (typeof window === 'undefined') return;
  try {
    window.scrollTo(0, 0);
    document.documentElement.scrollLeft = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollLeft = 0;
    document.body.scrollTop = 0;
  } catch {
    // Ignore: scrollTo can throw in very old WebViews.
  }
}

let installed = false;

export function installViewportSync(): void {
  if (installed || typeof window === 'undefined' || typeof document === 'undefined') return;
  installed = true;

  const schedule = () => {
    syncAppViewport();
    resetPageOffset();
  };
  const delayed = () => {
    window.setTimeout(schedule, 60);
    window.setTimeout(schedule, 320);
  };

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', delayed);
  window.addEventListener('pageshow', delayed);
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', () => {
    // While pinch-zoomed (scale > 1) Safari reports offset scroll positions; do not resize the app
    // from those, only real toolbar/keyboard viewport changes (scale === 1).
    if ((window.visualViewport?.scale ?? 1) <= 1.01) syncAppViewport();
  });
  document.addEventListener('focusout', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const tag = target.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return;
    window.setTimeout(schedule, 60);
    window.setTimeout(schedule, 320);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') delayed();
  });

  syncAppViewport();
}
