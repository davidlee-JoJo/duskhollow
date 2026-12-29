import { describe, expect, it } from 'vitest';
import { fullscreenModeFor } from './fullscreen';

describe('D-22 fullscreen mode helper', () => {
  it('hides the button when already running as an installed standalone app', () => {
    expect(fullscreenModeFor(true, true)).toBe('hidden');
    expect(fullscreenModeFor(false, true)).toBe('hidden');
  });

  it('toggles fullscreen when the browser supports the Fullscreen API', () => {
    expect(fullscreenModeFor(true, false)).toBe('toggle');
  });

  it('shows the Home Screen hint on browsers without element fullscreen (iPhone Safari)', () => {
    expect(fullscreenModeFor(false, false)).toBe('hint');
  });
});
