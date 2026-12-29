import { useEffect, useState } from 'react';
import { useT } from '../app/i18n';
import {
  enterFullscreen,
  exitFullscreen,
  fullscreenModeFor,
  fullscreenSupported,
  isFullscreenActive,
  isStandaloneDisplay,
  isTouchDevice,
  subscribeFullscreen,
} from '../app/fullscreen';

/**
 * D-22: main-menu fullscreen button for touch devices.
 * - Supported browsers: toggles the real Fullscreen API.
 * - iPhone Safari: reveals a short "Share → Add to Home Screen" hint (iOS blocks element fullscreen).
 * - Hidden on desktop (mouse) and when already launched from the Home Screen.
 */
export function FullscreenButton({ className = '' }: { className?: string }) {
  const t = useT();
  const [touch, setTouch] = useState(false);
  const [supported, setSupported] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [active, setActive] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSupported(fullscreenSupported());
      setStandalone(isStandaloneDisplay());
      setActive(isFullscreenActive());
    };
    setTouch(isTouchDevice());
    sync();
    return subscribeFullscreen(sync);
  }, []);

  const mode = fullscreenModeFor(supported, standalone);
  if (!touch || mode === 'hidden') return null;

  const label = mode === 'toggle' && active ? t('fullscreen.exit') : t('fullscreen.enter');

  const handleClick = async () => {
    if (mode === 'hint') {
      setHintOpen((open) => !open);
      return;
    }
    if (active) await exitFullscreen();
    else await enterFullscreen();
    setActive(isFullscreenActive());
  };

  return (
    <span className="fullscreen-control">
      <button
        type="button"
        className={`btn fullscreen-btn ${className}`.trim()}
        aria-pressed={mode === 'toggle' ? active : undefined}
        onClick={handleClick}
      >
        <span className="fullscreen-btn__glyph" aria-hidden="true">
          ⛶
        </span>
        <span>{label}</span>
      </button>
      {hintOpen && mode === 'hint' ? (
        <p className="fullscreen-hint" role="status">
          {t('fullscreen.iosHint')}
        </p>
      ) : null}
    </span>
  );
}
