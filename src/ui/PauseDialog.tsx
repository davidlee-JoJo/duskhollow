import { useT } from '../app/i18n';
import { AchievementsPanel } from './AchievementsPanel';
import { Modal } from './Modal';
import { SavePanel } from './SavePanel';
import { ControlsList, GameSettings } from './SettingsControls';

interface PauseDialogProps {
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
  onSwitchCharacter: () => void;
  /** D-4: shown outside the hub — travel back to Cinderhold (autosaves). */
  onReturnHub?: () => void;
}

export function PauseDialog({ open, onResume, onRestart, onSwitchCharacter, onReturnHub }: PauseDialogProps) {
  const t = useT();

  return (
    <Modal open={open} labelledBy="pause-title" dismissible onClose={onResume} className="modal--pause">
      <header className="modal__head">
        <p className="eyebrow">{t('pause.eyebrow')}</p>
        <h2 id="pause-title" className="modal__title">
          {t('pause.title')}
        </h2>
      </header>

      <div className="pause__grid">
        <GameSettings t={t} />
        <ControlsList t={t} />
      </div>

      <AchievementsPanel />

      <SavePanel />

      <footer className="pause__actions">
        <p className="pause__hint">{t('pause.restartHint')}</p>
        <button type="button" className="btn" onClick={onSwitchCharacter}>
          {t('pause.switchChar')}
        </button>
        {onReturnHub ? (
          <button type="button" className="btn" onClick={onReturnHub}>
            {t('pause.returnHub')}
          </button>
        ) : null}
        <button type="button" className="btn" onClick={onRestart}>
          {t('pause.restart')}
        </button>
        <button type="button" className="btn btn--primary" data-autofocus onClick={onResume}>
          {t('pause.resume')}
        </button>
      </footer>
    </Modal>
  );
}
