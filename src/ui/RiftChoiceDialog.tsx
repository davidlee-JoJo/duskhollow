import { useT } from '../app/i18n';
import { decideRiftChoiceAction, useUi } from '../app/store';
import { sfx } from '../game/audio/Sfx';
import { RIFT_DEPTH, riftExtractRewardMult, riftTierRoman } from '../content/rift';
import { Modal } from './Modal';

/**
 * D-25 (D) — Rift 2.0 stability / deepen choice.
 * Opens after each cleared elite wave: bank the accumulated rewards (extract) or deepen the rift
 * for higher enemy scaling, higher reward multipliers and bonus loot item level.
 * Non-dismissible: the simulation stays paused until one of the two choices is made.
 */
export function RiftChoiceDialog() {
  const t = useT();
  const choice = useUi((s) => s.riftChoice);
  const open = choice !== null;

  const decide = (decision: 'deepen' | 'bank') => {
    sfx.unlock();
    sfx.play(decision === 'deepen' ? 'portal' : 'questComplete');
    decideRiftChoiceAction(decision);
  };

  const depth = choice?.depth ?? 0;
  const nextDepth = depth + 1;
  const bankPct = Math.round(riftExtractRewardMult(depth) * 100);
  const bossNext = choice ? choice.wave >= choice.total : false;

  return (
    <Modal open={open} labelledBy="rift-choice-title" dismissible={false} className="modal--rift modal--rift-choice">
      {choice ? (
        <div className="rift-choice">
          <header className="rift-choice__head">
            <p className="eyebrow">{t('rift.choice.eyebrow')}</p>
            <h2 id="rift-choice-title" className="modal__title">
              {t('rift.choice.title')}
            </h2>
            <p className="rift-choice__sub">
              {t('rift.choice.sub', {
                tier: riftTierRoman(choice.tier),
                wave: choice.wave,
                total: choice.total,
                depth,
              })}
            </p>
          </header>

          <div className="rift-choice__options">
            <section className="rift-option rift-option--bank" aria-label={t('rift.choice.bank')}>
              <h3 className="rift-option__title">{t('rift.choice.bank')}</h3>
              <p className="rift-option__desc">{t('rift.choice.bankDesc')}</p>
              <p className="rift-option__preview">{t('rift.choice.bankPreview', { pct: bankPct })}</p>
              <button
                type="button"
                className="btn btn--primary rift-option__btn"
                data-autofocus
                onClick={() => decide('bank')}
              >
                {t('rift.choice.bankBtn')}
              </button>
            </section>

            <section className="rift-option rift-option--deepen" aria-label={t('rift.choice.deepen')}>
              <h3 className="rift-option__title">{t('rift.choice.deepen')}</h3>
              <p className="rift-option__desc">{t('rift.choice.deepenDesc')}</p>
              <p className="rift-option__preview">
                {t('rift.choice.deepenPreview', {
                  depth: nextDepth,
                  hp: Math.round(RIFT_DEPTH.hpPerStack * 100),
                  dmg: Math.round(RIFT_DEPTH.dmgPerStack * 100),
                  reward: Math.round(RIFT_DEPTH.rewardPerStack * 100),
                })}
              </p>
              {bossNext ? <p className="rift-option__warn">{t('rift.choice.bossNext')}</p> : null}
              <button type="button" className="btn rift-option__btn" onClick={() => decide('deepen')}>
                {t('rift.choice.deepenBtn')}
              </button>
            </section>
          </div>

          <p className="rift-choice__note">{t('rift.choice.note')}</p>
        </div>
      ) : null}
    </Modal>
  );
}
