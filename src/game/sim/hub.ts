import {
  BOUNTIES,
  CODEX_MONSTERS,
  CODEX_STORY,
  GLOAM_ASCEND_ESSENCE,
  GLOAM_ASCEND_GOLD_BASE,
  GLOAM_ASCEND_GOLD_PER_ILVL,
  GLOAM_ASCEND_MAX_TIER,
  GLOAM_ASCEND_RESIDUE,
  GLOAM_EXCHANGES,
  GLOAM_LOCK_GOLD_MULT,
  GLOAM_LOCK_MAX,
  GLOAM_LOCK_RESIDUE_BONUS,
  GLOAM_REROLL_GOLD_BASE,
  GLOAM_REROLL_GOLD_PER_ILVL,
  GLOAM_REROLL_RARITIES,
  GLOAM_REROLL_RESIDUE,
  GLOAM_TARGET_GOLD_MULT,
  GLOAM_TARGET_RESIDUE_BONUS,
  REFINE_HIGH_DUST_STEP,
  REFINE_HIGH_GOLD_STEP,
  REFINE_HIGH_TIER_START,
  REFINE_MAX_LEVEL,
  RESPEC_FREE_COUNT,
  RESPEC_GOLD_STEP,
  SHOP_BLUEPRINTS,
  SHOP_RESTOCK_COST,
  STASH_CAPACITY,
  type BountyDef,
  type BountyEventKind,
  type BountyReward,
  type CodexCategory,
  type GloamExchangeDef,
  type HubPlateId,
} from '../../content/hub';
import { isChapterCleared, type ChapterState } from './chapter';
import {
  respecBuild,
  spentAttributePoints,
  spentSkillPoints,
  spentTalentPoints,
  type BuildState,
} from '../../content/build';
import { affixById } from '../../content/affixes';
import {
  EQUIP_SLOTS,
  LEGENDARIES,
  RARITY_AFFIX_COUNT,
  legendaryById,
  requireBase,
  type EquipSlot,
  type MaterialId,
} from '../../content/items';
import { Rng } from './math';
import { buyPrice, generateItem, normalizeItem, rollAffixes, type ItemInstance } from './items';
import { addItemAuto, removeItem, type ProfileState } from './inventory';

// ---------------------------------------------------------------------------
// Zones & hub state (persisted in SaveData v4)
// ---------------------------------------------------------------------------

// D-5 / D-7 / D-8 / D-9 / D-10: chapter zones (Chapters 1–4: a / b / boss) plus the Gloam Rift join the hub and the proving ground.
export const ZONE_IDS = [
  'hub',
  'proving',
  'ch1-a',
  'ch1-b',
  'ch1-boss',
  'ch2-a',
  'ch2-b',
  'ch2-boss',
  'ch3-a',
  'ch3-b',
  'ch3-boss',
  'ch4-a',
  'ch4-b',
  'ch4-boss',
  'rift',
] as const;
export type ZoneId = (typeof ZONE_IDS)[number];

/** Unknown / missing zone ids fall back to the hub (v3 saves migrate into Cinderhold). */
export function normalizeZoneId(raw: unknown): ZoneId {
  return typeof raw === 'string' && (ZONE_IDS as readonly string[]).includes(raw) ? (raw as ZoneId) : 'hub';
}

export interface BountyState {
  /** Bounty currently handed out by Mara, or null when she has nothing pending. */
  activeId: string | null;
  progress: number;
  completed: boolean;
  /** Number of bounties turned in; drives the rotation to the next bounty. */
  claimedCount: number;
}

export interface CodexState {
  monsters: string[];
  legendaries: string[];
  story: string[];
}

export interface HubState {
  stash: ItemInstance[];
  codex: CodexState;
  /** How many respecs Elowen has performed (first RESPEC_FREE_COUNT are free). */
  respecUsed: number;
  /** How many times Orrin's shelf has been restocked. */
  shopRestock: number;
  /** Offer ids already bought from the current shelf. */
  shopPurchased: string[];
  bounty: BountyState;
  /** D-11: how many Gloam Forge rerolls / exchanges have been performed (drives deterministic rolls). */
  gloamForgeCount: number;
}

export function createDefaultHubState(): HubState {
  return {
    stash: [],
    codex: { monsters: [], legendaries: [], story: [] },
    respecUsed: 0,
    shopRestock: 0,
    shopPurchased: [],
    bounty: { activeId: null, progress: 0, completed: false, claimedCount: 0 },
    gloamForgeCount: 0,
  };
}

export type HubFailReason =
  | 'gold'
  | 'space'
  | 'sold'
  | 'notFound'
  | 'maxLevel'
  | 'material'
  | 'rarity'
  | 'essence'
  | 'maxTier'
  | 'lock'
  | 'affix'
  | 'stashFull'
  | 'nothingToReset'
  | 'alreadyActive'
  | 'notComplete';

