import { useEffect, useState } from 'react';
import { endingArtUrl } from '../app/assets';
import { useT } from '../app/i18n';
import { chooseEndingAction, getUiState, leaveEndingAction, useUi } from '../app/store';
import { ENDINGS, ENDING_ORDER, type EndingId } from '../content/endings';
import { sfx } from '../game/audio/Sfx';
import { endingVoiceFile, voiceOver } from '../game/audio/voice';
import { Modal } from './Modal';

/**
 * D-9 — Three-ending choice at the Ashen Throne (DOM, opens after the Chapter 4 settlement).
 * Step 1: pick one of three ending cards (key art + name + summary). Step 2: confirm the pick
 * (full epilogue). Step 3: the chosen ending is recorded in `ChapterState.ending` / `endings`
 * and shown with its key art; the only action returns to Cinderhold. Closing early (Esc / close)
 * skips the choice for this clear — replaying Chapter 4 lets the player collect the others.
 */
export function EndingDialog() {
  const t = useT();
  const open = useUi((s) => s.endingOpen);
  const chosen = useUi((s) => s.endingChosen);
  const chapter = useUi((s) => s.chapter);
  const [selected, setSelected] = useState<EndingId | null>(null);

  useEffect(() => {
    if (open) setSelected(null);
  }, [open]);

  // D-26: play the chosen ending's narration once (voice ducks music via AudioDirector).
  useEffect(() => {
    if (!open || !chosen) return;
    voiceOver.play(endingVoiceFile(chosen, getUiState().settings.locale));
    return () => {
      voiceOver.stop();
    };
  }, [open, chosen]);

  const handlePick = (id: EndingId) => {
    sfx.unlock();
    sfx.play('uiClick');
    setSelected(id);
  };

  const handleConfirm = () => {
    if (!selected) return;
    sfx.play('questComplete');
    chooseEndingAction(selected);
  };

  const handleBack = () => {
    sfx.play('uiClose');
    setSelected(null);
  };

  const handleLeave = () => {
    sfx.unlock();
    sfx.play('portal');
    leaveEndingAction();
  };

  const finalDef = chosen ? ENDINGS[chosen] : null;
  const pendingDef = !finalDef && selected ? ENDINGS[selected] : null;

  return (
    <Modal open={open} labelledBy="ending-title" dismissible onClose={handleLeave} className="modal--ending">
      <div className="ending" data-ending={chosen ?? selected ?? 'choice'}>
        {finalDef ? (
          <div className="ending__result">
            <p className="eyebrow">{t('ending.finalEyebrow')}</p>
            <h2 id="ending-title" className="modal__title">
              {t(finalDef.nameKey)}
            </h2>
            <p className="ending__epithet">{t(finalDef.titleKey)}</p>
            <div className="ending__art-wrap ending__art-wrap--result">
              <img
                className="ending__art"
                src={endingArtUrl(finalDef.id)}
                alt=""
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            {/* D-26: the epilogue paragraph doubles as the ending narration subtitle. */}
            <p className="ending__body">{t(finalDef.bodyKey)}</p>
            <p className="ending__chosen" role="status">
              {t('ending.chosen', {
                name: t(finalDef.nameKey),
                n: chapter.endings.length,
                total: ENDING_ORDER.length,
              })}
            </p>
            <footer className="ending__actions">
              <button type="button" className="btn btn--primary" data-autofocus onClick={handleLeave}>
                {t('ending.returnHub')}
              </button>
            </footer>
          </div>
        ) : pendingDef ? (
          <div className="ending__confirm">
            <p className="eyebrow">{t('ending.eyebrow')}</p>
            <h2 id="ending-title" className="modal__title">
              {t(pendingDef.nameKey)}
            </h2>
            <p className="ending__epithet">{t(pendingDef.titleKey)}</p>
            <div className="ending__art-wrap ending__art-wrap--preview">
              <img
                className="ending__art"
                src={endingArtUrl(pendingDef.id)}
                alt=""
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <p className="ending__body">{t(pendingDef.bodyKey)}</p>
            <footer className="ending__actions">
              <button type="button" className="btn" onClick={handleBack}>
                {t('ending.back')}
              </button>
              <button type="button" className="btn btn--primary" data-autofocus onClick={handleConfirm}>
                {t('ending.choose')}
              </button>
            </footer>
          </div>
        ) : (
          <div className="ending__choice">
            <p className="eyebrow">{t('ending.eyebrow')}</p>
            <h2 id="ending-title" className="modal__title">
              {t('ending.title')}
            </h2>
            <p className="ending__prompt">{t('ending.prompt')}</p>
            <div className="ending__grid">
              {ENDING_ORDER.map((id) => {
                const def = ENDINGS[id];
                const current = chapter.ending === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`ending-card${current ? ' is-current' : ''}`}
                    onClick={() => handlePick(id)}
                  >
                    <span className="ending-card__art-wrap">
                      <img
                        className="ending-card__art"
                        src={endingArtUrl(id)}
                        alt=""
                        draggable={false}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </span>
                    <span className="ending-card__name">
                      {t(def.nameKey)}
                      {current ? <span className="ending-card__badge">{t('ending.current')}</span> : null}
                    </span>
                    <span className="ending-card__epithet">{t(def.titleKey)}</span>
                    <span className="ending-card__summary">{t(def.summaryKey)}</span>
                  </button>
                );
              })}
            </div>
            <p className="ending__hint">{t('ending.hint')}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
