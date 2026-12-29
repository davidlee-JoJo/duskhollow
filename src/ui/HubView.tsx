import { useState, type CSSProperties } from 'react';
import { classKit } from '../content/classes';
import { HUB_NPCS, HUB_PLATES, type HubNpcId } from '../content/hub';
import { classCrestUrl, mapArtUrl, npcArtUrl, tabIconUrl } from '../app/assets';
import { useT } from '../app/i18n';
import { questEventAction, setZoneAction, useUi } from '../app/store';
import { sfx } from '../game/audio/Sfx';
import { isChapterCleared, isChapterUnlocked } from '../game/sim/chapter';
import { activeHubPlateId } from '../game/sim/hub';
import { isRiftUnlocked, maxUnlockedRiftTier } from '../game/sim/rift';
import { cycleDef } from '../content/difficulty';
import { HubDialog } from './HubDialog';
import { RiftDialog } from './RiftDialog';

interface HubViewProps {
  onPause: () => void;
  onOpenBuild: () => void;
  onOpenInventory: () => void;
}

/**
 * D-4 — Cinderhold hub: a DOM scene layered over the frozen Phaser canvas.
 * Background plate = map-ch1-hub.jpg; the four NPC standees use npc/*.png.
 * Every station is a real <button>; services open in native <dialog> modals (HubDialog).
 */
