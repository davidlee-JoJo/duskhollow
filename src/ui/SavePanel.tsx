import { useCallback, useEffect, useRef, useState } from 'react';
import { SAVE_SLOTS, formatSavedAt, type SaveSlotId, type SaveSummary } from '../game/save/saveStore';
import {
  autosaveNow,
  clearCurrentSaveAction,
  deleteSlotAction,
  exportSaveJson,
  importSaveJson,
  listSaveSummaries,
  loadSlotAction,
  saveSlotAction,
  useUi,
} from '../app/store';
import { getGameBridge } from '../game/bridge';
import { ensureGameStarted } from '../game/lazyGame';
import { useT } from '../app/i18n';
import { classKit } from '../content/classes';
import { Modal } from './Modal';

function slotNumber(slot: SaveSlotId): number {
  return Number(slot.replace('slot', ''));
}

export function SavePanel() {
  const t = useT();
  const locale = useUi((s) => s.settings.locale);
  const lastSavedAt = useUi((s) => s.save.lastSavedAt);
  const [summaries, setSummaries] = useState<Partial<Record<SaveSlotId, SaveSummary>>>({});
  const [announce, setAnnounce] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<SaveSlotId | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setSummaries(await listSaveSummaries());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, lastSavedAt]);

  const slotName = (slot: SaveSlotId): string =>
    slot === 'slot1' ? t('save.slotAuto') : t('save.slot', { n: slotNumber(slot) });

  const afterStateChange = () => {
    // D-19 (F1): the Phaser runtime is lazily booted; make sure the bridge exists before restarting.
    void ensureGameStarted().then((ready) => {
      if (ready) getGameBridge()?.restartRun();
      void refresh();
    });
  };

  const handleSave = async (slot: SaveSlotId) => {
    setBusy(true);
    const ok = await saveSlotAction(slot);
    setBusy(false);
    setAnnounce(ok ? t('save.msg.saved', { n: slotNumber(slot) }) : t('save.msg.failed'));
    await refresh();
  };

  const handleLoad = async (slot: SaveSlotId) => {
    setBusy(true);
    const ok = await loadSlotAction(slot);
    setBusy(false);
    if (ok) {
      afterStateChange();
      setAnnounce(t('save.msg.loaded', { n: slotNumber(slot) }));
    } else {
      setAnnounce(t('save.msg.failed'));
    }
  };

  const handleDeleteConfirmed = async () => {
    const slot = confirmDelete;
    setConfirmDelete(null);
    if (!slot) return;
    setBusy(true);
    await deleteSlotAction(slot);
    setBusy(false);
    if (slot === 'slot1') afterStateChange();
    setAnnounce(t('save.msg.deleted', { n: slotNumber(slot) }));
    await refresh();
  };

  const handleSaveNow = async () => {
    setBusy(true);
    const ok = await autosaveNow();
    setBusy(false);
    setAnnounce(ok ? t('save.msg.autoSaved') : t('save.msg.failed'));
    await refresh();
  };

  const handleExport = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `duskhollow-save-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setAnnounce(t('save.msg.exported'));
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setBusy(false);
      setAnnounce(t('save.msg.importInvalidJson'));
      return;
    }
    const res = await importSaveJson(text);
    setBusy(false);
    if (res.ok) {
      afterStateChange();
      setAnnounce(t('save.msg.imported'));
    } else if (res.error === 'invalidJson') {
      setAnnounce(t('save.msg.importInvalidJson'));
    } else if (res.error === 'newerVersion') {
      setAnnounce(t('save.msg.importNewer'));
    } else if (res.error === 'storage') {
      setAnnounce(t('save.msg.importStorage'));
    } else {
      setAnnounce(t('save.msg.importInvalidData'));
    }
    await refresh();
  };

  const handleClearConfirmed = async () => {
    setConfirmClear(false);
    setBusy(true);
    await clearCurrentSaveAction();
    afterStateChange();
    setBusy(false);
    setAnnounce(t('save.msg.cleared'));
    await refresh();
  };

  return (
    <section className="save-panel" aria-label={t('save.heading')}>
      <h3 className="section-title">{t('save.heading')}</h3>

      <p className="save-status">
        <span>{t('save.autosave')}</span>
        <span aria-hidden="true"> · </span>
        <span>{t('save.savedAt', { time: formatSavedAt(lastSavedAt ?? 0, locale) })}</span>
      </p>

      <div className="save-slots">
        {SAVE_SLOTS.map((slot) => {
          const summary = summaries[slot];
          const name = slotName(slot);
          return (
            <div key={slot} className={`save-slot${summary ? ' is-filled' : ''}`}>
              <div className="save-slot__info">
                <span className="save-slot__name">{name}</span>
                {summary ? (
                  <>
                    <span className="save-slot__summary">
                      {t('save.summary', {
                        name: summary.name.trim() ? summary.name : t('char.nameDefault'),
                        className: t(classKit(summary.classId).nameKey),
                        lv: summary.level,
                        gold: summary.gold,
                        wave: summary.bestWave,
                        quests: summary.completedQuests,
                      })}
                    </span>
                    <span className="save-slot__time">
                      {t('save.savedAt', { time: formatSavedAt(summary.savedAt, locale) })}
                    </span>
                  </>
                ) : (
                  <span className="save-slot__empty">{t('save.empty')}</span>
                )}
              </div>
              <div className="save-slot__actions">
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={busy}
                  aria-label={`${t('save.saveHere')} — ${name}`}
                  onClick={() => void handleSave(slot)}
                >
                  {t('save.saveHere')}
                </button>
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={busy || !summary}
                  aria-label={`${t('save.load')} — ${name}`}
                  onClick={() => void handleLoad(slot)}
                >
                  {t('save.load')}
                </button>
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={busy || !summary}
                  aria-label={`${t('save.delete')} — ${name}`}
                  onClick={() => setConfirmDelete(slot)}
                >
                  {t('save.delete')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="save-tools">
        <button type="button" className="btn btn--small" disabled={busy} onClick={() => void handleSaveNow()}>
          {t('save.saveNow')}
        </button>
        <button type="button" className="btn btn--small" onClick={handleExport}>
          {t('save.export')}
        </button>
        <button type="button" className="btn btn--small" disabled={busy} onClick={() => fileRef.current?.click()}>
          {t('save.import')}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          aria-label={t('save.aria.fileInput')}
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            e.currentTarget.value = '';
            void handleImportFile(file);
          }}
        />
        <button type="button" className="btn btn--small btn--danger" disabled={busy} onClick={() => setConfirmClear(true)}>
          {t('save.clear')}
        </button>
        <span className="save-tools__hint">{t('save.importHint')}</span>
      </div>

      <p className="save-live" role="status" aria-live="polite">
        {announce}
      </p>

      <Modal
        open={confirmClear}
        labelledBy="save-clear-title"
        dismissible
        onClose={() => setConfirmClear(false)}
        className="modal--confirm"
      >
        <div className="confirm">
          <h3 id="save-clear-title" className="modal__title">
            {t('save.clearConfirmTitle')}
          </h3>
          <p className="confirm__body">{t('save.clearConfirmBody')}</p>
          <div className="confirm__actions">
            <button type="button" className="btn" data-autofocus onClick={() => setConfirmClear(false)}>
              {t('save.clearConfirmNo')}
            </button>
            <button type="button" className="btn btn--danger" onClick={() => void handleClearConfirmed()}>
              {t('save.clearConfirmYes')}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={confirmDelete !== null}
        labelledBy="save-delete-title"
        dismissible
        onClose={() => setConfirmDelete(null)}
        className="modal--confirm"
      >
        <div className="confirm">
          <h3 id="save-delete-title" className="modal__title">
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
    </section>
  );
}