export type HubResult<T = Record<string, never>> = ({ ok: true } & T) | { ok: false; reason: HubFailReason };

function nonNegInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;
}

function pickKnownStrings(raw: unknown, known: ReadonlySet<string>): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string' && known.has(entry) && !out.includes(entry)) out.push(entry);
  }
  return out;
}

const MONSTER_IDS: ReadonlySet<string> = new Set(CODEX_MONSTERS.map((m) => m.id));
const STORY_IDS: ReadonlySet<string> = new Set(CODEX_STORY.map((s) => s.id));
const LEGENDARY_IDS: ReadonlySet<string> = new Set(LEGENDARIES.map((l) => l.id));

/** Validate persisted hub data; drops unknown items / ids and clamps every counter. */
export function normalizeHubState(raw: unknown): HubState {
  const base = createDefaultHubState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;

  const stash: ItemInstance[] = [];
  if (Array.isArray(obj.stash)) {
    const seen = new Set<string>();
    for (const entry of obj.stash) {
      if (stash.length >= STASH_CAPACITY) break;
      const item = normalizeItem(entry);
      if (!item || seen.has(item.uid)) continue;
      seen.add(item.uid);
      stash.push(item);
    }
  }

  const rawCodex = obj.codex && typeof obj.codex === 'object' && !Array.isArray(obj.codex) ? (obj.codex as Record<string, unknown>) : {};
  const codex: CodexState = {
    monsters: pickKnownStrings(rawCodex.monsters, MONSTER_IDS),
    legendaries: pickKnownStrings(rawCodex.legendaries, LEGENDARY_IDS),
    story: pickKnownStrings(rawCodex.story, STORY_IDS),
  };

  const rawPurchased = Array.isArray(obj.shopPurchased) ? obj.shopPurchased : [];
  const shopPurchased: string[] = [];
  for (const entry of rawPurchased) {
    if (typeof entry === 'string' && !shopPurchased.includes(entry)) shopPurchased.push(entry);
    if (shopPurchased.length >= 64) break;
  }

  const rawBounty = obj.bounty && typeof obj.bounty === 'object' && !Array.isArray(obj.bounty) ? (obj.bounty as Record<string, unknown>) : {};
  const claimedCount = nonNegInt(rawBounty.claimedCount, 0);
  const activeDef = typeof rawBounty.activeId === 'string' ? BOUNTIES.find((b) => b.id === rawBounty.activeId) : undefined;
  let bounty: BountyState;
  if (activeDef) {
    const progress = Math.min(activeDef.target, nonNegInt(rawBounty.progress, 0));
    bounty = { activeId: activeDef.id, progress, completed: progress >= activeDef.target, claimedCount };
  } else {
    bounty = { activeId: null, progress: 0, completed: false, claimedCount };
  }

  return {
    stash,
    codex,
    respecUsed: nonNegInt(obj.respecUsed, 0),
    shopRestock: nonNegInt(obj.shopRestock, 0),
    shopPurchased,
    bounty,
    gloamForgeCount: nonNegInt(obj.gloamForgeCount, 0),
  };
}

// ---------------------------------------------------------------------------
// D-19 — active hub town plate
// ---------------------------------------------------------------------------

/**
 * D-19: the hub town plate follows the campaign — the furthest unlocked chapter that has not
 * been cleared yet (Cinderhold → Saltmere → Embergate → Last Bastion). After Chapter 4 is
 * cleared the hub remains at the Last Bastion; a re-oath cycle restarts at Cinderhold.
 */
export function activeHubPlateId(chapter: ChapterState): HubPlateId {
  if (!isChapterCleared(chapter, 'ch1')) return 'ch1';
  if (!isChapterCleared(chapter, 'ch2')) return 'ch2';
  if (!isChapterCleared(chapter, 'ch3')) return 'ch3';
  return 'ch4';
}

// ---------------------------------------------------------------------------
// Codex
// ---------------------------------------------------------------------------

export function isCodexDiscovered(hub: HubState, category: CodexCategory, id: string): boolean {
  return hub.codex[category].includes(id);
}

/** Record a codex discovery; returns the same state object when already known. */
export function discoverCodex(hub: HubState, category: CodexCategory, id: string): HubState {
  const known: ReadonlySet<string> =
    category === 'monsters' ? MONSTER_IDS : category === 'legendaries' ? LEGENDARY_IDS : STORY_IDS;
  if (!known.has(id) || hub.codex[category].includes(id)) return hub;
  return { ...hub, codex: { ...hub.codex, [category]: [...hub.codex[category], id] } };
}