export function HubView({ onPause, onOpenBuild, onOpenInventory }: HubViewProps) {
  const t = useT();
  const classId = useUi((s) => s.build.classId);
  const characterName = useUi((s) => s.character.name);
  const level = useUi((s) => s.build.level);
  const paragon = useUi((s) => s.build.paragon ?? 0);
  const gold = useUi((s) => s.profile.gold);
  const hub = useUi((s) => s.hub);
  const chapter = useUi((s) => s.chapter);
  const chapterCleared = isChapterCleared(chapter, 'ch1');
  const ch2Unlocked = isChapterUnlocked(chapter, 'ch2');
  const ch2Cleared = isChapterCleared(chapter, 'ch2');
  const ch3Unlocked = isChapterUnlocked(chapter, 'ch3');
  const ch3Cleared = isChapterCleared(chapter, 'ch3');
  const ch4Unlocked = isChapterUnlocked(chapter, 'ch4');
  const ch4Cleared = isChapterCleared(chapter, 'ch4');
  const riftUnlocked = isRiftUnlocked(chapter);
  const riftMaxTier = maxUnlockedRiftTier(chapter);
  const [activeNpc, setActiveNpc] = useState<HubNpcId | null>(null);
  const [riftOpen, setRiftOpen] = useState(false);
  const kit = classKit(classId);
  // D-19: the hub town plate follows the campaign (Cinderhold → Saltmere → Embergate → Last Bastion).
  const plate = HUB_PLATES[activeHubPlateId(chapter)];

  const openNpc = (id: HubNpcId) => {
    sfx.unlock();
    sfx.play('uiClick');
    sfx.play('uiOpen');
    // D-24 (C): talking to a hub NPC advances the talk quest chain.
    questEventAction('talk', id);
    setActiveNpc(id);
  };

  const closeNpc = () => {
    sfx.play('uiClose');
    setActiveNpc(null);
  };

  const travelToProving = () => {
    sfx.unlock();
    sfx.play('portal');
    setActiveNpc(null);
    setZoneAction('proving');
  };

  /** D-5: enter Chapter 1 (always starts at Weeping Pines; the Bellwarden can be replayed after clearing). */
  const travelToChapter = () => {
    sfx.unlock();
    sfx.play('portal');
    setActiveNpc(null);
    setZoneAction('ch1-a');
  };

  /** D-7: enter Chapter 2 (unlocked once Chapter 1 is cleared; starts at Misttide Marsh). */
  const travelToChapter2 = () => {
    if (!ch2Unlocked) return;
    sfx.unlock();
    sfx.play('portal');
    setActiveNpc(null);
    setZoneAction('ch2-a');
  };

  /** D-8: enter Chapter 3 (unlocked once Chapter 2 is cleared; starts at Cindervein Mines). */
  const travelToChapter3 = () => {
    if (!ch3Unlocked) return;
    sfx.unlock();
    sfx.play('portal');
    setActiveNpc(null);
    setZoneAction('ch3-a');
  };

  /** D-9: enter Chapter 4 (unlocked once Chapter 3 is cleared; starts at the Silent Causeway). */
  const travelToChapter4 = () => {
    if (!ch4Unlocked) return;
    sfx.unlock();
    sfx.play('portal');
    setActiveNpc(null);
    setZoneAction('ch4-a');
  };

  /** D-10: open the Gloam Rift tier select (entry itself rolls a run via startRiftAction). */
  const openRift = () => {
    if (!riftUnlocked) return;
    sfx.unlock();
    sfx.play('uiOpen');
    setActiveNpc(null);
    setRiftOpen(true);
  };

  const maraBadge: 'offer' | 'report' | null =
    hub.bounty.activeId === null ? 'offer' : hub.bounty.completed ? 'report' : null;

  return (
    <section
      className="hub"
      data-class={kit.id}
      data-hub-plate={plate.id}
      style={{ '--class-accent': kit.color } as CSSProperties}
      aria-label={t(plate.titleKey)}
    >
      <div className="hub__frame" style={{ backgroundImage: `url("${mapArtUrl(plate.mapId)}")` }}>
        <div className="hub__shade" aria-hidden="true" />

        {HUB_NPCS.map((npc) => {
          const badge = npc.id === 'mara' ? maraBadge : null;
          const pos = plate.npcPos[npc.id] ?? npc;
          return (
            <button
              key={npc.id}
              type="button"
              className={`hub-npc hub-npc--${npc.id}`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%`, '--npc-accent': npc.accent } as CSSProperties}
              onClick={() => openNpc(npc.id)}
            >
              <span className="hub-npc__art-wrap" aria-hidden="true">
                <img
                  className="hub-npc__art"
                  src={npcArtUrl(npc.id)}
                  alt=""
                  draggable={false}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </span>
              <span className="hub-npc__plate">
                <span className="hub-npc__name">{t(npc.nameKey)}</span>
                <span className="hub-npc__role">{t(npc.roleKey)}</span>
              </span>
              {badge ? (
                <span className={`hub-npc__badge hub-npc__badge--${badge}`} aria-hidden="true">
                  {badge === 'report' ? '!' : '✦'}
                </span>
              ) : null}
              {/* Extra spoken context; visible name/role above already form the start of the accessible name. */}
              <span className="visually-hidden">
                — {t('hub.talkTo')}
                {badge ? ` · ${t(badge === 'report' ? 'hub.badge.report' : 'hub.badge.offer')}` : ''}
              </span>
            </button>
          );
        })}
      </div>

      <header className="hub__top">
        <div className="panel-chip hub__identity">
          <span className="class-mark class-mark--crest" aria-hidden="true">
            <img
              src={classCrestUrl(kit.id)}
              alt=""
              draggable={false}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </span>
          <div className="class-text">
            <span className="class-name">{t(kit.nameKey)}</span>
            <span className="class-sub">{characterName ? `${characterName} · ${t(kit.titleKey)}` : t(kit.titleKey)}</span>
          </div>
          <span className="level-badge">{t('hud.level', { n: level })}</span>
          {paragon > 0 ? (
            <span className="level-badge level-badge--paragon">{t('hud.paragonBadge', { n: paragon })}</span>
          ) : null}
          {chapter.cycle > 1 ? (
            <span className="hub__cycle-badge">
              {t('hub.cycle.badge', { n: chapter.cycle, name: t(cycleDef(chapter.cycle).nameKey) })}
            </span>
          ) : null}
        </div>

        <div className="hub__place">
          <p className="eyebrow">{t(plate.eyebrowKey)}</p>
          <h1 className="hub__title">{t(plate.titleKey)}</h1>
          <p className="hub__subtitle">{t(plate.subtitleKey)}</p>
        </div>

        <div className="hub__actions">
          <span className="gold-chip" role="img" aria-label={t('hud.gold', { n: gold })}>
            <span className="gold-chip__coin" aria-hidden="true">
              ◆
            </span>
            <span aria-hidden="true">{gold}</span>
          </span>
          <button type="button" className="btn btn--pause" onClick={onOpenInventory}>
            <img className="hub__btn-icon" src={tabIconUrl('inventory')} alt="" aria-hidden="true" draggable={false} />
            <span className="btn__label">{t('hud.inventory')}</span>
            <kbd className="btn__kbd">I</kbd>
          </button>
          <button type="button" className="btn btn--pause" onClick={onOpenBuild}>
            <img className="hub__btn-icon" src={tabIconUrl('skills')} alt="" aria-hidden="true" draggable={false} />
            <span className="btn__label">{t('hud.build')}</span>
            <kbd className="btn__kbd">K</kbd>
          </button>
          <button type="button" className="btn btn--pause" onClick={onPause}>
            <img className="hub__btn-icon" src={tabIconUrl('settings')} alt="" aria-hidden="true" draggable={false} />
            <span className="btn__label">{t('hud.pause')}</span>
            <kbd className="btn__kbd">Esc</kbd>
          </button>
        </div>
      </header>

      <footer className="hub__foot">
        <p className="hub__hint">{t('hub.hint')}</p>
        <div className="hub__travel" role="group" aria-label={t('hub.travelLabel')}>
          <button type="button" className="btn btn--small btn--primary" onClick={travelToProving}>
            <span aria-hidden="true">✦</span>
            <span>
              {t('hub.gate.proving')}
              <span className="hub__travel-sub"> · {t('hub.gate.provingSub')}</span>
            </span>
          </button>
          <button type="button" className="btn btn--small hub__chapter-gate" onClick={travelToChapter}>
            <span aria-hidden="true">✦</span>
            <span>
              {t('hub.gate.chapter')}
              <span className="hub__travel-sub">
                {' '}
                · {chapterCleared ? t('hub.gate.chapterCleared') : t('hub.gate.chapterSub')}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="btn btn--small hub__chapter-gate hub__chapter-gate--ch2"
            disabled={!ch2Unlocked}
            onClick={travelToChapter2}
          >
            <span aria-hidden="true">✦</span>
            <span>
              {t('hub.gate.ch2')}
              <span className="hub__travel-sub">
                {' '}
                ·{' '}
                {!ch2Unlocked
                  ? t('hub.gate.ch2Locked')
                  : ch2Cleared
                    ? t('hub.gate.chapterCleared')
                    : t('hub.gate.ch2Sub')}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="btn btn--small hub__chapter-gate hub__chapter-gate--ch3"
            disabled={!ch3Unlocked}
            onClick={travelToChapter3}
          >
            <span aria-hidden="true">✦</span>
            <span>
              {t('hub.gate.ch3')}
              <span className="hub__travel-sub">
                {' '}
                ·{' '}
                {!ch3Unlocked
                  ? t('hub.gate.ch3Locked')
                  : ch3Cleared
                    ? t('hub.gate.chapterCleared')
                    : t('hub.gate.ch3Sub')}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="btn btn--small hub__chapter-gate hub__chapter-gate--ch4"
            disabled={!ch4Unlocked}
            onClick={travelToChapter4}
          >
            <span aria-hidden="true">✦</span>
            <span>
              {t('hub.gate.ch4')}
              <span className="hub__travel-sub">
                {' '}
                ·{' '}
                {!ch4Unlocked
                  ? t('hub.gate.ch4Locked')
                  : ch4Cleared
                    ? t('hub.gate.chapterCleared')
                    : t('hub.gate.ch4Sub')}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="btn btn--small hub__chapter-gate hub__chapter-gate--rift"
            disabled={!riftUnlocked}
            onClick={openRift}
          >
            <span aria-hidden="true">✦</span>
            <span>
              {t('hub.gate.rift')}
              <span className="hub__travel-sub">
                {' '}
                ·{' '}
                {riftUnlocked
                  ? t('hub.gate.riftSub', { tier: riftMaxTier })
                  : t('hub.gate.riftLocked')}
              </span>
            </span>
          </button>
        </div>
      </footer>

      <HubDialog
        npc={activeNpc}
        onClose={closeNpc}
        onTravel={travelToProving}
        onTravelChapter={travelToChapter}
        onTravelChapter2={travelToChapter2}
        onTravelChapter3={travelToChapter3}
        onTravelChapter4={travelToChapter4}
        onOpenRift={openRift}
      />
      <RiftDialog open={riftOpen} onClose={() => setRiftOpen(false)} />
    </section>
  );
}
