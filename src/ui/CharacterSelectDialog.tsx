import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { CLASS_KIT_LIST, classKit, type ClassId } from '../content/classes';
import { DIFFICULTY_DEFS, DIFFICULTY_IDS, type DifficultyId } from '../content/difficulty';
import {
  AUTOSAVE_SLOT,
  MAX_NAME_LENGTH,
  SAVE_SLOTS,
  formatSavedAt,
  type SaveSlotId,
  type SaveSummary,
} from '../game/save/saveStore';
import {
  clearCurrentSaveAction,
  createCharacterAction,
  deleteSlotAction,
  listSaveSummaries,
  loadSlotAction,
  useUi,
} from '../app/store';
import { useT } from '../app/i18n';
import { assetUrl, classCrestUrl } from '../app/assets';
import { Modal } from './Modal';

function slotNumber(slot: SaveSlotId): number {
  return Number(slot.replace('slot', ''));
}

/**
 * Title → save slots (3) → create character (class, name, difficulty) or load.
 * Rendered as a blocking Modal; nested confirm dialogs use the same Modal wrapper
 * (portal to body + cancel/close stopPropagation) so they never dismiss this one.
 */
export function CharacterSelectDialog({
  open,
  onClose,
  onEnterGame,
}: {
  open: boolean;
  onClose: () => void;
  onEnterGame: (announce: string) => void;
}) {
  const t = useT();
  const locale = useUi((s) => s.settings.locale);
  const hydrated = useUi((s) => s.save.hydrated);
  const lastSavedAt = useUi((s) => s.save.lastSavedAt);

  const [view, setView] = useState<'slots' | 'create'>('slots');
  const [summaries, setSummaries] = useState<Partial<Record<SaveSlotId, SaveSummary>>>({});
  const [targetSlot, setTargetSlot] = useState<SaveSlotId>(AUTOSAVE_SLOT);
  const [classId, setClassId] = useState<ClassId>('ironbound');
  const [name, setName] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyId>('wayfarer');
  const [confirmOverwrite, setConfirmOverwrite] = useState<SaveSlotId | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SaveSlotId | null>(null);
  const [busy, setBusy] = useState(false);
  const [announce, setAnnounce] = useState('');

  const refresh = useCallback(async () => {
    setSummaries(await listSaveSummaries());
  }, []);

  useEffect(() => {
    if (!open) return;
    void refresh();
  }, [open, refresh, lastSavedAt, hydrated]);

  // Reset to the slot list only when the dialog opens (not when a save is deleted while it is open).
  useEffect(() => {
    if (!open) return;
    setView('slots');
    setAnnounce('');
    setConfirmOverwrite(null);
    setConfirmDelete(null);
  }, [open]);

  const slotName = (slot: SaveSlotId): string =>
    slot === AUTOSAVE_SLOT ? t('char.slotAuto') : t('char.slot', { n: slotNumber(slot) });
  const displayName = (raw: string): string => (raw.trim() ? raw : t('char.nameDefault'));
  const selectedKit = classKit(classId);

  const openCreate = (slot: SaveSlotId) => {
    if (summaries[slot]) {
      setConfirmOverwrite(slot);
      return;
    }
    setTargetSlot(slot);
    setAnnounce('');
    setView('create');
  };

  const handleCreate = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await createCharacterAction(targetSlot, { classId, name, difficulty });
    setBusy(false);
    if (!ok) {
      setAnnounce(t('save.msg.failed'));
      return;
    }
    const kit = classKit(classId);
    onEnterGame(t('char.msg.created', { name: displayName(name), className: t(kit.nameKey) }));
  };

  const handleLoad = async (slot: SaveSlotId) => {
    if (busy) return;
    setBusy(true);
    const ok = await loadSlotAction(slot);
    setBusy(false);
    if (!ok) {
      setAnnounce(t('save.msg.failed'));
      return;
    }
    const summary = summaries[slot] ?? (await listSaveSummaries())[slot];
    if (summary) {
      onEnterGame(
        t('char.msg.loaded', {
          name: displayName(summary.name),
          className: t(classKit(summary.classId).nameKey),
          lv: summary.level,
        }),
      );
    } else {
      onEnterGame(t('save.msg.loaded', { n: slotNumber(slot) }));
    }
  };

  const handleDeleteConfirmed = async () => {
    const slot = confirmDelete;
    setConfirmDelete(null);
    if (!slot) return;
    setBusy(true);
    if (slot === AUTOSAVE_SLOT) await clearCurrentSaveAction();
    else await deleteSlotAction(slot);
    setBusy(false);
    setAnnounce(t('char.msg.deleted', { n: slotNumber(slot) }));
    await refresh();
  };

  return (
    <Modal open={open} labelledBy="char-title" dismissible onClose={onClose} className="modal--char">
      {view === 'slots' ? (
        <div className="char">
          <header className="char__head">
            <p className="eyebrow">DUSKHOLLOW · {t('char.sectionSlots')}</p>
            <h2 id="char-title" className="modal__title">
              {t('char.heading')}
            </h2>
            <p className="char__intro">{t('char.intro')}</p>
          </header>

          <div className="char-slots">
            {SAVE_SLOTS.map((slot) => {
              const s = summaries[slot];
              const kit = s ? classKit(s.classId) : null;
              return (
                <article
                  key={slot}
                  className={`char-slot${s ? ' is-filled' : ''}`}
                  style={kit ? ({ '--class-accent': kit.color } as CSSProperties) : undefined}
                >
                  <div className="char-slot__head">
                    <span className="char-slot__name">{slotName(slot)}</span>
                    {slot === AUTOSAVE_SLOT ? <span className="char-slot__badge">{t('char.current')}</span> : null}
                  </div>
                  {s && kit ? (
                    <>
                      <div className="char-slot__body">
                        <img
                          className="char-slot__portrait"
                          src={assetUrl(kit.portrait)}
                          alt=""
                          draggable={false}
                          onError={(e) => {
                            e.currentTarget.style.visibility = 'hidden';
                          }}
                        />
                        <div className="char-slot__info">
                          <strong className="char-slot__char">{displayName(s.name)}</strong>
                          <span className="char-slot__class">
                            {t(kit.nameKey)} · {t(kit.titleKey)}
                          </span>
                          <span className="char-slot__meta">
                            {t('char.summaryStats', { lv: s.level, gold: s.gold })}
                          </span>
                          <span className="char-slot__meta">
                            {t('char.summaryMeta', { wave: s.bestWave, quests: s.completedQuests })}
                          </span>
                          <span className="char-slot__time">
                            {t('save.savedAt', { time: formatSavedAt(s.savedAt, locale) })}
                          </span>
                        </div>
                      </div>
                      <div className="char-slot__actions">
                        <button
                          type="button"
                          className="btn btn--primary btn--small"
                          disabled={busy}
                          aria-label={`${t('char.load')} — ${slotName(slot)} ${displayName(s.name)}`}
                          onClick={() => void handleLoad(slot)}
                        >
                          {t('char.load')}
                        </button>
                        <button
                          type="button"
                          className="btn btn--small"
                          disabled={busy}
                          onClick={() => openCreate(slot)}
                        >
                          {t('char.overwrite')}
                        </button>
                        <button
                          type="button"
                          className="btn btn--small btn--danger"
                          disabled={busy}
                          onClick={() => setConfirmDelete(slot)}
                        >
                          {t('char.delete')}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="char-slot__empty">{hydrated ? t('char.empty') : '…'}</p>
                      <div className="char-slot__actions">
                        <button
                          type="button"
                          className="btn btn--small"
                          disabled={busy}
                          aria-label={`${t('char.createHere')} — ${slotName(slot)}`}
                          onClick={() => openCreate(slot)}
                        >
                          {t('char.createHere')}
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>

          <footer className="char__footer">
            <p className="char__live" role="status" aria-live="polite">
              {announce}
            </p>
            <button type="button" className="btn" onClick={onClose}>
              {t('char.back')}
            </button>
          </footer>
        </div>
      ) : (
        <form
          className="char char--create"
          onSubmit={(e) => {
            e.preventDefault();
            void handleCreate();
          }}
        >
          <header className="char__head">
            <p className="eyebrow">
              {t('char.sectionCreate')} · {slotName(targetSlot)}
            </p>
            <h2 id="char-title" className="modal__title">
              {t('char.createTitle')}
            </h2>
          </header>

          <div className="char-field">
            <label className="char-field__label" htmlFor="char-name">
              {t('char.name')}
            </label>
            <input
              id="char-name"
              className="select char-field__input"
              type="text"
              value={name}
              maxLength={MAX_NAME_LENGTH}
              placeholder={t('char.namePlaceholder')}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <fieldset className="char-group">
            <legend className="char-field__label">{t('char.class')}</legend>
            <div className="char-classes">
              {CLASS_KIT_LIST.map((kit) => (
                <label
                  key={kit.id}
                  className={`char-class${classId === kit.id ? ' is-selected' : ''}`}
                  style={{ '--class-accent': kit.color } as CSSProperties}
                >
                  <input
                    className="visually-hidden"
                    type="radio"
                    name="char-class"
                    value={kit.id}
                    checked={classId === kit.id}
                    onChange={() => setClassId(kit.id)}
                  />
                  <img
                    className="char-class__art"
                    src={assetUrl(kit.portrait)}
                    alt=""
                    draggable={false}
                    onError={(e) => {
                      e.currentTarget.style.visibility = 'hidden';
                    }}
                  />
                  <span className="char-class__body">
                    <span className="char-class__head">
                      <img
                        className="char-class__crest"
                        src={classCrestUrl(kit.id)}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <span className="char-class__title">{t(kit.titleKey)}</span>
                    </span>
                    <span className="char-class__name">{t(kit.nameKey)}</span>
                    <span className="char-class__role">{t(kit.roleKey)}</span>
                    <span className="char-class__desc">{t(kit.descKey)}</span>
                    <span className="char-class__mech">{t(kit.mechanicKey)}</span>
                  </span>
                </label>
              ))}
            </div>
            {/* D-28: compact mobile landscape shows the selected class details below the three cards. */}
            <div className="char-class-detail">
              <p>{t(selectedKit.descKey)}</p>
              <p>{t(selectedKit.mechanicKey)}</p>
            </div>
          </fieldset>

          <fieldset className="char-group">
            <legend className="char-field__label">{t('char.difficulty')}</legend>
            <div className="char-diffs">
              {DIFFICULTY_IDS.map((id) => {
                const def = DIFFICULTY_DEFS[id];
                return (
                  <label key={id} className={`char-diff${difficulty === id ? ' is-selected' : ''}`}>
                    <input
                      className="visually-hidden"
                      type="radio"
                      name="char-difficulty"
                      value={id}
                      checked={difficulty === id}
                      onChange={() => setDifficulty(id)}
                    />
                    <span className="char-diff__name">{t(def.nameKey)}</span>
                    <span className="char-diff__desc">{t(def.descKey)}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <footer className="char__footer">
            <p className="char__live" role="status" aria-live="polite">
              {announce}
            </p>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => {
                setView('slots');
                setAnnounce('');
              }}
            >
              {t('char.back')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={busy} data-autofocus>
              {t('char.start')}
            </button>
          </footer>
        </form>
      )}

      <Modal
        open={confirmOverwrite !== null}
        labelledBy="char-overwrite-title"
        dismissible
        onClose={() => setConfirmOverwrite(null)}
        className="modal--confirm"
      >
        <div className="confirm">
          <h3 id="char-overwrite-title" className="modal__title">
            {t('char.confirmNewTitle', { n: confirmOverwrite ? slotNumber(confirmOverwrite) : 1 })}
          </h3>
          <p className="confirm__body">{t('char.confirmNewBody')}</p>
          <div className="confirm__actions">
            <button type="button" className="btn" data-autofocus onClick={() => setConfirmOverwrite(null)}>
              {t('char.confirmNo')}
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => {
                const slot = confirmOverwrite ?? AUTOSAVE_SLOT;
                setConfirmOverwrite(null);
                setTargetSlot(slot);
                setAnnounce('');
                setView('create');
              }}
            >
              {t('char.confirmYes')}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={confirmDelete !== null}
        labelledBy="char-delete-title"
        dismissible
        onClose={() => setConfirmDelete(null)}
        className="modal--confirm"
      >
        <div className="confirm">
          <h3 id="char-delete-title" className="modal__title">
            {t('save.confirmDeleteTitle', { n: confirmDelete ? slotNumber(confirmDelete) : 1 })}
          </h3>
          <p className="confirm__body">{t('save.confirmDeleteBody')}</p>
          <div className="confirm__actions">
            <button type="button" className="btn" data-autofocus onClick={() => setConfirmDelete(null)}>
              {t('save.clearConfirmNo')}
            </button>
            <button type="button" className="btn btn--danger" onClick={() => void handleDeleteConfirmed()}>
              {t('save.confirmDeleteYes')}
            </button>
          </div>
        </div>
      </Modal>
    </Modal>
  );
}
