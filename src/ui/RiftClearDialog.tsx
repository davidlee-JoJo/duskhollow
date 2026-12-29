import { BOSS_ART_IDS, bossArtSrc } from '../app/assets';
import { itemName, rarityLabel } from '../app/format';
import { useT } from '../app/i18n';
import { leaveRiftClearAction, useUi } from '../app/store';
import { BOSSES } from '../content/chapter';
import { RIFT_AFFIXES, RIFT_OATH_STONES, riftTierRoman } from '../content/rift';
import { sfx } from '../game/audio/Sfx';
import { Modal } from './Modal';

/**
 * D-10 — Gloam Rift settlement dialog (DOM, opens when the echo boss falls).
 * Lists the tier, the run's affixes, granted rewards and the new best tier; the only action
 * returns to Cinderhold and clears the transient run.
 */
export function RiftClearDialog() {
  const t = useT();
  const clear = useUi((s) => s.riftClear);
  const open = clear !== null;
  const bossDef = clear ? BOSSES[clear.bossId] : null;

  const handleReturn = () => {
    sfx.unlock();
    sfx.play('portal');
    leaveRiftClearAction();
  };

  return (
    <Modal
      open={open}
      labelledBy="rift-clear-title"
      dismissible
      onClose={handleReturn}
      className="modal--chapter-clear modal--rift-clear"
    >
      {clear && bossDef ? (
        <div className="chapter-clear rift-clear" data-tier={clear.tier}>
          <header className="chapter-clear__head">
            <span className="chapter-clear__art-wrap">
              {BOSS_ART_IDS.has(clear.bossId) ? (
                <img
                  className="chapter-clear__art"
                  src={bossArtSrc(clear.bossId, 3)}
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
              <p className="eyebrow">{t(clear.extracted ? 'rift.extract.eyebrow' : 'rift.clear.eyebrow')}</p>
              <h2 id="rift-clear-title" className="modal__title">
                {t(clear.extracted ? 'rift.extract.title' : 'rift.clear.title')}
              </h2>
              <p className="chapter-clear__sub">
                {clear.extracted
                  ? t('rift.extract.sub', {
                      tier: riftTierRoman(clear.tier),
                      boss: t(bossDef.nameKey),
                      depth: clear.depth,
                    })
                  : t('rift.clear.sub', { tier: riftTierRoman(clear.tier), boss: t(bossDef.nameKey) })}
              </p>
            </div>
          </header>

          <section className="rift-clear__affixes" aria-label={t('rift.clear.affixes')}>
            <h3 className="section-title">{t('rift.clear.affixes')}</h3>
            <ul className="rift-clear__affix-list">
              {clear.affixes.map((id) => (
                <li key={id} title={t(RIFT_AFFIXES[id].descKey)}>
                  {t(RIFT_AFFIXES[id].nameKey)}
                </li>
              ))}
            </ul>
          </section>

          <section className="chapter-clear__rewards-block" aria-label={t('chapter.clear.rewards')}>
            <h3 className="section-title">{t('chapter.clear.rewards')}</h3>
            <ul className="chapter-clear__rewards">
              <li>{t('hub.reward.gold', { n: clear.reward.gold })}</li>
              <li>{t('hub.reward.xp', { n: clear.reward.xp })}</li>
              <li>{t('hub.reward.emberDust', { n: clear.reward.emberDust })}</li>
              <li>{t('hub.reward.shard', { n: clear.reward.shard })}</li>
              <li>{t('hub.reward.gloamResidue', { n: clear.reward.gloamResidue })}</li>
              {clear.reward.item ? (
                <li className="chapter-clear__item">
                  <span className="chapter-clear__rarity">{rarityLabel(t, clear.reward.item.rarity)}</span>{' '}
                  {itemName(t, clear.reward.item)}
                </li>
              ) : null}
            </ul>
            <p className="chapter-clear__meta">
              {clear.extracted
                ? t('rift.extract.banked')
                : clear.firstClear
                  ? t('rift.clear.newBest')
                  : t('rift.clear.replay')}{' '}
              · {t('rift.clear.record', { best: clear.bestTier, clears: clear.clears })}
              {clear.depth > 0 ? <> · {t('rift.clear.depth', { n: clear.depth })}</> : null}
              {clear.oathStone ? (
                <> · {t('rift.clear.oath', { name: t(RIFT_OATH_STONES[clear.oathStone].nameKey) })}</>
              ) : null}
            </p>
            {clear.reward.levelsGained > 0 ? (
              <p className="chapter-clear__levelup" role="status">
                {t('chapter.clear.levelUp', { level: clear.level })}
              </p>
            ) : null}
            {clear.paragonGained > 0 ? (
              <p className="chapter-clear__levelup" role="status">
                {t('rift.clear.paragon', { n: clear.paragonGained, paragon: clear.paragon })}
              </p>
            ) : null}
            {!clear.reward.item && clear.reward.convertedGold > 0 ? (
              <p className="chapter-clear__note">
                {t('chapter.clear.itemConverted', { n: clear.reward.convertedGold })}
              </p>
            ) : null}
          </section>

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
