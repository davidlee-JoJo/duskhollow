import { useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { PLAYER } from '../content/combat';
import {
  BOUNTIES,
  CODEX_MONSTERS,
  CODEX_STORY,
  GLOAM_EXCHANGES,
  GLOAM_LOCK_GOLD_MULT,
  GLOAM_LOCK_MAX,
  GLOAM_LOCK_RESIDUE_BONUS,
  REFINE_MAX_LEVEL,
  RESPEC_GOLD_STEP,
  SHOP_RESTOCK_COST,
  STASH_CAPACITY,
  hubNpcById,
  type BountyReward,
  type GloamExchangeDef,
  type HubNpcDef,
  type HubNpcId,
} from '../content/hub';
import { affixById } from '../content/affixes';
import { EQUIP_SLOTS, LEGENDARIES, baseById, type MaterialId } from '../content/items';
import { QUESTS, isChapterQuest } from '../content/quests';
import { ENDINGS, ENDING_ORDER } from '../content/endings';
import type { LocaleKey, TranslateFn } from '../content/locales';
import { useT } from '../app/i18n';
import { formatStatValue, itemName, rarityLabel, baseSlotLabelKey, statLabelKey } from '../app/format';
import { endingArtUrl, npcArtUrl, tabIconUrl } from '../app/assets';
import {
  acceptBountyAction,
  buyShopOfferAction,
  claimBountyAction,
  claimWeeklyAction,
  depositStashAction,
  getUiState,
  gloamAscendAction,
  gloamExchangeAction,
  gloamRerollAction,
  gloamTargetRerollAction,
  refineItemAction,
  reoathAction,
  respecAtElowenAction,
  restockShopAction,
  sellItemAction,
  useUi,
  withdrawStashAction,
} from '../app/store';
import { getGameBridge } from '../game/bridge';
import { sfx } from '../game/audio/Sfx';
import { canReoath, isChapterCleared, isChapterUnlocked } from '../game/sim/chapter';
import { isRiftUnlocked, maxUnlockedRiftTier } from '../game/sim/rift';
import { CYCLE_MAX, cycleDef } from '../content/difficulty';
import { isQuestActive, questProgress } from '../game/sim/quests';
import { isWeeklyComplete, rollWeeklyContracts } from '../content/weekly';
import { canAddItem, type PlacedItem } from '../game/sim/inventory';
import { sellPrice, type ItemInstance } from '../game/sim/items';
import {
  currentBounty,
  freeRespecsLeft,
  gloamAscendCost,
  gloamRerollCost,
  gloamTargetRerollCost,
  hasRespecTarget,
  isGloamAscendable,
  isGloamLockable,
  isGloamRerollable,
  isGloamTargetRerollable,
  nextBounty,
  ownedLegendaryIds,
  refineCost,
  respecGoldCost,
  rollShopStock,
  type HubFailReason,
} from '../game/sim/hub';
import { Modal } from './Modal';
import { ItemIcon } from './icons';
import { ItemTooltipContent, RarityMark } from './ItemTooltip';

interface ServiceProps {
  t: TranslateFn;
  setAnnounce: (message: string) => void;
}

const MATERIAL_ORDER: readonly MaterialId[] = ['emberDust', 'shard', 'gloamResidue', 'legendaryEssence'];
const MATERIAL_KEYS: Record<MaterialId, LocaleKey> = {
  emberDust: 'material.emberDust',
  shard: 'material.shard',
  gloamResidue: 'material.gloamResidue',
  legendaryEssence: 'material.legendaryEssence',
};

function rewardParts(t: TranslateFn, reward: BountyReward & { gloamResidue?: number }): string {
  const parts: string[] = [];
  if (reward.gold) parts.push(t('hub.reward.gold', { n: reward.gold }));
  if (reward.xp) parts.push(t('hub.reward.xp', { n: reward.xp }));
  if (reward.emberDust) parts.push(t('hub.reward.emberDust', { n: reward.emberDust }));
  if (reward.shard) parts.push(t('hub.reward.shard', { n: reward.shard }));
  if (reward.gloamResidue) parts.push(t('hub.reward.gloamResidue', { n: reward.gloamResidue }));
  return parts.join(' · ');
}

function failMessage(t: TranslateFn, reason?: HubFailReason): string {
  switch (reason) {
    case 'gold':
      return t('hub.orrin.needGold');
    case 'material':
      return t('hub.orrin.needMaterial');
    case 'space':
      return t('hub.orrin.noSpace');
    case 'sold':
      return t('hub.orrin.alreadySold');
    case 'stashFull':
      return t('hub.pell.stashFull');
    case 'nothingToReset':
      return t('hub.elowen.respecNothing');
    case 'alreadyActive':
      return t('hub.msg.bountyAlready');
    case 'notComplete':
      return t('hub.msg.bountyNotComplete');
    case 'maxLevel':
      return t('hub.orrin.refineMax', { n: REFINE_MAX_LEVEL });
    case 'rarity':
      return t('hub.orrin.gloamNeedsRarity');
    case 'essence':
      return t('hub.orrin.needLegendaryEssence');
    case 'maxTier':
      return t('hub.orrin.gloamAscendMax');
    case 'lock':
      return t('hub.orrin.gloamLockInvalid');
    case 'affix':
      return t('hub.orrin.gloamAffixInvalid');
    default:
      return t('hub.orrin.unknownOffer');
  }
}

function gloamFailMessage(t: TranslateFn, reason?: HubFailReason): string {
  if (reason === 'material') return t('hub.orrin.needGloamResidue');
  return failMessage(t, reason);
}

// ---------------------------------------------------------------------------
// Native <dialog> shell (always rendered; content only exists while an NPC is active)
// ---------------------------------------------------------------------------

export function HubDialog({
  npc,
  onClose,
  onTravel,
  onTravelChapter,
  onTravelChapter2,
  onTravelChapter3,
  onTravelChapter4,
  onOpenRift,
}: {
  npc: HubNpcId | null;
  onClose: () => void;
  onTravel: () => void;
  onTravelChapter: () => void;
  onTravelChapter2: () => void;
  onTravelChapter3: () => void;
  onTravelChapter4: () => void;
  onOpenRift: () => void;
}) {
  const def = npc ? hubNpcById(npc) : null;
  return (
    <Modal open={npc !== null} labelledBy="hub-dlg-title" dismissible onClose={onClose} className="modal--hub-npc">
      {def ? (
        <DialogBody
          key={def.id}
          def={def}
          onClose={onClose}
          onTravel={onTravel}
          onTravelChapter={onTravelChapter}
          onTravelChapter2={onTravelChapter2}
          onTravelChapter3={onTravelChapter3}
          onTravelChapter4={onTravelChapter4}
          onOpenRift={onOpenRift}
        />
      ) : null}
    </Modal>
  );
}

function DialogBody({
  def,
  onClose,
  onTravel,
  onTravelChapter,
  onTravelChapter2,
  onTravelChapter3,
  onTravelChapter4,
  onOpenRift,
}: {
  def: HubNpcDef;
  onClose: () => void;
  onTravel: () => void;
  onTravelChapter: () => void;
  onTravelChapter2: () => void;
  onTravelChapter3: () => void;
  onTravelChapter4: () => void;
  onOpenRift: () => void;
}) {
  const t = useT();
  const [announce, setAnnounce] = useState('');
  return (
    <div className={`hub-dlg hub-dlg--${def.id}`} style={{ '--npc-accent': def.accent } as CSSProperties}>
      <header className="hub-dlg__head">
        <div className="hub-dlg__portrait" aria-hidden="true">
          <img
            src={npcArtUrl(def.id)}
            alt=""
            draggable={false}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
        <div className="hub-dlg__intro">
          <p className="eyebrow">
            {t(def.roleKey)} · {t('hub.title')}
          </p>
          <h2 id="hub-dlg-title" className="modal__title">
            {t(def.nameKey)}
          </h2>
          <p className="hub-dlg__greeting">{t(def.greetingKey)}</p>
        </div>
      </header>

      <div className="hub-dlg__body">
        {def.id === 'mara' ? <MaraService t={t} setAnnounce={setAnnounce} /> : null}
        {def.id === 'orrin' ? <OrrinService t={t} setAnnounce={setAnnounce} /> : null}
        {def.id === 'oldPell' ? <PellService t={t} setAnnounce={setAnnounce} /> : null}
        {def.id === 'elowen' ? (
          <ElowenService
            t={t}
            setAnnounce={setAnnounce}
            onTravel={onTravel}
            onTravelChapter={onTravelChapter}
            onTravelChapter2={onTravelChapter2}
            onTravelChapter3={onTravelChapter3}
            onTravelChapter4={onTravelChapter4}
            onOpenRift={onOpenRift}
          />
        ) : null}
      </div>

      <footer className="hub-dlg__foot">
        <p className="hub-dlg__live" role="status" aria-live="polite">
          {announce}
        </p>
        <button type="button" className="btn" onClick={onClose}>
          {t('hub.leave')}
        </button>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

interface HubTabDef<T extends string> {
  id: T;
  label: string;
  icon?: string;
}

function HubTabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
  panelId,
}: {
  tabs: HubTabDef<T>[];
  active: T;
  onChange: (id: T) => void;
  label: string;
  panelId: string;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const idx = tabs.findIndex((tab) => tab.id === active);
    if (idx < 0) return;
    let next = idx;
    if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else next = tabs.length - 1;
    const target = tabs[next] as HubTabDef<T>;
    onChange(target.id);
    event.currentTarget.querySelector<HTMLButtonElement>(`#hub-tab-${target.id}`)?.focus();
  };
  return (
    <div className="hub-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {tabs.map((tab) => {
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`hub-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            className={`tab-btn${selected ? ' is-active' : ''}`}
            data-autofocus={selected ? true : undefined}
            onClick={() => onChange(tab.id)}
          >
            {tab.icon ? <img className="tab-btn__icon" src={tab.icon} alt="" aria-hidden="true" draggable={false} /> : null}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function WalletRow({ t }: { t: TranslateFn }) {
  const profile = useUi((s) => s.profile);
  return (
    <div className="hub-wallet" role="group" aria-label={t('inv.materials')}>
      <span className="hub-chip hub-chip--gold">
        <span aria-hidden="true">◆ {profile.gold}</span>
        <span className="visually-hidden">{t('hud.gold', { n: profile.gold })}</span>
      </span>
      {MATERIAL_ORDER.map((id) => (
        <span key={id} className="hub-chip">
          {t(MATERIAL_KEYS[id])} <strong>{profile.materials[id]}</strong>
        </span>
      ))}
    </div>
  );
}

function ItemRowBody({ item, meta, t }: { item: ItemInstance; meta: string; t: TranslateFn }) {
  const base = baseById(item.baseId);
  return (
    <>
      <span className="inv-item__art inv-item__art--sm" aria-hidden="true">
        <ItemIcon baseId={item.baseId} icon={base?.icon ?? 'ring'} />
      </span>
      <span className="shop-row__main">
        <span className={`shop-row__name rarity-text--${item.rarity}`}>
          <RarityMark rarity={item.rarity} className="shop-row__mark" />
          {itemName(t, item)}
        </span>
        <span className="shop-row__meta">{meta}</span>
      </span>
    </>
  );
}

// ---------------------------------------------------------------------------
// Mara — Lamplighter: bounties (accept / progress / report) + oath record
// ---------------------------------------------------------------------------

function MaraService({ t, setAnnounce }: ServiceProps) {
  const hub = useUi((s) => s.hub);
  const quests = useUi((s) => s.quests);
  const active = currentBounty(hub);
  const next = nextBounty(hub);
  const shown = active ?? next;

  const handleAccept = () => {
    const res = acceptBountyAction();
    if (res.ok && res.bountyId) {
      const def = BOUNTIES.find((b) => b.id === res.bountyId);
      setAnnounce(t('hub.msg.bountyAccepted', { name: def ? t(def.nameKey) : res.bountyId }));
      sfx.play('questAccept');
    } else {
      setAnnounce(failMessage(t, res.reason));
    }
  };

  const handleClaim = () => {
    const res = claimBountyAction();
    if (res.ok && res.bountyId) {
      const def = BOUNTIES.find((b) => b.id === res.bountyId);
      const name = def ? t(def.nameKey) : res.bountyId;
      const parts = def ? rewardParts(t, def.reward) : '';
      sfx.play('questComplete');
      if (res.levelsGained && res.levelsGained > 0) {
        setAnnounce(t('hub.msg.bountyClaimedLevel', { name, parts, level: getUiState().build.level }));
        sfx.play('levelUp');
      } else {
        setAnnounce(t('hub.msg.bountyClaimed', { name, parts }));
      }
    } else {
      setAnnounce(failMessage(t, res.reason));
    }
  };

  const pct = Math.round((hub.bounty.progress / Math.max(1, shown.target)) * 100);

  return (
    <>
      <section className="hub-section" aria-label={t('hub.mara.commission')}>
        <h3 className="section-title">{t('hub.mara.commission')}</h3>
        <div className="hub-card">
          <div className="hub-card__head">
            <h4>{t(shown.nameKey)}</h4>
            {active ? (
              <span className="hub-chip">
                {t('hub.mara.questProgress', { n: hub.bounty.progress, target: shown.target })}
              </span>
            ) : null}
          </div>
          <p className="hub-card__desc">{t(shown.descKey)}</p>
          {active ? (
            <div
              className="hub-bar"
              role="progressbar"
              aria-label={t(shown.nameKey)}
              aria-valuemin={0}
              aria-valuemax={shown.target}
              aria-valuenow={hub.bounty.progress}
            >
              <span style={{ width: `${pct}%` }} />
            </div>
          ) : null}
          <p className="hub-reward">{t('hub.bounty.reward', { parts: rewardParts(t, shown.reward) })}</p>
          {!active ? (
            <button type="button" className="btn btn--primary" data-autofocus onClick={handleAccept}>
              {t('hub.mara.accept')}
            </button>
          ) : hub.bounty.completed ? (
            <button type="button" className="btn btn--primary" data-autofocus onClick={handleClaim}>
              {t('hub.mara.claim')}
            </button>
          ) : (
            <p className="hub-hint">{t('hub.mara.inProgress')}</p>
          )}
        </div>
      </section>

      <WeeklyContracts t={t} setAnnounce={setAnnounce} />

      <section className="hub-section" aria-label={t('hub.mara.questLog')}>
        <h3 className="section-title">
          <img className="hub-section__icon" src={tabIconUrl('quests')} alt="" aria-hidden="true" draggable={false} />
          {t('hub.mara.questLog')}
        </h3>
        <ul className="hub-quest-list">
          {QUESTS.filter((quest) => !isChapterQuest(quest)).map((quest) => {
            const p = questProgress(quests, quest.id);
            const activeQ = isQuestActive(quest, quests);
            const questPct = Math.round((p.progress / quest.target) * 100);
            return (
              <li
                key={quest.id}
                className={`hub-quest${p.completed ? ' is-done' : activeQ ? ' is-active' : ' is-locked'}`}
              >
                <div className="hub-quest__row">
                  <span className="hub-quest__name">{t(quest.nameKey)}</span>
                  <span className="hub-quest__state">
                    {p.completed
                      ? `✓ ${t('hub.mara.questDone')}`
                      : activeQ
                        ? t('hub.mara.questProgress', { n: p.progress, target: quest.target })
                        : t('hub.mara.questLocked')}
                  </span>
                </div>
                <div className="hub-bar hub-bar--thin" aria-hidden="true">
                  <span style={{ width: `${p.completed ? 100 : activeQ ? questPct : 0}%` }} />
                </div>
                <p className="hub-quest__desc">{t(quest.descKey)}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

/** D-25 (D): three weekly contracts rolled per ISO week; claim completed ones for rewards. */
function WeeklyContracts({ t, setAnnounce }: ServiceProps) {
  const weekly = useUi((s) => s.weekly);
  const contracts = useMemo(() => rollWeeklyContracts(weekly.week), [weekly.week]);

  const handleClaim = (id: string) => {
    const res = claimWeeklyAction(id);
    if (!res.ok) return;
    const def = contracts.find((c) => c.id === id);
    const name = def ? t(def.nameKey) : id;
    const parts = def ? rewardParts(t, def.reward) : '';
    sfx.play('questComplete');
    if (res.levelsGained && res.levelsGained > 0) {
      setAnnounce(t('hub.weekly.msgClaimedLevel', { name, parts, level: getUiState().build.level }));
      sfx.play('levelUp');
    } else if (res.paragonGained && res.paragonGained > 0) {
      setAnnounce(t('hub.weekly.msgClaimedParagon', { name, parts, paragon: getUiState().build.paragon }));
      sfx.play('levelUp');
    } else {
      setAnnounce(t('hub.weekly.msgClaimed', { name, parts }));
    }
  };

  return (
    <section className="hub-section" aria-label={t('hub.weekly.heading')}>
      <h3 className="section-title">{t('hub.weekly.heading')}</h3>
      <p className="hub-hint">{t('hub.weekly.sub', { week: weekly.week })}</p>
      <ul className="hub-quest-list hub-weekly-list">
        {contracts.map((contract) => {
          const progress = Math.min(contract.target, weekly.progress[contract.id] ?? 0);
          const complete = isWeeklyComplete(weekly, contract);
          const claimed = weekly.claimed.includes(contract.id);
          const pct = Math.round((progress / Math.max(1, contract.target)) * 100);
          return (
            <li
              key={contract.id}
              className={`hub-quest hub-weekly${claimed ? ' is-done' : complete ? ' is-ready' : ''}`}
            >
              <div className="hub-quest__row">
                <span className="hub-quest__name">{t(contract.nameKey)}</span>
                <span className="hub-quest__state">
                  {claimed
                    ? `✓ ${t('hub.weekly.claimed')}`
                    : t('hub.mara.questProgress', { n: progress, target: contract.target })}
                </span>
              </div>
              <div className="hub-bar hub-bar--thin" aria-hidden="true">
                <span style={{ width: `${claimed ? 100 : pct}%` }} />
              </div>
              <p className="hub-quest__desc">{t(contract.descKey)}</p>
              <p className="hub-reward">{t('hub.bounty.reward', { parts: rewardParts(t, contract.reward) })}</p>
              {!claimed && complete ? (
                <button type="button" className="btn btn--small btn--primary" onClick={() => handleClaim(contract.id)}>
                  {t('hub.weekly.claim')}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Orrin — Blacksmith: buy / sell / refine / gloam forge
// ---------------------------------------------------------------------------

type OrrinTab = 'buy' | 'sell' | 'refine' | 'gloam';

function OrrinService({ t, setAnnounce }: ServiceProps) {
  const profile = useUi((s) => s.profile);
  const hub = useUi((s) => s.hub);
  const chapter = useUi((s) => s.chapter);
  const createdAt = useUi((s) => s.character.createdAt);
  const locale = useUi((s) => s.settings.locale);
  const [tab, setTab] = useState<OrrinTab>('buy');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [rerollTarget, setRerollTarget] = useState<ItemInstance | null>(null);
  // D-14 / D-19: optional affix locks (up to GLOAM_LOCK_MAX = 2) chosen in the reroll dialog.
  const [lockIndexes, setLockIndexes] = useState<number[]>([]);
  // D-19: targeted single-affix reroll dialog.
  const [targetReroll, setTargetReroll] = useState<ItemInstance | null>(null);
  const [ascendUid, setAscendUid] = useState<string | null>(null);
  const panelId = 'hub-orrin-panel';
  const riftUnlocked = isRiftUnlocked(chapter);

  const offers = useMemo(() => rollShopStock(createdAt, hub.shopRestock), [createdAt, hub.shopRestock]);
  const available = offers.filter((o) => !hub.shopPurchased.includes(o.id));
  const selected = available.find((o) => o.id === selectedOfferId) ?? available[0] ?? null;

  const owned = useMemo(() => {
    const list: { key: string; item: ItemInstance; equipped: boolean }[] = [];
    for (const slot of EQUIP_SLOTS) {
      const item = profile.equipment[slot];
      if (item) list.push({ key: `eq-${slot}`, item, equipped: true });
    }
    for (const placed of profile.inventory.items) {
      list.push({ key: placed.item.uid, item: placed.item, equipped: false });
    }
    return list;
  }, [profile.equipment, profile.inventory]);

  const handleBuy = () => {
    if (!selected) return;
    const res = buyShopOfferAction(selected.id);
    if (res.ok) {
      setAnnounce(t('hub.orrin.bought', { name: itemName(t, selected.item) }));
      sfx.play('coin');
      setSelectedOfferId(null);
    } else {
      setAnnounce(failMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const handleRestock = () => {
    const res = restockShopAction();
    if (res.ok) {
      setAnnounce(t('hub.orrin.restocked'));
      setSelectedOfferId(null);
      sfx.play('coin');
    } else {
      setAnnounce(failMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const handleSell = (placed: PlacedItem) => {
    const price = sellPrice(placed.item);
    const name = itemName(t, placed.item);
    if (sellItemAction(placed.item.uid)) {
      setAnnounce(t('hub.orrin.sold', { name, n: price }));
      sfx.play('coin');
    } else {
      setAnnounce(t('hub.orrin.unknownOffer'));
    }
  };

  const handleRefine = (item: ItemInstance) => {
    const res = refineItemAction(item.uid);
    if (res.ok) {
      const next: ItemInstance = { ...item, upgradeLevel: res.level ?? item.upgradeLevel };
      setAnnounce(t('hub.orrin.refined', { name: itemName(t, next) }));
      sfx.play('forge');
    } else {
      setAnnounce(failMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const rerollTargets = owned.filter(({ item }) => isGloamRerollable(item));
  const lockSeparator = locale === 'en' ? ', ' : '、';
  const rerollLockedIndexes = rerollTarget
    ? lockIndexes.filter((index) => isGloamLockable(rerollTarget, index))
    : [];
  const rerollLockedDefs = rerollTarget
    ? rerollLockedIndexes
        .map((index) => affixById(rerollTarget.affixes[index]!.affixId))
        .filter((def): def is NonNullable<typeof def> => Boolean(def))
    : [];
  const rerollLockedText = rerollLockedDefs.map((def) => t(def.nameKey)).join(lockSeparator);
  const rerollCost = rerollTarget ? gloamRerollCost(rerollTarget, rerollLockedIndexes.length) : null;
  const rerollLockReason =
    rerollTarget && rerollCost
      ? profile.gold < rerollCost.gold
        ? t('hub.orrin.needGold')
        : profile.materials.gloamResidue < rerollCost.gloamResidue
          ? t('hub.orrin.needGloamResidue')
          : null
      : null;
  const ascendTargets = owned.filter(({ item }) => isGloamAscendable(item));
  const ascendSelected =
    (ascendTargets.find((entry) => entry.item.uid === ascendUid) ?? ascendTargets[0])?.item ?? null;

  const ascendCostText = (cost: { gold: number; gloamResidue: number; legendaryEssence: number }) =>
    cost.legendaryEssence > 0
      ? t('hub.orrin.gloamAscendCostEssence', {
          gold: cost.gold,
          residue: cost.gloamResidue,
          essence: cost.legendaryEssence,
        })
      : t('hub.orrin.gloamAscendCost', { gold: cost.gold, residue: cost.gloamResidue });

  const handleRerollConfirm = () => {
    if (!rerollTarget) return;
    const target = rerollTarget;
    const locks = rerollLockedIndexes;
    const lockedText = rerollLockedText;
    const res = gloamRerollAction(target.uid, locks.length > 0 ? locks : null);
    setRerollTarget(null);
    setLockIndexes([]);
    if (res.ok) {
      setAnnounce(
        lockedText
          ? t('hub.orrin.gloamRerolledLocked', { name: itemName(t, res.item ?? target), affix: lockedText })
          : t('hub.orrin.gloamRerolled', { name: itemName(t, res.item ?? target) }),
      );
      sfx.play('forge');
    } else {
      setAnnounce(gloamFailMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const handleTargetReroll = (item: ItemInstance, affixIndex: number) => {
    const def = affixById(item.affixes[affixIndex]?.affixId ?? '');
    const res = gloamTargetRerollAction(item.uid, affixIndex);
    setTargetReroll(null);
    if (res.ok) {
      setAnnounce(
        t('hub.orrin.gloamTargeted', {
          name: itemName(t, res.item ?? item),
          affix: def ? t(def.nameKey) : '',
        }),
      );
      sfx.play('forge');
    } else {
      setAnnounce(gloamFailMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const handleExchange = (pack: GloamExchangeDef) => {
    const res = gloamExchangeAction(pack.id);
    if (res.ok) {
      if (res.item) {
        setAnnounce(t('hub.orrin.gloamExchangedItem', { pack: t(pack.nameKey), item: itemName(t, res.item) }));
        sfx.play('questComplete');
      } else {
        setAnnounce(t('hub.orrin.gloamExchanged', { pack: t(pack.nameKey) }));
        sfx.play('coin');
      }
    } else {
      setAnnounce(gloamFailMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const handleAscend = (item: ItemInstance, affixIndex: number) => {
    const res = gloamAscendAction(item.uid, affixIndex);
    if (res.ok) {
      const affix = res.affixId ? affixById(res.affixId) : undefined;
      setAnnounce(
        t('hub.orrin.gloamAscended', {
          name: itemName(t, res.item ?? item),
          affix: affix ? t(affix.nameKey) : (res.affixId ?? ''),
          tier: (res.tier ?? 0) + 1,
        }),
      );
      sfx.play('forge');
    } else {
      setAnnounce(gloamFailMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const tabs: HubTabDef<OrrinTab>[] = [
    { id: 'buy', label: t('hub.orrin.tabBuy') },
    { id: 'sell', label: t('hub.orrin.tabSell') },
    { id: 'refine', label: t('hub.orrin.tabRefine') },
    { id: 'gloam', label: t('hub.orrin.tabGloam') },
  ];

  return (
    <>
      <div className="hub-dlg__toolbar">
        <WalletRow t={t} />
        <HubTabs tabs={tabs} active={tab} onChange={setTab} label={t('hub.orrin.tabsLabel')} panelId={panelId} />
      </div>

      <div id={panelId} role="tabpanel" aria-labelledby={`hub-tab-${tab}`} className="hub-panel">
        {tab === 'buy' ? (
          <div className="shop">
            <div className="shop__list-col">
              <h3 className="section-title">{t('hub.orrin.shop')}</h3>
              <p className="hub-hint">{t('hub.orrin.shopHint')}</p>
              {available.length === 0 ? (
                <p className="hub-empty">{t('hub.orrin.soldOut')}</p>
              ) : (
                <ul className="shop-list">
                  {available.map((offer) => {
                    const base = baseById(offer.item.baseId);
                    const active = selected?.id === offer.id;
                    return (
                      <li key={offer.id}>
                        <button
                          type="button"
                          className={`shop-row${active ? ' is-active' : ''}`}
                          aria-pressed={active}
                          onClick={() => setSelectedOfferId(offer.id)}
                        >
                          <ItemRowBody
                            t={t}
                            item={offer.item}
                            meta={`${base ? t(baseSlotLabelKey(base)) : offer.item.baseId} · ${t('inv.itemLevel', { n: offer.item.ilvl })}`}
                          />
                          <span className="shop-row__price">
                            {offer.price} <span aria-hidden="true">◆</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <button
                type="button"
                className="btn btn--small shop__restock"
                onClick={handleRestock}
                disabled={profile.gold < SHOP_RESTOCK_COST}
              >
                {t('hub.orrin.restock', { n: SHOP_RESTOCK_COST })}
              </button>
            </div>

            <div className="shop__detail">
              {selected ? (
                <>
                  <div className="hub-tip-static">
                    <ItemTooltipContent item={selected.item} t={t} />
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={profile.gold < selected.price || !canAddItem(profile.inventory, selected.item)}
                    onClick={handleBuy}
                  >
                    {t('hub.orrin.buy', { n: selected.price })}
                  </button>
                  {profile.gold < selected.price ? (
                    <p className="hub-hint">{t('hub.orrin.needGold')}</p>
                  ) : !canAddItem(profile.inventory, selected.item) ? (
                    <p className="hub-hint">{t('hub.orrin.noSpace')}</p>
                  ) : null}
                </>
              ) : (
                <p className="hub-empty">{t('hub.orrin.pick')}</p>
              )}
            </div>
          </div>
        ) : tab === 'sell' ? (
          <div className="hub-panel__col">
            <p className="hub-hint">{t('hub.orrin.sellHint')}</p>
            {profile.inventory.items.length === 0 ? (
              <p className="hub-empty">{t('hub.orrin.emptyBag')}</p>
            ) : (
              <ul className="shop-list">
                {profile.inventory.items.map((placed) => {
                  const base = baseById(placed.item.baseId);
                  const price = sellPrice(placed.item);
                  return (
                    <li key={placed.item.uid} className="shop-row shop-row--static">
                      <ItemRowBody
                        t={t}
                        item={placed.item}
                        meta={`${base ? t(baseSlotLabelKey(base)) : placed.item.baseId} · ${rarityLabel(t, placed.item.rarity)} · ${t('inv.itemLevel', { n: placed.item.ilvl })}`}
                      />
                      <button type="button" className="btn btn--small" onClick={() => handleSell(placed)}>
                        {t('hub.orrin.sell', { n: price })}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : tab === 'gloam' ? (
          <div className="hub-panel__col">
            <p className="hub-hint">{t('hub.orrin.gloamHint')}</p>
            {!riftUnlocked ? <p className="hub-hint">{t('hub.orrin.gloamSourceLocked')}</p> : null}

            <section className="hub-section" aria-label={t('hub.orrin.gloamReroll')}>
              <h3 className="section-title">{t('hub.orrin.gloamReroll')}</h3>
              <p className="hub-hint">{t('hub.orrin.gloamRerollHint')}</p>
              {rerollTargets.length === 0 ? (
                <p className="hub-empty">{t('hub.orrin.gloamNoTargets')}</p>
              ) : (
                <ul className="shop-list">
                  {rerollTargets.map(({ key, item, equipped }) => {
                    const cost = gloamRerollCost(item);
                    if (!cost) return null;
                    const reason =
                      profile.gold < cost.gold
                        ? t('hub.orrin.needGold')
                        : profile.materials.gloamResidue < cost.gloamResidue
                          ? t('hub.orrin.needGloamResidue')
                          : null;
                    return (
                      <li key={key} className="shop-row shop-row--static">
                        <ItemRowBody
                          t={t}
                          item={item}
                          meta={`${equipped ? t('hub.orrin.equipped') : t('hub.orrin.inBag')} · ${rarityLabel(t, item.rarity)} · ${t('inv.itemLevel', { n: item.ilvl })} · ${t('hub.orrin.gloamRerollCost', { gold: cost.gold, residue: cost.gloamResidue })}`}
                        />
                        <div className="gloam-row__actions">
                          <button
                            type="button"
                            className="btn btn--small"
                            disabled={reason !== null}
                            title={reason ?? undefined}
                            onClick={() => {
                              sfx.play('uiClick');
                              setLockIndexes([]);
                              setRerollTarget(item);
                            }}
                          >
                            {t('hub.orrin.gloamRerollBtn')}
                          </button>
                          <button
                            type="button"
                            className="btn btn--small"
                            onClick={() => {
                              sfx.play('uiClick');
                              setTargetReroll(item);
                            }}
                          >
                            {t('hub.orrin.gloamTargetBtn')}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="hub-section" aria-label={t('hub.orrin.gloamAscend')}>
              <h3 className="section-title">{t('hub.orrin.gloamAscend')}</h3>
              <p className="hub-hint">{t('hub.orrin.gloamAscendHint')}</p>
              {ascendSelected ? (
                <div className="gloam-ascend">
                  <ul className="shop-list gloam-ascend__items" aria-label={t('hub.orrin.gloamAscendPick')}>
                    {ascendTargets.map(({ key, item, equipped }) => {
                      const active = item.uid === ascendSelected.uid;
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            className={`shop-row gloam-ascend__item${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            onClick={() => {
                              sfx.play('uiClick');
                              setAscendUid(item.uid);
                            }}
                          >
                            <ItemRowBody
                              t={t}
                              item={item}
                              meta={`${equipped ? t('hub.orrin.equipped') : t('hub.orrin.inBag')} · ${rarityLabel(t, item.rarity)} · ${t('inv.itemLevel', { n: item.ilvl })}`}
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="gloam-ascend__detail">
                    <div className="hub-tip-static">
                      <ItemTooltipContent item={ascendSelected} t={t} />
                    </div>
                    <ul className="gloam-ascend__affixes" aria-label={t('hub.orrin.gloamAscendAffixes')}>
                      {ascendSelected.affixes.map((roll, idx) => {
                        const affix = affixById(roll.affixId);
                        const cost = gloamAscendCost(ascendSelected, idx);
                        const reason = !cost
                          ? t('hub.orrin.gloamAscendMax')
                          : profile.gold < cost.gold
                            ? t('hub.orrin.needGold')
                            : profile.materials.gloamResidue < cost.gloamResidue
                              ? t('hub.orrin.needGloamResidue')
                              : profile.materials.legendaryEssence < cost.legendaryEssence
                                ? t('hub.orrin.needLegendaryEssence')
                                : null;
                        return (
                          <li key={`${roll.affixId}-${idx}`} className="gloam-ascend__row">
                            <span className="gloam-ascend__row-main">
                              <span className="gloam-ascend__row-name">
                                {affix ? t(affix.nameKey) : roll.affixId}{' '}
                                <span className="gloam-ascend__value">
                                  {affix ? `${formatStatValue(affix.stat, roll.value)} ${t(statLabelKey(affix.stat))}` : roll.value}
                                </span>
                              </span>
                              <span className="gloam-ascend__row-meta">
                                {t('inv.affixTier', { tier: roll.tier + 1 })}
                                {cost ? ` · ${ascendCostText(cost)}` : ` · ${t('hub.orrin.gloamAscendMax')}`}
                              </span>
                            </span>
                            <button
                              type="button"
                              className="btn btn--small"
                              disabled={reason !== null}
                              title={reason ?? undefined}
                              onClick={() => handleAscend(ascendSelected, idx)}
                            >
                              {cost ? t('hub.orrin.gloamAscendBtn') : t('hub.orrin.gloamAscendMaxBtn')}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              ) : (
                <p className="hub-empty">{t('hub.orrin.gloamAscendNoTargets')}</p>
              )}
            </section>

            <section className="hub-section" aria-label={t('hub.orrin.gloamExchange')}>
              <h3 className="section-title">{t('hub.orrin.gloamExchange')}</h3>
              <ul className="shop-list">
                {GLOAM_EXCHANGES.map((pack) => {
                  const reason =
                    profile.gold < pack.costGold
                      ? t('hub.orrin.needGold')
                      : profile.materials.gloamResidue < pack.costResidue
                        ? t('hub.orrin.needGloamResidue')
                        : null;
                  const cost =
                    pack.costGold > 0
                      ? t('hub.orrin.gloamCost', { gold: pack.costGold, residue: pack.costResidue })
                      : t('hub.orrin.gloamCostResidueOnly', { residue: pack.costResidue });
                  return (
                    <li key={pack.id} className="shop-row shop-row--static gloam-pack">
                      <span className="gloam-pack__badge" aria-hidden="true">
                        ✦
                      </span>
                      <span className="shop-row__main">
                        <span className="gloam-pack__name">{t(pack.nameKey)}</span>
                        <span className="shop-row__meta">{t(pack.descKey)}</span>
                        <span className="gloam-pack__cost">{cost}</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn--small"
                        disabled={reason !== null}
                        title={reason ?? undefined}
                        onClick={() => handleExchange(pack)}
                      >
                        {t('hub.orrin.gloamExchangeBtn')}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        ) : (
          <div className="hub-panel__col">
            <p className="hub-hint">{t('hub.orrin.refineHint')}</p>
            {owned.length === 0 ? (
              <p className="hub-empty">{t('hub.orrin.noTargets')}</p>
            ) : (
              <ul className="shop-list">
                {owned.map(({ key, item, equipped }) => {
                  const cost = refineCost(item);
                  const can =
                    cost !== null &&
                    profile.gold >= cost.gold &&
                    profile.materials.emberDust >= cost.emberDust;
                  const reason = !cost
                    ? null
                    : profile.gold < cost.gold
                      ? t('hub.orrin.needGold')
                      : profile.materials.emberDust < cost.emberDust
                        ? t('hub.orrin.needMaterial')
                        : null;
                  return (
                    <li key={key} className="shop-row shop-row--static">
                      <ItemRowBody
                        t={t}
                        item={item}
                        meta={`${equipped ? t('hub.orrin.equipped') : t('hub.orrin.inBag')} · ${
                          cost
                            ? t('hub.orrin.refineCost', { gold: cost.gold, dust: cost.emberDust })
                            : t('hub.orrin.refineMax', { n: REFINE_MAX_LEVEL })
                        }`}
                      />
                      <button
                        type="button"
                        className="btn btn--small"
                        disabled={!can}
                        title={reason ?? undefined}
                        onClick={() => handleRefine(item)}
                      >
                        {cost ? t('hub.orrin.refine') : t('hub.orrin.refineMax', { n: REFINE_MAX_LEVEL })}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <Modal
        open={rerollTarget !== null}
        labelledBy="gloam-reroll-title"
        dismissible
        onClose={() => {
          sfx.play('uiClose');
          setRerollTarget(null);
          setLockIndexes([]);
        }}
        className="modal--confirm modal--gloam-reroll"
      >
        {rerollTarget && rerollCost ? (
          <div className="confirm">
            <h3 id="gloam-reroll-title" className="modal__title">
              {t('hub.orrin.gloamRerollConfirmTitle', { name: itemName(t, rerollTarget) })}
            </h3>
            <p className="confirm__body">
              {rerollLockedDefs.length > 0
                ? t('hub.orrin.gloamRerollConfirmBodyLocked', {
                    gold: rerollCost.gold,
                    residue: rerollCost.gloamResidue,
                    affix: rerollLockedText,
                  })
                : t('hub.orrin.gloamRerollConfirmBody', {
                    gold: rerollCost.gold,
                    residue: rerollCost.gloamResidue,
                  })}
            </p>
            <fieldset className="gloam-lock">
              <legend className="gloam-lock__legend">{t('hub.orrin.gloamLock')}</legend>
              <p className="gloam-lock__hint">
                {t('hub.orrin.gloamLockHint', {
                  mult: GLOAM_LOCK_GOLD_MULT,
                  bonus: GLOAM_LOCK_RESIDUE_BONUS,
                })}
              </p>
              <div className="gloam-lock__list">
                {rerollTarget.affixes.map((roll, index) => {
                  const def = affixById(roll.affixId);
                  if (!def) return null;
                  const selected = rerollLockedIndexes.includes(index);
                  const atMax = !selected && rerollLockedIndexes.length >= GLOAM_LOCK_MAX;
                  return (
                    <label
                      key={`${roll.affixId}-${index}`}
                      className={`gloam-lock__option gloam-lock__option--multi${selected ? ' is-selected' : ''}${atMax ? ' is-disabled' : ''}`}
                    >
                      <input
                        className="visually-hidden"
                        type="checkbox"
                        checked={selected}
                        disabled={atMax}
                        onChange={() => {
                          sfx.play('uiClick');
                          setLockIndexes((prev) => {
                            const valid = prev.filter((i) => isGloamLockable(rerollTarget, i));
                            if (valid.includes(index)) return valid.filter((i) => i !== index);
                            if (valid.length >= GLOAM_LOCK_MAX) return valid;
                            return [...valid, index];
                          });
                        }}
                      />
                      <span className="gloam-lock__dot" aria-hidden="true" />
                      <span className="gloam-lock__option-main">
                        {t(def.nameKey)}{' '}
                        <span className="gloam-ascend__value">
                          {`${formatStatValue(def.stat, roll.value)} ${t(statLabelKey(def.stat))}`}
                        </span>
                        <span className="gloam-lock__option-meta">
                          {' · '}
                          {t('inv.affixTier', { tier: roll.tier + 1 })}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {rerollLockedIndexes.length > 0 ? (
                <button
                  type="button"
                  className="btn btn--small gloam-lock__clear"
                  onClick={() => {
                    sfx.play('uiClick');
                    setLockIndexes([]);
                  }}
                >
                  {t('hub.orrin.gloamLockNone')}
                </button>
              ) : null}
            </fieldset>
            {rerollLockReason ? <p className="gloam-lock__warn">{rerollLockReason}</p> : null}
            <div className="confirm__actions">
              <button
                type="button"
                className="btn"
                data-autofocus
                onClick={() => {
                  sfx.play('uiClose');
                  setRerollTarget(null);
                  setLockIndexes([]);
                }}
              >
                {t('hub.orrin.gloamRerollCancel')}
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={rerollLockReason !== null}
                title={rerollLockReason ?? undefined}
                onClick={handleRerollConfirm}
              >
                {t('hub.orrin.gloamRerollConfirm')}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={targetReroll !== null}
        labelledBy="gloam-target-title"
        dismissible
        onClose={() => {
          sfx.play('uiClose');
          setTargetReroll(null);
        }}
        className="modal--confirm modal--gloam-target"
      >
        {targetReroll ? (
          <div className="confirm">
            <h3 id="gloam-target-title" className="modal__title">
              {t('hub.orrin.gloamTargetTitle', { name: itemName(t, targetReroll) })}
            </h3>
            <p className="confirm__body">{t('hub.orrin.gloamTargetHint')}</p>
            <ul className="gloam-ascend__affixes gloam-target__rows">
              {targetReroll.affixes.map((roll, index) => {
                const def = affixById(roll.affixId);
                if (!def) return null;
                const cost = isGloamTargetRerollable(targetReroll, index)
                  ? gloamTargetRerollCost(targetReroll, index)
                  : null;
                const reason =
                  cost && profile.gold < cost.gold
                    ? t('hub.orrin.needGold')
                    : cost && profile.materials.gloamResidue < cost.gloamResidue
                      ? t('hub.orrin.needGloamResidue')
                      : null;
                return (
                  <li key={`${roll.affixId}-${index}`} className="gloam-ascend__row">
                    <span className="gloam-ascend__row-main">
                      <span className="gloam-ascend__row-name">
                        {t(def.nameKey)}{' '}
                        <span className="gloam-ascend__value">
                          {`${formatStatValue(def.stat, roll.value)} ${t(statLabelKey(def.stat))}`}
                        </span>
                      </span>
                      <span className="gloam-ascend__row-meta">
                        {t('inv.affixTier', { tier: roll.tier + 1 })}
                        {cost
                          ? ` · ${t('hub.orrin.gloamTargetCost', { gold: cost.gold, residue: cost.gloamResidue })}`
                          : ''}
                        {reason ? ` · ${reason}` : ''}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn btn--small"
                      disabled={!cost || reason !== null}
                      title={reason ?? undefined}
                      onClick={() => handleTargetReroll(targetReroll, index)}
                    >
                      {t('hub.orrin.gloamTargetRowBtn')}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="confirm__actions">
              <button
                type="button"
                className="btn"
                data-autofocus
                onClick={() => {
                  sfx.play('uiClose');
                  setTargetReroll(null);
                }}
              >
                {t('hub.orrin.gloamTargetCancel')}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

// ---------------------------------------------------------------------------
// Old Pell — Lorekeeper: stash + codex skeleton
// ---------------------------------------------------------------------------

type PellTab = 'stash' | 'codex';

function PellService({ t, setAnnounce }: ServiceProps) {
  const profile = useUi((s) => s.profile);
  const hub = useUi((s) => s.hub);
  const chapter = useUi((s) => s.chapter);
  const [tab, setTab] = useState<PellTab>('stash');
  const panelId = 'hub-pell-panel';

  const handleDeposit = (placed: PlacedItem) => {
    const name = itemName(t, placed.item);
    const res = depositStashAction(placed.item.uid);
    if (res.ok) {
      setAnnounce(t('hub.pell.deposited', { name }));
      sfx.play('equip');
    } else {
      setAnnounce(failMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const handleWithdraw = (item: ItemInstance) => {
    const name = itemName(t, item);
    const res = withdrawStashAction(item.uid);
    if (res.ok) {
      setAnnounce(t('hub.pell.withdrawn', { name }));
      sfx.play('pickup');
    } else {
      setAnnounce(failMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const tabs: HubTabDef<PellTab>[] = [
    { id: 'stash', label: t('hub.pell.tabStash'), icon: tabIconUrl('inventory') },
    { id: 'codex', label: t('hub.pell.tabCodex'), icon: tabIconUrl('codex') },
  ];

  const discoveredLegendaries = ownedLegendaryIds(profile, hub);
  const stashIsFull = hub.stash.length >= STASH_CAPACITY;

  return (
    <>
      <div className="hub-dlg__toolbar hub-dlg__toolbar--end">
        <HubTabs tabs={tabs} active={tab} onChange={setTab} label={t('hub.pell.tabsLabel')} panelId={panelId} />
      </div>

      <div id={panelId} role="tabpanel" aria-labelledby={`hub-tab-${tab}`} className="hub-panel">
        {tab === 'stash' ? (
          <div className="stash">
            <p className="hub-hint">{t('hub.pell.stashHint')}</p>
            <div className="stash__cols">
              <section className="stash__col" aria-label={t('hub.pell.bag')}>
                <h3 className="section-title">
                  {t('hub.pell.bag')} <span className="hub-count">{profile.inventory.items.length}</span>
                </h3>
                {profile.inventory.items.length === 0 ? (
                  <p className="hub-empty">{t('hub.pell.bagEmpty')}</p>
                ) : (
                  <ul className="shop-list">
                    {profile.inventory.items.map((placed) => (
                      <li key={placed.item.uid} className="shop-row shop-row--static">
                        <ItemRowBody
                          t={t}
                          item={placed.item}
                          meta={`${rarityLabel(t, placed.item.rarity)} · ${t('inv.itemLevel', { n: placed.item.ilvl })}`}
                        />
                        <button
                          type="button"
                          className="btn btn--small"
                          disabled={stashIsFull}
                          title={stashIsFull ? t('hub.pell.stashFull') : undefined}
                          onClick={() => handleDeposit(placed)}
                        >
                          {t('hub.pell.deposit')}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="stash__col" aria-label={t('hub.pell.stash')}>
                <h3 className="section-title">
                  {t('hub.pell.stash')}{' '}
                  <span className="hub-count">{t('hub.pell.stashCount', { n: hub.stash.length, max: STASH_CAPACITY })}</span>
                </h3>
                {hub.stash.length === 0 ? (
                  <p className="hub-empty">{t('hub.pell.stashEmpty')}</p>
                ) : (
                  <ul className="shop-list">
                    {hub.stash.map((item) => {
                      const canTake = canAddItem(profile.inventory, item);
                      return (
                        <li key={item.uid} className="shop-row shop-row--static">
                          <ItemRowBody
                            t={t}
                            item={item}
                            meta={`${rarityLabel(t, item.rarity)} · ${t('inv.itemLevel', { n: item.ilvl })}`}
                          />
                          <button
                            type="button"
                            className="btn btn--small"
                            disabled={!canTake}
                            title={!canTake ? t('hub.orrin.noSpace') : undefined}
                            onClick={() => handleWithdraw(item)}
                          >
                            {t('hub.pell.withdraw')}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        ) : (
          <div className="codex">
            <p className="hub-hint">{t('hub.pell.codexHint')}</p>

            <section className="codex__group" aria-label={t('hub.pell.codexMonsters')}>
              <h3 className="section-title">
                {t('hub.pell.codexMonsters')}{' '}
                <span className="hub-count">
                  {t('hub.pell.codexCount', { n: hub.codex.monsters.length, total: CODEX_MONSTERS.length })}
                </span>
              </h3>
              <div className="codex-grid">
                {CODEX_MONSTERS.map((monster) => {
                  const found = hub.codex.monsters.includes(monster.id);
                  return (
                    <article key={monster.id} className={`codex-card${found ? ' is-found' : ' is-locked'}`}>
                      <h4>{found ? t(monster.nameKey) : t('hub.pell.codexUnknown')}</h4>
                      <p>{found ? t(monster.descKey) : t('hub.pell.codexUndiscovered')}</p>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="codex__group" aria-label={t('hub.pell.codexLegendaries')}>
              <h3 className="section-title">
                {t('hub.pell.codexLegendaries')}{' '}
                <span className="hub-count">
                  {t('hub.pell.codexCount', { n: discoveredLegendaries.length, total: LEGENDARIES.length })}
                </span>
              </h3>
              <div className="codex-grid">
                {LEGENDARIES.map((legendary) => {
                  const found = discoveredLegendaries.includes(legendary.id);
                  return (
                    <article key={legendary.id} className={`codex-card${found ? ' is-found' : ' is-locked'}`}>
                      <h4>{found ? t(legendary.nameKey) : t('hub.pell.codexUnknown')}</h4>
                      <p>{found ? t(legendary.descKey) : t('hub.pell.codexUndiscovered')}</p>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="codex__group" aria-label={t('hub.pell.codexStory')}>
              <h3 className="section-title">
                {t('hub.pell.codexStory')}{' '}
                <span className="hub-count">
                  {t('hub.pell.codexCount', { n: hub.codex.story.length, total: CODEX_STORY.length })}
                </span>
              </h3>
              <div className="codex-grid">
                {CODEX_STORY.map((story) => {
                  const found = hub.codex.story.includes(story.id);
                  return (
                    <article key={story.id} className={`codex-card codex-card--story${found ? ' is-found' : ' is-locked'}`}>
                      <h4>{found ? t(story.titleKey) : t('hub.pell.codexUnknown')}</h4>
                      <p>{found ? t(story.textKey) : t('hub.pell.codexUndiscovered')}</p>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="codex__group" aria-label={t('hub.pell.codexEndings')}>
              <h3 className="section-title">
                {t('hub.pell.codexEndings')}{' '}
                <span className="hub-count">
                  {t('hub.pell.codexCount', { n: chapter.endings.length, total: ENDING_ORDER.length })}
                </span>
              </h3>
              <div className="codex-grid">
                {ENDING_ORDER.map((id) => {
                  const def = ENDINGS[id];
                  const found = chapter.endings.includes(id);
                  const current = chapter.ending === id;
                  return (
                    <article
                      key={id}
                      className={`codex-card codex-card--ending${found ? ' is-found' : ' is-locked'}${
                        current ? ' is-current' : ''
                      }`}
                    >
                      <div className="codex-ending__art-wrap" aria-hidden="true">
                        {found ? (
                          <img
                            className="codex-ending__art"
                            src={endingArtUrl(id)}
                            alt=""
                            loading="lazy"
                            draggable={false}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : null}
                      </div>
                      <h4>
                        {found ? t(def.nameKey) : t('hub.pell.codexUnknown')}
                        {current ? <span className="codex-ending__badge">{t('ending.current')}</span> : null}
                      </h4>
                      <p>{found ? t(def.summaryKey) : t('hub.pell.codexEndingLocked')}</p>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Sister Elowen — Keeper of the Flame: free heal / potions, respec, waypoints
// ---------------------------------------------------------------------------

function ElowenService({
  t,
  setAnnounce,
  onTravel,
  onTravelChapter,
  onTravelChapter2,
  onTravelChapter3,
  onTravelChapter4,
  onOpenRift,
}: ServiceProps & {
  onTravel: () => void;
  onTravelChapter: () => void;
  onTravelChapter2: () => void;
  onTravelChapter3: () => void;
  onTravelChapter4: () => void;
  onOpenRift: () => void;
}) {
  const build = useUi((s) => s.build);
  const profile = useUi((s) => s.profile);
  const hub = useUi((s) => s.hub);
  const hud = useUi((s) => s.hud);
  const chapter = useUi((s) => s.chapter);
  const [reoathOpen, setReoathOpen] = useState(false);
  const freeLeft = freeRespecsLeft(hub.respecUsed);
  const nextCost = respecGoldCost(hub.respecUsed);
  const canRespec = hasRespecTarget(build);
  const ch2Unlocked = isChapterUnlocked(chapter, 'ch2');
  const ch2Cleared = isChapterCleared(chapter, 'ch2');
  const ch3Unlocked = isChapterUnlocked(chapter, 'ch3');
  const ch3Cleared = isChapterCleared(chapter, 'ch3');
  const ch4Unlocked = isChapterUnlocked(chapter, 'ch4');
  const ch4Cleared = isChapterCleared(chapter, 'ch4');
  const riftUnlocked = isRiftUnlocked(chapter);
  const riftMaxTier = maxUnlockedRiftTier(chapter);
  const canReoathNow = canReoath(chapter);
  const nextCycle = Math.min(CYCLE_MAX, chapter.cycle + 1);
  const nextCycleDef = cycleDef(nextCycle);

  const handleHeal = () => {
    getGameBridge()?.restAtHub();
    setAnnounce(t('hub.elowen.healed'));
    sfx.play('bless');
  };

  const handleRespec = () => {
    const res = respecAtElowenAction();
    if (res.ok) {
      setAnnounce(
        res.free ? t('hub.elowen.respecDoneFree') : t('hub.elowen.respecDone', { n: res.cost ?? 0 }),
      );
      sfx.play('levelUp');
    } else {
      setAnnounce(failMessage(t, res.reason));
      sfx.play('deny');
    }
  };

  const handleTravel = () => {
    sfx.play('portal');
    onTravel();
  };

  const handleTravelChapter = () => {
    sfx.play('portal');
    onTravelChapter();
  };

  const handleTravelChapter2 = () => {
    if (!ch2Unlocked) return;
    sfx.play('portal');
    onTravelChapter2();
  };

  const handleTravelChapter3 = () => {
    if (!ch3Unlocked) return;
    sfx.play('portal');
    onTravelChapter3();
  };

  const handleTravelChapter4 = () => {
    if (!ch4Unlocked) return;
    sfx.play('portal');
    onTravelChapter4();
  };

  const handleTravelRift = () => {
    if (!riftUnlocked) return;
    sfx.unlock();
    sfx.play('portal');
    onOpenRift();
  };

  const handleReoathConfirm = () => {
    setReoathOpen(false);
    const ok = reoathAction();
    if (ok) {
      sfx.play('levelUp');
      setAnnounce(t('hub.elowen.reoathDone', { cycle: nextCycle }));
    } else {
      sfx.play('deny');
    }
  };

  const respecDisabled = !canRespec || profile.gold < nextCost;

  return (
    <>
      <section className="hub-section" aria-label={t('hub.elowen.vitality')}>
        <h3 className="section-title">{t('hub.elowen.vitality')}</h3>
        <div className="hub-card">
          <p className="hub-card__desc">
            {t('hub.elowen.vitalityStatus', {
              hp: Math.round(hud.hp),
              maxHp: Math.round(hud.maxHp),
              potions: hud.potions,
              maxPotions: PLAYER.potion.charges,
            })}
          </p>
          <button type="button" className="btn btn--primary" data-autofocus onClick={handleHeal}>
            {t('hub.elowen.heal')}
          </button>
        </div>
      </section>

      <section className="hub-section" aria-label={t('hub.elowen.respec')}>
        <h3 className="section-title">{t('hub.elowen.respec')}</h3>
        <div className="hub-card">
          <p className="hub-card__desc">
            {freeLeft > 0
              ? t('hub.elowen.respecStatusFree', { n: freeLeft })
              : t('hub.elowen.respecStatusPaid', { n: nextCost, step: RESPEC_GOLD_STEP })}
          </p>
          <p className="hub-hint">{t('build.respecHint')}</p>
          <button type="button" className="btn" disabled={respecDisabled} onClick={handleRespec}>
            {freeLeft > 0 ? t('hub.elowen.respecFree', { n: freeLeft }) : t('hub.elowen.respecPaid', { n: nextCost })}
          </button>
          {!canRespec ? <p className="hub-hint">{t('hub.elowen.respecNothing')}</p> : null}
        </div>
      </section>

      <section className="hub-section" aria-label={t('hub.elowen.travel')}>
        <h3 className="section-title">{t('hub.elowen.travel')}</h3>
        <div className="hub-card">
          <p className="hub-card__desc">{t('hub.elowen.travelHint')}</p>
          <div className="hub-dlg__actions">
            <button type="button" className="btn" onClick={handleTravel}>
              ✦ {t('hub.elowen.travelProving')}
            </button>
            <button type="button" className="btn" onClick={handleTravelChapter}>
              ✦ {t('hub.elowen.travelChapter')}
            </button>
            <button type="button" className="btn" disabled={!ch2Unlocked} onClick={handleTravelChapter2}>
              ✦ {t('hub.elowen.travelChapter2')}
              {!ch2Unlocked
                ? ` · ${t('hub.gate.ch2Locked')}`
                : ch2Cleared
                  ? ` · ${t('hub.gate.chapterCleared')}`
                  : ''}
            </button>
            <button type="button" className="btn" disabled={!ch3Unlocked} onClick={handleTravelChapter3}>
              ✦ {t('hub.elowen.travelChapter3')}
              {!ch3Unlocked
                ? ` · ${t('hub.gate.ch3Locked')}`
                : ch3Cleared
                  ? ` · ${t('hub.gate.chapterCleared')}`
                  : ''}
            </button>
            <button type="button" className="btn" disabled={!ch4Unlocked} onClick={handleTravelChapter4}>
              ✦ {t('hub.elowen.travelChapter4')}
              {!ch4Unlocked
                ? ` · ${t('hub.gate.ch4Locked')}`
                : ch4Cleared
                  ? ` · ${t('hub.gate.chapterCleared')}`
                  : ''}
            </button>
            <button type="button" className="btn" disabled={!riftUnlocked} onClick={handleTravelRift}>
              ✦ {t('hub.elowen.travelRift')}
              {!riftUnlocked
                ? ` · ${t('hub.gate.riftLocked')}`
                : ` · ${t('hub.gate.riftSub', { tier: riftMaxTier })}`}
            </button>
          </div>
        </div>
      </section>

      <section className="hub-section" aria-label={t('hub.elowen.reoath')}>
        <h3 className="section-title">{t('hub.elowen.reoath')}</h3>
        <div className="hub-card">
          <p className="hub-card__desc">
            {t('hub.elowen.reoathStatus', { cycle: chapter.cycle, max: CYCLE_MAX })}
          </p>
          <p className="hub-hint">{t('hub.elowen.reoathDesc')}</p>
          <button
            type="button"
            className="btn"
            disabled={!canReoathNow}
            onClick={() => {
              sfx.play('uiOpen');
              setReoathOpen(true);
            }}
          >
            {canReoathNow
              ? t('hub.elowen.reoathButton', { next: nextCycle, name: t(nextCycleDef.nameKey) })
              : chapter.cycle >= CYCLE_MAX
                ? t('hub.elowen.reoathMax')
                : t('hub.elowen.reoathLocked')}
          </button>
        </div>
      </section>

      <Modal
        open={reoathOpen}
        labelledBy="reoath-title"
        dismissible
        onClose={() => {
          sfx.play('uiClose');
          setReoathOpen(false);
        }}
        className="modal--confirm"
      >
        <div className="confirm">
          <h3 id="reoath-title" className="modal__title">
            {t('hub.elowen.reoathConfirmTitle', { next: nextCycle, name: t(nextCycleDef.nameKey) })}
          </h3>
          <p className="confirm__body">
            {t('hub.elowen.reoathConfirmBody', { next: nextCycle, hp: nextCycleDef.enemyHpMult, reward: nextCycleDef.rewardMult })}
          </p>
          <div className="confirm__actions">
            <button
              type="button"
              className="btn"
              data-autofocus
              onClick={() => {
                sfx.play('uiClose');
                setReoathOpen(false);
              }}
            >
              {t('hub.elowen.reoathCancel')}
            </button>
            <button type="button" className="btn btn--primary" onClick={handleReoathConfirm}>
              {t('hub.elowen.reoathConfirm')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
