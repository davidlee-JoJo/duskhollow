import type { CSSProperties } from 'react';
import { useT } from '../app/i18n';
import { useUi } from '../app/store';
import { assetUrl } from '../app/assets';
import { FullscreenButton } from './FullscreenButton';
import { ArrowIcon } from './icons';
import { Modal } from './Modal';
import { ControlsList, LanguageChooser } from './SettingsControls';

const START_ART_STYLE: CSSProperties = {
  backgroundImage: `linear-gradient(90deg, rgba(5, 6, 10, 0.9) 0%, rgba(5, 6, 10, 0.68) 38%, rgba(5, 6, 10, 0.22) 72%, rgba(5, 6, 10, 0.42) 100%), linear-gradient(180deg, rgba(5, 6, 10, 0.5) 0%, rgba(5, 6, 10, 0) 22%, rgba(5, 6, 10, 0) 74%, rgba(5, 6, 10, 0.72) 100%), url("${assetUrl('art/title-bg.jpg')}")`,
};

export function StartDialog({
  open,
  onEnter,
  onBack,
}: {
  open: boolean;
  onEnter: () => void;
  onBack: () => void;
}) {
  const t = useT();
  const touchControls = useUi((s) => s.settings.touchControls);

  return (
    <Modal
      open={open}
      labelledBy="start-title"
      dismissible
      onClose={onBack}
      className="modal--start modal--art"
      style={open ? START_ART_STYLE : undefined}
    >
      <div className="start">
        <header className="start__head">
          <img className="start__emblem" src={assetUrl('art/emblem.jpg')} alt="" draggable={false} />
          <p className="eyebrow">{t('start.eyebrow')}</p>
          <h1 id="start-title" className="start__title">
            {t('app.title')}
          </h1>
          <p className="start__subtitle">{t('app.subtitle')}</p>
          <p className="start__tag">{t('app.prototypeTag')}</p>
          <p className="start__pitch">{t('start.pitch')}</p>
        </header>

        <div className="start__grid">
          <section className="start__col" aria-label={t('start.setupHeading')}>
            <h2 className="section-title">{t('start.setupHeading')}</h2>
            <LanguageChooser t={t} />
            <p className="start__mode">
              {t(touchControls ? 'start.controlNoteTouch' : 'start.controlNote')}
            </p>
          </section>
          <section className="start__col" aria-label={t('controls.heading')}>
            <ControlsList t={t} compact />
          </section>
        </div>

        <footer className="start__footer">
          <p className="start__footnote">{t('start.footnote')}</p>
          <div className="start__actions">
            <FullscreenButton className="start__fullscreen" />
            <button type="button" className="btn" onClick={onBack}>
              {t('start.backToTitle')}
            </button>
            <button type="button" className="btn btn--primary btn--cta" data-autofocus onClick={onEnter}>
              <span>{t('start.cta')}</span>
              <ArrowIcon className="btn__arrow" />
            </button>
          </div>
        </footer>
      </div>
    </Modal>
  );
}
