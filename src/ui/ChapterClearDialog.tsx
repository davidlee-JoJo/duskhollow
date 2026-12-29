import { BOSS_ART_IDS, bossArtSrc, chapterClearArtUrl } from '../app/assets';
import { itemName, rarityLabel } from '../app/format';
import { useT } from '../app/i18n';
import { leaveChapterClearAction, useUi } from '../app/store';
import { CHAPTER_DEFS } from '../content/chapter';
import { sfx } from '../game/audio/Sfx';
import { Modal } from './Modal';

/**
 * D-5 / D-7 — Chapter settlement dialog (DOM). Opens when a chapter boss falls and lists the
 * granted rewards (gold, XP, materials, guaranteed item). Copy and boss art come from
 * `CHAPTER_DEFS[clear.chapterId]`; its only action returns to Cinderhold.
 */
export function ChapterClearDialog() {
  const t = useT();
  const clear = useUi((s) => s.chapterClear);
  const open = clear !== null;
  const def = clear ? CHAPTER_DEFS[clear.chapterId] : null;

  const handleReturn = () => {
    sfx.unlock();
    sfx.play('portal');
    leaveChapterClearAction();
  };

  return (
    <Modal open={open} labelledBy="chapter-clear-title" dismissible onClose={handleReturn} className="modal--chapter-clear">
      {clear && def ? (
        <div className="chapter-clear" data-chapter={def.id}>
          <div className="chapter-clear__banner-wrap">
            <img
              className="chapter-clear__banner"
              src={chapterClearArtUrl(def.id)}
              alt=""
              draggable={false}
              onError={(e) => {
                e.currentTarget.parentElement?.style.setProperty('display', 'none');
              }}
            />
          </div>
          <header className="chapter-clear__head">
            <span className="chapter-clear__art-wrap" aria-hidden="true">
              {BOSS_ART_IDS.has(def.boss.id) ? (
                <img
                  className="chapter-clear__art"
                  src={bossArtSrc(def.boss.id, 3)}
                  alt=""
                  draggable={false}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span className="chapter-clear__sigil">✦</span>
              )}
            </span>
            <div className="chapter-clear__head-text">
              <p className="eyebrow">{t(def.clearCopy.eyebrowKey)}</p>
              <h2 id="chapter-clear-title" className="modal__title">
                {t(def.clearCopy.titleKey)}
              </h2>
              <p className="chapter-clear__sub">{t(def.clearCopy.subKey)}</p>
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
            {clear.paragonGained > 0 ? (
              <p className="chapter-clear__levelup" role="status">
                {t('chapter.clear.paragon', { n: clear.paragonGained, paragon: clear.paragon })}
              </p>
            ) : null}
            {!clear.reward.item && clear.reward.convertedGold > 0 ? (
              <p className="chapter-clear__note">
                {t('chapter.clear.itemConverted', { n: clear.reward.convertedGold })}
              </p>
            ) : null}
          </section>

          <p className="chapter-clear__story">{t(def.clearCopy.storyKey)}</p>

          <footer className="chapter-clear__actions">
            <button type="button" className="btn btn--primary" data-autofocus onClick={handleReturn}>
              {def.id === 'ch4' ? t('chapter.clear.faceFirstFlame') : t('chapter.clear.returnHub')}
            </button>
          </footer>
        </div>
      ) : null}
    </Modal>
  );
}
