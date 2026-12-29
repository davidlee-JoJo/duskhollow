import { useEffect, useRef, type CSSProperties } from 'react';
import { useT } from '../app/i18n';
import { assetUrl } from '../app/assets';
import { FullscreenButton } from './FullscreenButton';
import { ArrowIcon, VoiceIcon } from './icons';

const TITLE_ART_STYLE: CSSProperties = {
  backgroundImage: `linear-gradient(90deg, rgba(5, 6, 10, 0.94) 0%, rgba(5, 6, 10, 0.84) 22%, rgba(5, 6, 10, 0.44) 46%, rgba(5, 6, 10, 0.08) 72%, rgba(5, 6, 10, 0.3) 100%), linear-gradient(180deg, rgba(5, 6, 10, 0.62) 0%, rgba(5, 6, 10, 0) 26%, rgba(5, 6, 10, 0) 62%, rgba(5, 6, 10, 0.86) 100%), url("${assetUrl('art/title-bg.jpg')}")`,
};

/**
 * D-13: full-screen opening title screen shown on launch before the start menu.
 * The title art's focal knight sits on the right, so the brand block and CTA are
 * left-aligned over the darkened cloud bank. Enter / Space also enters the menu
 * when focus is not on a button (native button activation handles focused buttons).
 * D-15: a secondary button plays the TTS prologue narration for the active locale.
 */
export function TitleScreen({
  open,
  onEnter,
  voicePlaying,
  onToggleVoice,
}: {
  open: boolean;
  onEnter: () => void;
  voicePlaying: boolean;
  onToggleVoice: () => void;
}) {
  const t = useT();
  const ctaRef = useRef<HTMLButtonElement>(null);
  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;

  useEffect(() => {
    if (!open) return;
    ctaRef.current?.focus();
    // When returning from the start menu the closing dialog restores focus to <body>
    // after mount effects; re-focus the CTA on the next task so Enter/Space stay obvious.
    const focusTimer = window.setTimeout(() => ctaRef.current?.focus(), 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      event.preventDefault();
      onEnterRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <section className="title-screen" style={TITLE_ART_STYLE} aria-labelledby="title-screen-name">
      <div className="title-screen__inner">
        <header className="title-screen__brand">
          <img className="title-screen__emblem" src={assetUrl('art/emblem.jpg')} alt="" draggable={false} />
          <p className="eyebrow">{t('start.eyebrow')}</p>
          <h1 id="title-screen-name" className="title-screen__name">
            {t('app.title')}
          </h1>
          <p className="title-screen__sub">{t('app.subtitle')}</p>
          <p className="title-screen__tagline">{t('title.tagline')}</p>
        </header>

        <footer className="title-screen__foot">
          <div className="title-screen__actions">
            <button
              ref={ctaRef}
              type="button"
              className="btn btn--primary btn--cta title-screen__cta"
              onClick={onEnter}
            >
              <span>{t('title.enter')}</span>
              <ArrowIcon className="btn__arrow" />
            </button>
            <button
              type="button"
              className={`btn title-screen__voice${voicePlaying ? ' is-playing' : ''}`}
              aria-pressed={voicePlaying}
              onClick={onToggleVoice}
            >
              <VoiceIcon className="title-screen__voice-icon" />
              <span>{voicePlaying ? t('title.voiceStop') : t('title.voice')}</span>
            </button>
            <FullscreenButton className="title-screen__fullscreen" />
          </div>
          <p className="title-screen__hint">{t('title.pressHint')}</p>
        </footer>
      </div>
    </section>
  );
}
