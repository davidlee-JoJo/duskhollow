import { useEffect, useState } from 'react';
import { useT } from '../app/i18n';
import { startRiftAction, useUi } from '../app/store';
import {
  RIFT_AFFIXES,
  RIFT_AFFIX_IDS,
  RIFT_OATH_STONES,
  RIFT_OATH_STONE_IDS,
  RIFT_TIERS,
  riftTierDef,
  riftTierRoman,
  type RiftOathStoneId,
} from '../content/rift';
import { sfx } from '../game/audio/Sfx';
import { isRiftTierCleared, isRiftUnlocked, maxUnlockedRiftTier } from '../game/sim/rift';
import { Modal } from './Modal';

interface RiftDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * D-10 — Gloam Rift tier select (opened from Cinderhold's travel bar or Sister Elowen).
 * Locked until Chapter 4 is cleared; tiers I–X unlock one after another as new best tiers are cleared.
 * Entering rolls a deterministic run (arena module, echo boss, 3–5 affixes, elite waves) and switches the
 * game to `zoneId = 'rift'`.
 */
export function RiftDialog({ open, onClose }: RiftDialogProps) {
  const t = useT();
  const chapter = useUi((s) => s.chapter);
  const unlocked = isRiftUnlocked(chapter);
  const maxTier = maxUnlockedRiftTier(chapter);
  const [selected, setSelected] = useState(1);
  /** D-25 (D): chosen oath stone (null = no oath); steers materials / item slot / rarity. */
  const [oathStone, setOathStone] = useState<RiftOathStoneId | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelected(maxTier > 0 ? Math.min(maxTier, Math.max(1, chapter.riftBestTier || 1)) : 1);
    setOathStone(null);
  }, [open, maxTier, chapter.riftBestTier]);

  const tier = Math.max(1, Math.min(maxTier > 0 ? maxTier : 1, selected));
  const def = riftTierDef(tier);
  const cleared = isRiftTierCleared(chapter, tier);
  const selectable = unlocked && tier <= maxTier;

  const handleClose = () => {
    sfx.play('uiClose');
    onClose();
  };

  const handleEnter = () => {
    if (!selectable) return;
    sfx.unlock();
    sfx.play('portal');
    const ok = startRiftAction(tier, oathStone);
    if (ok) onClose();
  };

  return (
    <Modal open={open} labelledBy="rift-title" dismissible onClose={handleClose} className="modal--rift">
      <div className="rift-dialog">
        <header className="rift-dialog__head">
          <p className="eyebrow">{t('rift.eyebrow')}</p>
          <h2 id="rift-title" className="modal__title">
            {t('rift.title')}
          </h2>
          <p className="rift-dialog__sub">{t('rift.sub')}</p>
        </header>

        {!unlocked ? (
          <section className="rift-dialog__locked">
            <p className="hub-card__desc">{t('rift.locked')}</p>
            <footer className="rift-dialog__actions">
              <button type="button" className="btn btn--primary" data-autofocus onClick={handleClose}>
                {t('rift.close')}
              </button>
            </footer>
          </section>
        ) : (
          <>
            <section className="rift-dialog__tiers" aria-label={t('rift.tierLabel')}>
              {RIFT_TIERS.map((n) => {
                const openTier = n <= maxTier;
                const done = isRiftTierCleared(chapter, n);
                const active = n === tier;
                return (
                  <button
                    key={n}
                    type="button"
                    className={`rift-tier${active ? ' is-selected' : ''}${done ? ' is-cleared' : ''}`}
                    disabled={!openTier}
                    aria-pressed={active}
                    onClick={() => {
                      sfx.play('uiClick');
                      setSelected(n);
                    }}
                  >
                    <span className="rift-tier__roman">{riftTierRoman(n)}</span>
                    <span className="rift-tier__state" aria-hidden="true">
                      {done ? '✓' : openTier ? '✦' : '—'}
                    </span>
                    <span className="visually-hidden">
                      {done ? t('rift.tierClearedLabel') : openTier ? t('rift.tierOpenLabel') : t('rift.tierLockedLabel')}
                    </span>
                  </button>
                );
              })}
            </section>

            <section className={`rift-detail${cleared ? ' is-cleared' : ''}`} aria-label={t('rift.detailLabel')}>
              <div className="rift-detail__head">
                <h3 className="section-title">{t('rift.tierTitle', { tier: riftTierRoman(tier) })}</h3>
                <span className="rift-detail__badge">
                  {cleared ? t('rift.clearedBadge') : t('rift.newTierBadge')}
                </span>
              </div>
              <dl className="rift-detail__stats">
                <div>
                  <dt>{t('rift.stat.enemy')}</dt>
                  <dd>{t('rift.stat.enemyValue', { hp: def.enemyHpMult.toFixed(2), dmg: def.enemyDmgMult.toFixed(2) })}</dd>
                </div>
                <div>
                  <dt>{t('rift.stat.waves')}</dt>
                  <dd>{t('rift.stat.wavesValue', { n: def.eliteWaves + 1 })}</dd>
                </div>
                <div>
                  <dt>{t('rift.stat.affixes')}</dt>
                  <dd>{t('rift.stat.affixesValue', { n: def.affixCount })}</dd>
                </div>
                <div>
                  <dt>{t('rift.stat.ilvl')}</dt>
                  <dd>{t('rift.stat.ilvlValue', { n: def.itemIlvl })}</dd>
                </div>
              </dl>
              <p className="rift-detail__reward">
                {t('rift.rewardPreview', {
                  gold: def.gold,
                  xp: def.xp,
                  residue: def.gloamResidue,
                })}
              </p>
              {!cleared ? <p className="rift-detail__hint">{t('rift.firstClearHint')}</p> : null}
              <p className="rift-detail__depth">{t('rift.depthInfo')}</p>
              <p className="rift-dialog__note">
                {t('rift.runsNote', { clears: chapter.riftClears, best: chapter.riftBestTier })}
              </p>
            </section>

            <section className="rift-dialog__oath-block" aria-label={t('rift.oathLabel')}>
              <div className="rift-dialog__oath-head">
                <h3 className="section-title">{t('rift.oathLabel')}</h3>
                <span className="rift-dialog__oath-hint">{t('rift.oathHint')}</span>
              </div>
              <div className="rift-oath-grid" role="group" aria-label={t('rift.oathLabel')}>
                {RIFT_OATH_STONE_IDS.map((id) => {
                  const stone = RIFT_OATH_STONES[id];
                  const active = oathStone === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`rift-oath${active ? ' is-selected' : ''}`}
                      aria-pressed={active}
                      onClick={() => {
                        sfx.play('uiClick');
                        setOathStone(active ? null : id);
                      }}
                    >
                      <span className="rift-oath__name">{t(stone.nameKey)}</span>
                      <span className="rift-oath__desc">{t(stone.descKey)}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <details className="rift-dialog__affix-block">
              <summary className="rift-dialog__affix-summary">
                {t('rift.affixPoolLabel')} · {RIFT_AFFIX_IDS.length}
              </summary>
              <ul className="rift-affix-list">
                {RIFT_AFFIX_IDS.map((id) => (
                  <li key={id}>
                    <strong>{t(RIFT_AFFIXES[id].nameKey)}</strong> — {t(RIFT_AFFIXES[id].descKey)}
                  </li>
                ))}
              </ul>
            </details>

            <footer className="rift-dialog__actions">
              <button type="button" className="btn" onClick={handleClose}>
                {t('rift.close')}
              </button>
              <button type="button" className="btn btn--primary" data-autofocus disabled={!selectable} onClick={handleEnter}>
                {t('rift.enter', { tier: riftTierRoman(tier) })}
              </button>
            </footer>
          </>
        )}
      </div>
    </Modal>
  );
}