/** Legendaries the character owns anywhere (bag, equipment or stash) count as discovered. */
export function ownedLegendaryIds(profile: ProfileState, hub: HubState): string[] {
  const out = new Set<string>(hub.codex.legendaries);
  for (const placed of profile.inventory.items) {
    if (placed.item.legendaryId) out.add(placed.item.legendaryId);
  }
  for (const slot of EQUIP_SLOTS) {
    const item = profile.equipment[slot];
    if (item?.legendaryId) out.add(item.legendaryId);
  }
  for (const item of hub.stash) {
    if (item.legendaryId) out.add(item.legendaryId);
  }
  return LEGENDARIES.filter((l) => out.has(l.id)).map((l) => l.id);
}

// ---------------------------------------------------------------------------
// Mara: bounties
// ---------------------------------------------------------------------------

export function currentBounty(hub: HubState): BountyDef | null {
  if (!hub.bounty.activeId) return null;
  return BOUNTIES.find((b) => b.id === hub.bounty.activeId) ?? null;
}

/** The bounty Mara will hand out next (rotates through BOUNTIES by claimedCount). */
export function nextBounty(hub: HubState): BountyDef {
  return BOUNTIES[hub.bounty.claimedCount % BOUNTIES.length] as BountyDef;
}

export function acceptBounty(hub: HubState): HubResult<{ hub: HubState; bounty: BountyDef }> {
  if (hub.bounty.activeId !== null) return { ok: false, reason: 'alreadyActive' };
  const bounty = nextBounty(hub);
  return {
    ok: true,
    bounty,
    hub: {
      ...hub,
      bounty: { ...hub.bounty, activeId: bounty.id, progress: 0, completed: false },
    },
  };
}

/** Advance the active bounty on a gameplay event (kill / wave / chest). */
export function applyBountyEvent(hub: HubState, event: BountyEventKind): HubState {
  const bounty = currentBounty(hub);
  if (!bounty || bounty.event !== event || hub.bounty.completed) return hub;
  const progress = Math.min(bounty.target, hub.bounty.progress + 1);
  return {
    ...hub,
    bounty: { ...hub.bounty, progress, completed: progress >= bounty.target },
  };
}

export function claimBounty(
  hub: HubState,
): HubResult<{ hub: HubState; bounty: BountyDef; reward: BountyReward }> {
  const bounty = currentBounty(hub);
  if (!bounty) return { ok: false, reason: 'notFound' };
  if (!hub.bounty.completed) return { ok: false, reason: 'notComplete' };
  return {
    ok: true,
    bounty,
    reward: bounty.reward,
    hub: {
      ...hub,
      bounty: { activeId: null, progress: 0, completed: false, claimedCount: hub.bounty.claimedCount + 1 },
    },
  };
}

// ---------------------------------------------------------------------------
// Orrin: shop stock, buying, selling & restocking
// ---------------------------------------------------------------------------

export interface ShopOffer {
  /** Stable id (`<restock>-<shelfIndex>`). */
  id: string;
  index: number;
  item: ItemInstance;
  price: number;
}

