import { useT } from '../app/i18n';
import { Modal } from './Modal';

interface DeathDialogProps {
  open: boolean;
  wave: number;
  kills: number;
  bestWave: number;
  onRise: () => void;
}

export function DeathDialog({ open, wave, kills, bestWave, onRise }: DeathDialogProps) {
  const t = useT();

  return (
    <Modal open={open} labelledBy="death-title" dismissible={false} className="modal--death">
      <div className="death">
        <p className="eyebrow eyebrow--danger">{t('death.eyebrow')}</p>
        <h2 id="death-title" className="death__title">
          {t('death.title')}
        </h2>
        <p className="death__body">{t('death.body', { wave, kills })}</p>
        {bestWave > 0 ? <p className="death__best">{t('death.best', { n: bestWave })}</p> : null}
        <div className="death__ornament" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <button type="button" className="btn btn--primary btn--cta" data-autofocus onClick={onRise}>
          {t('death.cta')}
        </button>
        <p className="death__hint">{t('death.hint')}</p>
      </div>
    </Modal>
  );
}
