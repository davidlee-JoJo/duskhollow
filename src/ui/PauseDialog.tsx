import { useState } from 'react';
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

type PauseTab = 'settings' | 'save' | 'achievements' | 'controls';

export function PauseDialog({ open, onResume, onRestart, onSwitchCharacter, onReturnHub }: PauseDialogProps) {
  const t = useT();
  const [tab, setTab] = useState<PauseTab>('settings');
  const tabs: { id: PauseTab; label: string }[] = [
    { id: 'settings', label: t('settings.heading') },
    { id: 'save', label: t('save.heading') },
    { id: 'achievements', label: t('achievement.heading') },
    { id: 'controls', label: t('controls.heading') },
  ];
  const panelClass = (id: PauseTab, extra: string): string =>
    `pause__panel pause__panel--${extra}${tab === id ? ' is-mobile-active' : ''}`;

  return (
    <Modal open={open} labelledBy="pause-title" dismissible onClose={onResume} className="modal--pause">
      <header className="modal__head">
        <p className="eyebrow">{t('pause.eyebrow')}</p>
        <h2 id="pause-title" className="modal__title">
          {t('pause.title')}
        </h2>
      </header>

      {/* D-28: short phone-landscape pause menu keeps each section on one tab so nothing scrolls. */}
      <div className="pause-tabs" role="tablist" aria-label={t('pause.tabsLabel')}>
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`pause-tab${tab === item.id ? ' is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="pause__grid">
        <div className={panelClass('settings', 'settings')}>
          <GameSettings t={t} />
        </div>
        <div className={panelClass('controls', 'controls')}>
          <ControlsList t={t} />
        </div>
      </div>

      <div className={panelClass('achievements', 'achievements')}>
        <AchievementsPanel />
      </div>

      <div className={panelClass('save', 'save')}>
        <SavePanel />
      </div>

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