function shopSeed(characterSeed: number, restock: number): number {
  let h = (Math.floor(characterSeed) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (restock + 0x85ebca6b), 0xc2b2ae35) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

/** Deterministic shelf for a character seed + restock counter. */
export function rollShopStock(characterSeed: number, restock: number): ShopOffer[] {
  const rng = new Rng(shopSeed(characterSeed, restock));
  return SHOP_BLUEPRINTS.map((bp, index) => {
    const rolled = generateItem(rng, bp.ilvl, { baseId: bp.baseId, rarity: bp.rarity });
    // Purchased items keep this stable uid so a shelf entry can never be bought twice.
    const item: ItemInstance = { ...rolled, uid: `shop_${restock}_${index}` };
    return { id: `${restock}-${index}`, index, item, price: buyPrice(item) };
  });
}

export function buyShopOffer(
  profile: ProfileState,
  hub: HubState,
  offer: ShopOffer,
): HubResult<{ profile: ProfileState; hub: HubState }> {
  if (hub.shopPurchased.includes(offer.id)) return { ok: false, reason: 'sold' };
  if (profile.gold < offer.price) return { ok: false, reason: 'gold' };
  const inventory = addItemAuto(profile.inventory, offer.item);
  if (!inventory) return { ok: false, reason: 'space' };
  return {
    ok: true,
    profile: { ...profile, gold: profile.gold - offer.price, inventory },
    hub: { ...hub, shopPurchased: [...hub.shopPurchased, offer.id] },
  };
}

export function restockShop(profile: ProfileState, hub: HubState): HubResult<{ profile: ProfileState; hub: HubState }> {
  if (profile.gold < SHOP_RESTOCK_COST) return { ok: false, reason: 'gold' };
  return {
    ok: true,
    profile: { ...profile, gold: profile.gold - SHOP_RESTOCK_COST },
    hub: { ...hub, shopRestock: hub.shopRestock + 1, shopPurchased: [] },
  };
}

// ---------------------------------------------------------------------------
// Orrin: refine (淬煉)
// ---------------------------------------------------------------------------

export interface RefineCost {
  gold: number;
  emberDust: number;
}

/**
 * Cost to refine an item by +1, or null when it is already +REFINE_MAX_LEVEL (+10).
 * D-19: +1..+5 keep the original curve; +6..+10 add +25% gold and +2 Ember Dust per high-tier step.
 */
export function refineCost(item: ItemInstance): RefineCost | null {
  if (item.upgradeLevel >= REFINE_MAX_LEVEL) return null;
  const base = requireBase(item.baseId);
  const next = item.upgradeLevel + 1;
  const highSteps = Math.max(0, next - (REFINE_HIGH_TIER_START - 1));
  return {
    gold: Math.max(
      10,
      Math.round(base.price * (0.3 + 0.2 * next) * (1 + REFINE_HIGH_GOLD_STEP * highSteps)),
    ),
    emberDust: next + REFINE_HIGH_DUST_STEP * highSteps,
  };
}

function payRefine(profile: ProfileState, cost: RefineCost): ProfileState {
  return {
    ...profile,
    gold: profile.gold - cost.gold,
    materials: { ...profile.materials, emberDust: profile.materials.emberDust - cost.emberDust },
  };
}

/** Refine an item in the bag or an equipped slot by +1 (never fails once paid). */
export function refineItem(profile: ProfileState, uid: string): HubResult<{ profile: ProfileState; level: number }> {
  const placed = profile.inventory.items.find((p) => p.item.uid === uid);
  if (placed) {
    const cost = refineCost(placed.item);
    if (!cost) return { ok: false, reason: 'maxLevel' };
    if (profile.gold < cost.gold) return { ok: false, reason: 'gold' };
    if (profile.materials.emberDust < cost.emberDust) return { ok: false, reason: 'material' };
    const upgraded: ItemInstance = { ...placed.item, upgradeLevel: placed.item.upgradeLevel + 1 };
    const paid = payRefine(profile, cost);
    return {
      ok: true,
      level: upgraded.upgradeLevel,
      profile: {
        ...paid,
        inventory: {
          ...paid.inventory,
          items: paid.inventory.items.map((p) => (p.item.uid === uid ? { ...p, item: upgraded } : p)),
        },
      },
    };
  }
  for (const slot of EQUIP_SLOTS) {
    const item = profile.equipment[slot];
    if (!item || item.uid !== uid) continue;
    const cost = refineCost(item);
    if (!cost) return { ok: false, reason: 'maxLevel' };
    if (profile.gold < cost.gold) return { ok: false, reason: 'gold' };
    if (profile.materials.emberDust < cost.emberDust) return { ok: false, reason: 'material' };
    const upgraded: ItemInstance = { ...item, upgradeLevel: item.upgradeLevel + 1 };
    const paid = payRefine(profile, cost);
    return {
      ok: true,
      level: upgraded.upgradeLevel,
      profile: { ...paid, equipment: { ...paid.equipment, [slot]: upgraded } },
    };
  }
  return { ok: false, reason: 'notFound' };
}

// ---------------------------------------------------------------------------
// Orrin: Gloam Forge (D-11) — reroll rare/legendary affixes & exchange Gloam Residue
// ---------------------------------------------------------------------------

export interface GloamRerollCost {
  gold: number;
  gloamResidue: number;
}

/** True when an item can have its affixes rerolled at the Gloam Forge (rare / legendary only). */
export function isGloamRerollable(item: ItemInstance): boolean {
  return (GLOAM_REROLL_RARITIES as readonly string[]).includes(item.rarity);
}

/** True when the affix at `affixIndex` can be locked during a Gloam reroll. */
export function isGloamLockable(item: ItemInstance, affixIndex: number): boolean {
  if (!isGloamRerollable(item)) return false;
  if (!Number.isInteger(affixIndex) || affixIndex < 0 || affixIndex >= item.affixes.length) return false;
  const roll = item.affixes[affixIndex];
  return Boolean(roll && affixById(roll.affixId));
}

/**
 * Gold + Gloam Residue cost to reroll an item's affixes, or null for unsupported rarities.
 * D-14: locking an affix multiplies the gold cost by GLOAM_LOCK_GOLD_MULT (×1.5) and adds
 * GLOAM_LOCK_RESIDUE_BONUS residue. D-19: up to GLOAM_LOCK_MAX = 2 locks, each adding +0.5×
 * gold (1 lock ×1.5, 2 locks ×2.0) and +3 residue.
 */
export function gloamRerollCost(item: ItemInstance, lockedCount = 0): GloamRerollCost | null {
  if (!isGloamRerollable(item)) return null;
  const key = item.rarity as 'rare' | 'legendary';
  const baseGold = GLOAM_REROLL_GOLD_BASE[key] + GLOAM_REROLL_GOLD_PER_ILVL[key] * Math.max(1, item.ilvl);
  const locks = Number.isFinite(lockedCount)
    ? Math.max(0, Math.min(GLOAM_LOCK_MAX, Math.floor(lockedCount)))
    : 0;
  if (locks <= 0) {
    return { gold: baseGold, gloamResidue: GLOAM_REROLL_RESIDUE[key] };
  }
  return {
    gold: Math.round(baseGold * (1 + (GLOAM_LOCK_GOLD_MULT - 1) * locks)),
    gloamResidue: GLOAM_REROLL_RESIDUE[key] + GLOAM_LOCK_RESIDUE_BONUS * locks,
  };
}

/** D-19: normalize a single lock index or a list of lock indexes into a plain array. */
function normalizeLockList(locked: number | readonly number[] | null | undefined): number[] {
  if (locked == null) return [];
  return typeof locked === 'number' ? [locked] : [...locked];
}

export function gloamExchangeById(id: string): GloamExchangeDef | undefined {
  return GLOAM_EXCHANGES.find((def) => def.id === id);
}

function hashSalt(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Deterministic seed for a Gloam Forge action: character seed + forge counter + action salt. */
function gloamForgeSeed(characterSeed: number, count: number, salt: number): number {
  let h = (Math.floor(characterSeed) ^ 0x51ed270b) >>> 0;
  h = Math.imul(h ^ (nonNegInt(count) + 0x9e3779b9), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (salt >>> 0), 0xc2b2ae35) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

/**
 * Pure affix reroll: keeps base, rarity, ilvl, upgradeLevel, rareTitleId / legendaryId and uid.
 * D-14: pass `lockedIndex` to preserve that affix exactly (same id / tier / value) while the
 * remaining affixes are rerolled; the locked affix keeps its index when the rolled count allows.
 * D-19: pass an array of up to GLOAM_LOCK_MAX indexes (or a single number) to keep several affixes.
 */
export function rerollItemAffixes(
  item: ItemInstance,
  rng: Rng,
  lockedIndex?: number | readonly number[] | null,
): ItemInstance {
  if (!isGloamRerollable(item)) return item;
  let count: number;
  if (item.rarity === 'legendary') {
    const legendary = item.legendaryId ? legendaryById(item.legendaryId) : undefined;
    count = legendary?.affixCount ?? 3;
  } else {
    const counts = RARITY_AFFIX_COUNT[item.rarity];
    count = rng.int(counts.min, counts.max);
  }
  const uniqueLocks = [...new Set(normalizeLockList(lockedIndex).filter((idx) => isGloamLockable(item, idx)))]
    .sort((a, b) => a - b)
    .slice(0, GLOAM_LOCK_MAX);
  if (uniqueLocks.length === 0) {
    return { ...item, affixes: rollAffixes(rng, count, item.ilvl) };
  }
  const excluded = new Set<string>();
  for (const idx of uniqueLocks) {
    const def = affixById(item.affixes[idx]!.affixId);
    if (def) excluded.add(def.group);
  }
  const rolled = rollAffixes(rng, Math.max(0, count - uniqueLocks.length), item.ilvl, excluded);
  const affixes = [...rolled];
  for (const idx of uniqueLocks) {
    affixes.splice(Math.min(idx, affixes.length), 0, { ...item.affixes[idx]! });
  }
  return { ...item, affixes };
}

function locateOwnedItem(profile: ProfileState, uid: string): { item: ItemInstance; slot: EquipSlot | null } | null {
  const bagItem = profile.inventory.items.find((p) => p.item.uid === uid)?.item;
  if (bagItem) return { item: bagItem, slot: null };
  for (const candidate of EQUIP_SLOTS) {
    const item = profile.equipment[candidate];
    if (item && item.uid === uid) return { item, slot: candidate };
  }
  return null;
}

function withReplacedItem(
  profile: ProfileState,
  uid: string,
  slot: EquipSlot | null,
  next: ItemInstance,
): ProfileState {
  if (slot) return { ...profile, equipment: { ...profile.equipment, [slot]: next } };
  return {
    ...profile,
    inventory: {
      ...profile.inventory,
      items: profile.inventory.items.map((p) => (p.item.uid === uid ? { ...p, item: next } : p)),
    },
  };
}

/**
 * Reroll a bag or equipped rare/legendary item's affixes for gold + Gloam Residue.
 * D-14: when `lockedIndex` is a valid affix index, that affix is kept untouched and the
 * locked reroll price applies; an invalid lock index fails with `lock` and no side effects.
 * D-19: `lockedIndex` may be an array of 1–2 valid affix indexes (GLOAM_LOCK_MAX = 2).
 */
export function gloamRerollItem(
  profile: ProfileState,
  hub: HubState,
  uid: string,
  characterSeed: number,
  lockedIndex: number | null | readonly number[] = null,
): HubResult<{ profile: ProfileState; hub: HubState; item: ItemInstance; cost: GloamRerollCost }> {
  const located = locateOwnedItem(profile, uid);
  if (!located) return { ok: false, reason: 'notFound' };
  if (!isGloamRerollable(located.item)) return { ok: false, reason: 'rarity' };
  const locks = normalizeLockList(lockedIndex);
  if (locks.length > GLOAM_LOCK_MAX || new Set(locks).size !== locks.length) {
    return { ok: false, reason: 'lock' };
  }
  for (const idx of locks) {
    if (!isGloamLockable(located.item, idx)) return { ok: false, reason: 'lock' };
  }
  const cost = gloamRerollCost(located.item, locks.length);
  if (!cost) return { ok: false, reason: 'rarity' };
  if (profile.gold < cost.gold) return { ok: false, reason: 'gold' };
  if (profile.materials.gloamResidue < cost.gloamResidue) return { ok: false, reason: 'material' };

  const rng = new Rng(gloamForgeSeed(characterSeed, hub.gloamForgeCount, hashSalt(`reroll:${uid}`)));
  const rerolled = rerollItemAffixes(located.item, rng, locks.length > 0 ? locks : null);
  const paid: ProfileState = {
    ...profile,
    gold: profile.gold - cost.gold,
    materials: { ...profile.materials, gloamResidue: profile.materials.gloamResidue - cost.gloamResidue },
  };
  return {
    ok: true,
    item: rerolled,
    cost,
    profile: withReplacedItem(paid, uid, located.slot, rerolled),
    hub: { ...hub, gloamForgeCount: hub.gloamForgeCount + 1 },
  };
}

// ---------------------------------------------------------------------------
// D-19 — Orrin: Gloam Targeted Reroll (replace exactly one chosen affix)
// ---------------------------------------------------------------------------

export interface GloamTargetCost {
  gold: number;
  gloamResidue: number;
}

/** True when the affix at `affixIndex` can be rerolled on its own (rare / legendary, known affix). */
export function isGloamTargetRerollable(item: ItemInstance, affixIndex: number): boolean {
  if (!isGloamRerollable(item)) return false;
  if (!Number.isInteger(affixIndex) || affixIndex < 0 || affixIndex >= item.affixes.length) return false;
  return Boolean(affixById(item.affixes[affixIndex]!.affixId));
}

/** D-19: gold + Gloam Residue cost to reroll exactly one chosen affix, or null when not allowed. */
export function gloamTargetRerollCost(item: ItemInstance, affixIndex: number): GloamTargetCost | null {
  if (!isGloamTargetRerollable(item, affixIndex)) return null;
  const key = item.rarity as 'rare' | 'legendary';
  const baseGold = GLOAM_REROLL_GOLD_BASE[key] + GLOAM_REROLL_GOLD_PER_ILVL[key] * Math.max(1, item.ilvl);
  return {
    gold: Math.round(baseGold * GLOAM_TARGET_GOLD_MULT),
    gloamResidue: GLOAM_REROLL_RESIDUE[key] + GLOAM_TARGET_RESIDUE_BONUS,
  };
}

/**
 * Pure single-affix reroll: replaces only the affix at `affixIndex` with a fresh legal roll that
 * does not duplicate any group already present on the item. Count, order and identity fields stay.
 */
export function rerollSingleAffix(item: ItemInstance, rng: Rng, affixIndex: number): ItemInstance {
  if (!isGloamTargetRerollable(item, affixIndex)) return item;
  const excluded = new Set<string>();
  item.affixes.forEach((roll, i) => {
    if (i === affixIndex) return;
    const def = affixById(roll.affixId);
    if (def) excluded.add(def.group);
  });
  const rolled = rollAffixes(rng, 1, item.ilvl, excluded);
  if (rolled.length === 0) return item;
  const affixes = item.affixes.map((roll, i) => (i === affixIndex ? rolled[0]! : { ...roll }));
  return { ...item, affixes };
}

/**
 * D-19: reroll exactly one chosen affix on a bag/equipped rare or legendary item for gold + residue.
 * The other affixes (id / tier / value / order), rarity, base, ilvl, upgradeLevel and legendary power stay.
 */
export function gloamRerollSingleItem(
  profile: ProfileState,
  hub: HubState,
  uid: string,
  affixIndex: number,
  characterSeed: number,
): HubResult<{ profile: ProfileState; hub: HubState; item: ItemInstance; affixIndex: number; cost: GloamTargetCost }> {
  const located = locateOwnedItem(profile, uid);
  if (!located) return { ok: false, reason: 'notFound' };
  if (!isGloamRerollable(located.item)) return { ok: false, reason: 'rarity' };
  const cost = gloamTargetRerollCost(located.item, affixIndex);
  if (!cost) return { ok: false, reason: 'affix' };
  if (profile.gold < cost.gold) return { ok: false, reason: 'gold' };
  if (profile.materials.gloamResidue < cost.gloamResidue) return { ok: false, reason: 'material' };

  const rng = new Rng(gloamForgeSeed(characterSeed, hub.gloamForgeCount, hashSalt(`target:${uid}:${affixIndex}`)));
  const rerolled = rerollSingleAffix(located.item, rng, affixIndex);
  const paid: ProfileState = {
    ...profile,
    gold: profile.gold - cost.gold,
    materials: { ...profile.materials, gloamResidue: profile.materials.gloamResidue - cost.gloamResidue },
  };
  return {
    ok: true,
    item: rerolled,
    affixIndex,
    cost,
    profile: withReplacedItem(paid, uid, located.slot, rerolled),
    hub: { ...hub, gloamForgeCount: hub.gloamForgeCount + 1 },
  };
}

/** Exchange Gloam Residue (+ gold where listed) for a cache item or materials. */
export function gloamExchange(
  profile: ProfileState,
  hub: HubState,
  packId: string,
  characterSeed: number,
): HubResult<{ profile: ProfileState; hub: HubState; pack: GloamExchangeDef; item?: ItemInstance }> {
  const pack = gloamExchangeById(packId);
  if (!pack) return { ok: false, reason: 'notFound' };
  if (profile.gold < pack.costGold) return { ok: false, reason: 'gold' };
  if (profile.materials.gloamResidue < pack.costResidue) return { ok: false, reason: 'material' };

  let nextProfile: ProfileState = {
    ...profile,
    gold: profile.gold - pack.costGold,
    materials: { ...profile.materials, gloamResidue: profile.materials.gloamResidue - pack.costResidue },
  };
  let grantedItem: ItemInstance | undefined;
  if (pack.item) {
    const rng = new Rng(gloamForgeSeed(characterSeed, hub.gloamForgeCount, hashSalt(`exchange:${pack.id}`)));
    const legendary = rng.next() < pack.item.legendaryChance;
    const rolled = generateItem(rng, pack.item.ilvl, { rarity: legendary ? 'legendary' : 'rare' });
    const inventory = addItemAuto(nextProfile.inventory, rolled);
    if (!inventory) return { ok: false, reason: 'space' };
    grantedItem = rolled;
    nextProfile = { ...nextProfile, inventory };
  }
  if (pack.grant) {
    const materials = { ...nextProfile.materials };
    for (const [key, amount] of Object.entries(pack.grant)) {
      if (amount) materials[key as MaterialId] += amount;
    }
    nextProfile = { ...nextProfile, materials };
  }
  return {
    ok: true,
    pack,
    item: grantedItem,
    profile: nextProfile,
    hub: { ...hub, gloamForgeCount: hub.gloamForgeCount + 1 },
  };
}

// ---------------------------------------------------------------------------
// Orrin: Gloam Ascension (D-12) — deterministically raise one affix by one tier
// ---------------------------------------------------------------------------

export interface GloamAscendCost {
  gold: number;
  gloamResidue: number;
  legendaryEssence: number;
}

/** True when a rare/legendary item has at least one affix below the top tier. */
export function isGloamAscendable(item: ItemInstance): boolean {
  if (!isGloamRerollable(item)) return false;
  return item.affixes.some((roll) => roll.tier < GLOAM_ASCEND_MAX_TIER && Boolean(affixById(roll.affixId)));
}

/** Cost to ascend the affix at `affixIndex` by one tier, or null when it cannot be ascended. */
export function gloamAscendCost(item: ItemInstance, affixIndex: number): GloamAscendCost | null {
  if (!isGloamRerollable(item)) return null;
  if (!Number.isInteger(affixIndex) || affixIndex < 0) return null;
  const roll = item.affixes[affixIndex];
  if (!roll || roll.tier >= GLOAM_ASCEND_MAX_TIER) return null;
  if (!affixById(roll.affixId)) return null;
  const key = item.rarity as 'rare' | 'legendary';
  return {
    gold: GLOAM_ASCEND_GOLD_BASE[key] + GLOAM_ASCEND_GOLD_PER_ILVL[key] * Math.max(1, item.ilvl),
    gloamResidue: GLOAM_ASCEND_RESIDUE[key],
    legendaryEssence: GLOAM_ASCEND_ESSENCE[key],
  };
}

/**
 * Raise one affix on a bag/equipped rare or legendary item by one tier (0 → 1 → 2).
 * The new value is rolled inside the new tier's range (never below the old value) from a
 * deterministic seed; everything else on the item is preserved and `gloamForgeCount` advances.
 */
export function gloamAscendAffix(
  profile: ProfileState,
  hub: HubState,
  uid: string,
  affixIndex: number,
  characterSeed: number,
): HubResult<{
  profile: ProfileState;
  hub: HubState;
  item: ItemInstance;
  affixIndex: number;
  affixId: string;
  tier: number;
  value: number;
  cost: GloamAscendCost;
}> {
  const located = locateOwnedItem(profile, uid);
  if (!located) return { ok: false, reason: 'notFound' };
  if (!isGloamRerollable(located.item)) return { ok: false, reason: 'rarity' };
  const roll = Number.isInteger(affixIndex) && affixIndex >= 0 ? located.item.affixes[affixIndex] : undefined;
  const affix = roll ? affixById(roll.affixId) : undefined;
  if (!roll || !affix) return { ok: false, reason: 'maxTier' };
  if (roll.tier >= GLOAM_ASCEND_MAX_TIER) return { ok: false, reason: 'maxTier' };
  const cost = gloamAscendCost(located.item, affixIndex);
  if (!cost) return { ok: false, reason: 'maxTier' };
  if (profile.gold < cost.gold) return { ok: false, reason: 'gold' };
  if (profile.materials.gloamResidue < cost.gloamResidue) return { ok: false, reason: 'material' };
  if (profile.materials.legendaryEssence < cost.legendaryEssence) return { ok: false, reason: 'essence' };

  const nextTier = roll.tier + 1;
  const tierDef = affix.tiers[nextTier]!;
  const rng = new Rng(
    gloamForgeSeed(characterSeed, hub.gloamForgeCount, hashSalt(`ascend:${uid}:${affixIndex}`)),
  );
  const rolled = Math.round(rng.range(tierDef.min, tierDef.max) * 10) / 10;
  const value = Math.max(roll.value, rolled);
  const nextAffixes = located.item.affixes.map((entry, i) =>
    i === affixIndex ? { ...entry, tier: nextTier, value } : entry,
  );
  const ascended: ItemInstance = { ...located.item, affixes: nextAffixes };
  const paid: ProfileState = {
    ...profile,
    gold: profile.gold - cost.gold,
    materials: {
      ...profile.materials,
      gloamResidue: profile.materials.gloamResidue - cost.gloamResidue,
      legendaryEssence: profile.materials.legendaryEssence - cost.legendaryEssence,
    },
  };
  return {
    ok: true,
    item: ascended,
    affixIndex,
    affixId: roll.affixId,
    tier: nextTier,
    value,
    cost,
    profile: withReplacedItem(paid, uid, located.slot, ascended),
    hub: { ...hub, gloamForgeCount: hub.gloamForgeCount + 1 },
  };
}

// ---------------------------------------------------------------------------
// Old Pell: stash deposit / withdraw
// ---------------------------------------------------------------------------

export function depositToStash(profile: ProfileState, hub: HubState, uid: string): HubResult<{ profile: ProfileState; hub: HubState }> {
  const placed = profile.inventory.items.find((p) => p.item.uid === uid);
  if (!placed) return { ok: false, reason: 'notFound' };
  if (hub.stash.length >= STASH_CAPACITY) return { ok: false, reason: 'stashFull' };
  return {
    ok: true,
    profile: { ...profile, inventory: removeItem(profile.inventory, uid) },
    hub: { ...hub, stash: [...hub.stash, placed.item] },
  };
}

export function withdrawFromStash(profile: ProfileState, hub: HubState, uid: string): HubResult<{ profile: ProfileState; hub: HubState }> {
  const item = hub.stash.find((i) => i.uid === uid);
  if (!item) return { ok: false, reason: 'notFound' };
  const inventory = addItemAuto(profile.inventory, item);
  if (!inventory) return { ok: false, reason: 'space' };
  return {
    ok: true,
    profile: { ...profile, inventory },
    hub: { ...hub, stash: hub.stash.filter((i) => i.uid !== uid) },
  };
}

// ---------------------------------------------------------------------------
// Sister Elowen: respec (first three free, then gold)
// ---------------------------------------------------------------------------

export function freeRespecsLeft(respecUsed: number): number {
  return Math.max(0, RESPEC_FREE_COUNT - Math.max(0, respecUsed));
}

/** Gold cost of the next respec: 0 for the first three, then 50, 100, 150 … */
export function respecGoldCost(respecUsed: number): number {
  const used = Math.max(0, respecUsed);
  if (used < RESPEC_FREE_COUNT) return 0;
  return RESPEC_GOLD_STEP * (used - RESPEC_FREE_COUNT + 1);
}

export function hasRespecTarget(build: BuildState): boolean {
  return spentSkillPoints(build) + spentTalentPoints(build) + spentAttributePoints(build) > 0;
}

export function respecAtElowen(
  build: BuildState,
  profile: ProfileState,
  hub: HubState,
): HubResult<{ build: BuildState; profile: ProfileState; hub: HubState; cost: number; free: boolean }> {
  if (!hasRespecTarget(build)) return { ok: false, reason: 'nothingToReset' };
  const cost = respecGoldCost(hub.respecUsed);
  if (profile.gold < cost) return { ok: false, reason: 'gold' };
  return {
    ok: true,
    cost,
    free: cost === 0,
    build: respecBuild(build),
    profile: cost > 0 ? { ...profile, gold: profile.gold - cost } : profile,
    hub: { ...hub, respecUsed: hub.respecUsed + 1 },
  };
}
