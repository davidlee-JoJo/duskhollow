import { ACHIEVEMENT_LIST, achievementById } from '../content/achievements';
import { selectTitleAction, useUi } from '../app/store';
import { useT } from '../app/i18n';

/** D-23 (B): pause-menu achievements list + selectable titles. */
export function AchievementsPanel() {
  const t = useT();
  const achievements = useUi((s) => s.achievements);
  const unlocked = new Set(achievements.unlocked);
  const current = achievementById(achievements.titleId);

  return (
    <section className="achievements" aria-label={t('achievement.heading')}>
      <h3 className="section-title">{t('achievement.heading')}</h3>
      <p className="achievements__hint">{t('achievement.hint')}</p>
      <p className="achievements__current">
        {t('achievement.currentTitle', { name: current ? t(current.titleKey) : '—' })}
      </p>
      <ul className="achievements__list">
        {ACHIEVEMENT_LIST.map((def) => {
          const on = unlocked.has(def.id);
          const selected = achievements.titleId === def.id;
          return (
            <li key={def.id} className={`achievements__item${on ? ' is-unlocked' : ''}`}>
              <div className="achievements__info">
                <span className="achievements__name">{t(def.nameKey)}</span>
                <span className="achievements__desc">{t(def.descKey)}</span>
              </div>
              {on ? (
                <button
                  type="button"
                  className={`btn btn--small${selected ? ' is-active' : ''}`}
                  aria-pressed={selected}
                  onClick={() => selectTitleAction(selected ? null : def.id)}
                >
                  {selected ? t('achievement.clearTitle') : t('achievement.selectTitle')}
                </button>
              ) : (
                <span className="achievements__locked">{t('achievement.locked')}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
