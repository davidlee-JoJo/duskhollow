import { bossArtUrl } from '../app/assets';
import { itemName, rarityLabel } from '../app/format';
import { useT } from '../app/i18n';
import { leaveChapterClearAction, useUi } from '../app/store';
import { sfx } from '../game/audio/Sfx';
import { Modal } from './Modal';

/**
 * D-5 — Chapter 1 settlement dialog (DOM). Opens when the Bellwarden falls and lists the
 * granted rewards (gold, XP, materials, guaranteed item). Its only action returns to Cinderhold.
 */
export function ChapterClearDialog() {
  const t = useT();
  const clear = useUi((s) => s.chapterClear);
  const open = clear !== null;

  const handleReturn = () => {
    sfx.unlock();
    sfx.play('portal');
    leaveChapterClearAction();
  };

  return (
    <Modal open={open} labelledBy="chapter-clear-title" dismissible onClose={handleReturn} className="modal--chapter-clear">
      {clear ? (
        <div className="chapter-clear">
          <header className="chapter-clear__head">
            <span className="chapter-clear__art-wrap" aria-hidden="true">
              <img
                className="chapter-clear__art"
                src={bossArtUrl(3)}
                alt=""
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </span>
            <div className="chapter-clear__head-text">
              <p className="eyebrow">{t('chapter.clear.eyebrow')}</p>
              <h2 id="chapter-clear-title" className="modal__title">
                {t('chapter.clear.title')}
              </h2>
              <p className="chapter-clear__sub">{t('chapter.clear.sub')}</p>
            </div>
          </header>

          <section className="chapter-clear__rewards-block" aria-label={t('chapter.clear.rewards')}>
            <h3 className="section-title">{t('chapter.clear.rewards')}</h3>
            <ul className="chapter-clear__rewards">
              <li>{t('hub.reward.gold', { n: clear.reward.gold })}</li>
              <li>{t('hub.reward.xp', { n: clear.reward.xp })}</li>
              <li>{t('hub.reward.emberDust', { n: clear.reward.emberDust })}</li>
              <li>{t('hub.reward.shard', { n: clear.reward.shard })}</li>
              {clear.reward.item ? (
                <li className="chapter-clear__item">
                  <span className="chapter-clear__rarity">{rarityLabel(t, clear.reward.item.rarity)}</span>{' '}
                  {itemName(t, clear.reward.item)}
                </li>
              ) : null}
            </ul>
            <p className="chapter-clear__meta">
              {clear.firstClear ? t('chapter.clear.firstClear') : t('chapter.clear.replay')} ·{' '}
              {t('chapter.clear.clearCount', { n: clear.clears })}
            </p>
            {clear.reward.levelsGained > 0 ? (
              <p className="chapter-clear__levelup" role="status">
                {t('chapter.clear.levelUp', { level: clear.level })}
              </p>
            ) : null}
            {!clear.reward.item && clear.reward.convertedGold > 0 ? (
              <p className="chapter-clear__note">{t('chapter.clear.itemConverted')}</p>
            ) : null}
          </section>

          <p className="chapter-clear__story">{t('chapter.clear.story')}</p>

          <footer className="chapter-clear__actions">
            <button type="button" className="btn btn--primary" data-autofocus onClick={handleReturn}>
              {t('chapter.clear.returnHub')}
            </button>
          </footer>
        </div>
      ) : null}
    </Modal>
  );
}
