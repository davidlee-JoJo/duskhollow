import { useEffect, useRef, type CSSProperties } from 'react';
import { useT } from '../app/i18n';
import { assetUrl } from '../app/assets';
import { ArrowIcon } from './icons';

const TITLE_ART_STYLE: CSSProperties = {
  backgroundImage: `linear-gradient(90deg, rgba(5, 6, 10, 0.94) 0%, rgba(5, 6, 10, 0.84) 22%, rgba(5, 6, 10, 0.44) 46%, rgba(5, 6, 10, 0.08) 72%, rgba(5, 6, 10, 0.3) 100%), linear-gradient(180deg, rgba(5, 6, 10, 0.62) 0%, rgba(5, 6, 10, 0) 26%, rgba(5, 6, 10, 0) 62%, rgba(5, 6, 10, 0.86) 100%), url("${assetUrl('art/title-bg.jpg')}")`,
};

/**
 * D-13: full-screen opening title screen shown on launch before the start menu.
 * The title art's focal knight sits on the right, so the brand block and CTA are
 * left-aligned over the darkened cloud bank. Enter / Space also enters the menu.
 */
export function TitleScreen({ open, onEnter }: { open: boolean; onEnter: () => void }) {
  const t = useT();
  const ctaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    ctaRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onEnter();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onEnter]);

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
          <button
            ref={ctaRef}
            type="button"
            className="btn btn--primary btn--cta title-screen__cta"
            onClick={onEnter}
          >
            <span>{t('title.enter')}</span>
            <ArrowIcon className="btn__arrow" />
          </button>
          <p className="title-screen__hint">{t('title.pressHint')}</p>
        </footer>
      </div>
    </section>
  );
}
