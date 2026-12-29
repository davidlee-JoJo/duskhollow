import { z } from 'zod';
import { AFFIXES, affixById, affixTierIndex } from '../../content/affixes';
import {
  EQUIP_SLOTS,
  ITEM_BASES,
  ITEM_STATS,
  LEGENDARIES,
  RARITIES,
  RARITY_AFFIX_COUNT,
  RARITY_PRICE_MULT,
  RARE_TITLE_IDS,
  baseById,
  legendaryById,
  requireBase,
  type EquipSlot,
  type ItemBaseDef,
  type ItemSlotKind,
  type ItemStat,
  type MaterialId,
  type Rarity,
} from '../../content/items';
import { SET_LIST, setById, setForPiece } from '../../content/sets';
import type { GearStats } from '../../content/build';
import { REFINE_ARMOR_PER_LEVEL, REFINE_DAMAGE_PER_LEVEL, REFINE_MAX_LEVEL } from '../../content/hub';
import type { Rng } from './math';

// ---------------------------------------------------------------------------
// Item instances
// ---------------------------------------------------------------------------

export interface ItemAffixRoll {
  affixId: string;
  tier: number;
  value: number;
}

export interface ItemInstance {
  uid: string;
  baseId: string;
  rarity: Rarity;
  ilvl: number;
  affixes: ItemAffixRoll[];
  legendaryId?: string;
  /** D-23: set id for `rarity: 'set'` items. */
  setId?: string;
  rareTitleId?: string;
  upgradeLevel: number;
}

export const ItemInstanceSchema = z.object({
  uid: z.string().min(1),
  baseId: z.string().min(1),
  rarity: z.enum(['common', 'magic', 'rare', 'legendary', 'set']),
  ilvl: z.number().int().min(1).max(30),
  affixes: z.array(
    z.object({
      affixId: z.string().min(1),
      tier: z.number().int().min(0).max(2),
      value: z.number().finite(),
    }),
  ),
  legendaryId: z.string().optional(),
  setId: z.string().optional(),
  rareTitleId: z.string().optional(),
  upgradeLevel: z.number().int().min(0).max(REFINE_MAX_LEVEL),
});

/** Repair/validate a persisted item; returns null when invalid. */
export function normalizeItem(raw: unknown): ItemInstance | null {
  const parsed = ItemInstanceSchema.safeParse(raw);
  if (!parsed.success) return null;
  const item = parsed.data;
  if (!baseById(item.baseId)) return null;
  if (item.legendaryId && !legendaryById(item.legendaryId)) delete item.legendaryId;
  // D-23: validate set pieces (setId + base must match one of its four pieces).
  if (item.setId && !setForPiece(item.setId, item.baseId)) delete item.setId;
  item.affixes = item.affixes.filter((a) => affixById(a.affixId));
  return item;
}

let uidCounter = 0;

function nextUid(rng: Rng): string {
  uidCounter += 1;
  return `it_${Math.floor(rng.next() * 0xffffffff).toString(36)}_${uidCounter.toString(36)}`;
}

/** Deterministic ids in tests that snapshot profile data. */
export function resetUidCounter(): void {
  uidCounter = 0;
}

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

export interface GenerateItemOptions {
  slot?: ItemSlotKind;
  rarity?: Rarity;
  legendaryId?: string;
  /** D-23: force a specific set piece (or set rarity with a random set). */
  setId?: string;
  /** Force a specific base (used for starter items / tests). */
  baseId?: string;
}

function rollRarity(rng: Rng, ilvl: number): Rarity {
  const weights: [Rarity, number][] = [
    ['common', Math.max(8, 46 - ilvl * 1.5)],
    ['magic', 34 + ilvl * 0.8],
    ['rare', 8 + ilvl * 1.1],
    ['legendary', ilvl >= 4 ? 1 + ilvl * 0.15 : 0],
  ];
  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng.next() * total;
  for (const [rarity, w] of weights) {
    roll -= w;
    if (roll <= 0) return rarity;
  }
  return 'common';
}

export function rollAffixes(
  rng: Rng,
  count: number,
  ilvl: number,
  excludeGroups?: ReadonlySet<string>,
): ItemAffixRoll[] {
  if (count <= 0) return [];
  const pool = rng.shuffle([...AFFIXES]);
  const usedGroups = new Set<string>();
  const out: ItemAffixRoll[] = [];
  for (const affix of pool) {
    if (out.length >= count) break;
    if (usedGroups.has(affix.group) || excludeGroups?.has(affix.group)) continue;
    usedGroups.add(affix.group);
    const tier = affixTierIndex(affix, ilvl);
    const tierDef = affix.tiers[tier]!;
    const value = Math.round(rng.range(tierDef.min, tierDef.max) * 10) / 10;
    out.push({ affixId: affix.id, tier, value });
  }
  return out;
}

function candidatesFor(slot: ItemSlotKind | undefined, ilvl: number): ItemBaseDef[] {
  const bySlot: ItemBaseDef[] = slot ? ITEM_BASES.filter((b) => b.slot === slot) : [...ITEM_BASES];
  const pool = bySlot.filter((b) => b.ilvl <= ilvl + 2);
  if (pool.length > 0) return pool;
  const fallback = bySlot.filter((b) => b.ilvl <= ilvl);
  return fallback.length > 0 ? fallback : bySlot;
}

export function generateItem(rng: Rng, ilvlRaw: number, opts: GenerateItemOptions = {}): ItemInstance {
  const ilvl = Math.max(1, Math.min(30, Math.round(ilvlRaw)));
  const wantsLegendary = Boolean(opts.legendaryId) || opts.rarity === 'legendary';
  const rolledRarity = wantsLegendary ? 'legendary' : (opts.rarity ?? rollRarity(rng, ilvl));

  if (rolledRarity === 'legendary') {
    const legendary = opts.legendaryId
      ? legendaryById(opts.legendaryId)
      : rng.pick([...LEGENDARIES].filter((l) => requireBase(l.baseId).ilvl <= ilvl + 4));
    if (legendary) {
      const base = requireBase(legendary.baseId);
      const itemIlvl = Math.max(ilvl, base.ilvl);
      return {
        uid: nextUid(rng),
        baseId: base.id,
        rarity: 'legendary',
        ilvl: itemIlvl,
        affixes: rollAffixes(rng, legendary.affixCount, itemIlvl),
        legendaryId: legendary.id,
        upgradeLevel: 0,
      };
    }
  }

  // D-23: set pieces (4 items × 6 sets). `setId` selects the set; a base/slot narrows the piece.
  if (opts.setId || opts.rarity === 'set') {
    let set = opts.setId ? setById(opts.setId) : undefined;
    if (opts.baseId) {
      const matching = SET_LIST.find((s) => s.baseIds.includes(opts.baseId as string));
      if (matching && (!set || set.id !== matching.id)) set = matching;
    }
    if (!set) {
      let candidates = SET_LIST.filter((s) =>
        opts.slot ? s.baseIds.some((id) => requireBase(id).slot === opts.slot) : true,
      );
      if (candidates.length === 0) candidates = [...SET_LIST];
      set = rng.pick(candidates);
    }
    const baseId = opts.baseId && set.baseIds.includes(opts.baseId) ? opts.baseId : rng.pick([...set.baseIds]);
    const base = requireBase(baseId);
    return {
      uid: nextUid(rng),
      baseId: base.id,
      rarity: 'set',
      ilvl: Math.max(ilvl, base.ilvl),
      affixes: rollAffixes(rng, RARITY_AFFIX_COUNT.set.min, ilvl),
      setId: set.id,
      upgradeLevel: 0,
    };
  }

  const rarity: Rarity = rolledRarity;
  const base = opts.baseId
    ? requireBase(opts.baseId)
    : rng.pick(candidatesFor(opts.slot, ilvl));
  const counts = RARITY_AFFIX_COUNT[rarity];
  const affixCount = rng.int(counts.min, counts.max);
  const item: ItemInstance = {
    uid: nextUid(rng),
    baseId: base.id,
    rarity,
    ilvl: Math.max(ilvl, base.ilvl),
    affixes: rollAffixes(rng, affixCount, ilvl),
    upgradeLevel: 0,
  };
  if (rarity === 'rare') item.rareTitleId = rng.pick([...RARE_TITLE_IDS]);
  return item;
}

/** Convenience for starter items with a fixed rarity (no RNG-dependent rarity roll). */
export function makeItem(rng: Rng, baseId: string, rarity: Rarity, ilvl: number): ItemInstance {
  return generateItem(rng, ilvl, { baseId, rarity });
}

// ---------------------------------------------------------------------------
// Stats, prices and salvage
// ---------------------------------------------------------------------------

export type StatTotals = Record<ItemStat, number>;

export function emptyStatTotals(): StatTotals {
  const out = {} as StatTotals;
  for (const stat of ITEM_STATS) out[stat] = 0;
  return out;
}

export interface ItemStatLine {
  stat: ItemStat;
  value: number;
  source: 'implicit' | 'fixed' | 'upgrade' | 'affix';
  affixId?: string;
  tier?: number;
}

const REFINE_DAMAGE_STATS: readonly ItemStat[] = ['damagePct', 'basicDamagePct', 'skillDamagePct', 'burnDamagePct'];

/**
 * Orrin's refine bonus per upgrade level: weapons / sceptres gain +1.5 points on every
 * damage% implicit they already have; everything else gains +2 flat armor per level.
 */
export function upgradeBonusLines(item: ItemInstance): ItemStatLine[] {
  const lv = item.upgradeLevel;
  if (lv <= 0) return [];
  const base = requireBase(item.baseId);
  const damageStats = REFINE_DAMAGE_STATS.filter((stat) => typeof base.implicit[stat] === 'number');
  if (damageStats.length > 0) {
    return damageStats.map((stat) => ({ stat, value: REFINE_DAMAGE_PER_LEVEL * lv, source: 'upgrade' as const }));
  }
  return [{ stat: 'armor', value: REFINE_ARMOR_PER_LEVEL * lv, source: 'upgrade' as const }];
}

/** Every stat line an item contributes (base implicit, refine bonus, legendary fixed stats, rolled affixes). */
export function itemStatLines(item: ItemInstance): ItemStatLine[] {
  const base = requireBase(item.baseId);
  const lines: ItemStatLine[] = [];
  for (const [stat, value] of Object.entries(base.implicit)) {
    if (typeof value === 'number') lines.push({ stat: stat as ItemStat, value, source: 'implicit' });
  }
  lines.push(...upgradeBonusLines(item));
  if (item.legendaryId) {
    const legendary = legendaryById(item.legendaryId);
    if (legendary) {
      for (const [stat, value] of Object.entries(legendary.fixedStats)) {
        if (typeof value === 'number') lines.push({ stat: stat as ItemStat, value, source: 'fixed' });
      }
    }
  }
  for (const roll of item.affixes) {
    const affix = affixById(roll.affixId);
    if (!affix) continue;
    lines.push({ stat: affix.stat, value: roll.value, source: 'affix', affixId: roll.affixId, tier: roll.tier });
  }
  return lines;
}

export function legendaryPowerId(item: ItemInstance): string | null {
  if (!item.legendaryId) return null;
  return legendaryById(item.legendaryId)?.powerId ?? null;
}

function emptyEquipmentRecord(): Record<EquipSlot, ItemInstance | null> {
  const out = {} as Record<EquipSlot, ItemInstance | null>;
  for (const slot of EQUIP_SLOTS) out[slot] = null;
  return out;
}

export { emptyEquipmentRecord };

/** D-23: equipped piece counts per set (only sets with at least one piece equipped). */
export function equippedSetCounts(
  equipment: Record<EquipSlot, ItemInstance | null>,
): { setId: string; pieces: number }[] {
  const counts = new Map<string, number>();
  for (const slot of EQUIP_SLOTS) {
    const item = equipment[slot];
    if (!item?.setId) continue;
    counts.set(item.setId, (counts.get(item.setId) ?? 0) + 1);
  }
  return [...counts.entries()].map(([setId, pieces]) => ({ setId, pieces }));
}

export function statTotalsFromEquipment(equipment: Record<EquipSlot, ItemInstance | null>): {
  stats: StatTotals;
  powers: string[];
} {
  const stats = emptyStatTotals();
  const powers: string[] = [];
  for (const slot of EQUIP_SLOTS) {
    const item = equipment[slot];
    if (!item) continue;
    for (const line of itemStatLines(item)) stats[line.stat] += line.value;
    const power = legendaryPowerId(item);
    if (power && !powers.includes(power)) powers.push(power);
  }
  // D-23: 2-piece / 4-piece set bonuses are folded into the same stat totals and exposed as powers.
  for (const { setId, pieces } of equippedSetCounts(equipment)) {
    const set = setById(setId);
    if (!set) continue;
    if (pieces >= 2) {
      for (const [stat, value] of Object.entries(set.bonus.two)) {
        if (typeof value === 'number') stats[stat as ItemStat] += value;
      }
      const key = `set:${setId}:2`;
      if (!powers.includes(key)) powers.push(key);
    }
    if (pieces >= 4) {
      for (const [stat, value] of Object.entries(set.bonus.four)) {
        if (typeof value === 'number') stats[stat as ItemStat] += value;
      }
      const key = `set:${setId}:4`;
      if (!powers.includes(key)) powers.push(key);
    }
  }
  return { stats, powers };
}

export function gearStatsFromTotals(stats: StatTotals, powers: string[]): GearStats {
  const pct = (stat: ItemStat): number => stats[stat] / 100;
  return {
    maxHp: Math.round(stats.maxHp),
    armor: Math.round(stats.armor),
    damagePct: pct('damagePct'),
    basicDamagePct: pct('basicDamagePct'),
    skillDamagePct: pct('skillDamagePct'),
    burnDamagePct: pct('burnDamagePct'),
    critChance: pct('critChance'),
    critDamagePct: pct('critDamagePct'),
    cooldownRatePct: pct('cooldownRatePct'),
    oathMax: Math.round(stats.oathMax),
    oathGainPct: pct('oathGainPct'),
    moveSpeedPct: pct('moveSpeedPct'),
    potionHealPct: pct('potionHealPct'),
    damageReductionPct: pct('damageReductionPct'),
    thornsDamage: Math.round(stats.thornsDamage),
    powers: [...powers],
  };
}

export function equipmentToGear(equipment: Record<EquipSlot, ItemInstance | null>): GearStats {
  const { stats, powers } = statTotalsFromEquipment(equipment);
  return gearStatsFromTotals(stats, powers);
}

export function sellPrice(item: ItemInstance): number {
  const base = requireBase(item.baseId);
  const value = base.price * RARITY_PRICE_MULT[item.rarity] * (1 + 0.03 * (item.ilvl - 1));
  return Math.max(1, Math.round(value));
}

export function buyPrice(item: ItemInstance): number {
  return sellPrice(item) * 3;
}

/** Materials returned when salvaging an item at the forge. */
export function salvageYield(item: ItemInstance): Partial<Record<MaterialId, number>> {
  const ilvl = item.ilvl;
  switch (item.rarity) {
    case 'common':
      return { emberDust: 2 + Math.floor(ilvl / 8) };
    case 'magic':
      return { emberDust: 4 + Math.floor(ilvl / 6), shard: 1 };
    case 'rare':
      return { emberDust: 5 + Math.floor(ilvl / 5), shard: 2 + Math.floor(ilvl / 10) };
    case 'legendary':
      return { legendaryEssence: 1, shard: 4, emberDust: 6 };
    case 'set':
      return { legendaryEssence: 1, gloamResidue: 2, shard: 4 };
  }
}

export const ALL_RARITIES = RARITIES;
export const ALL_STATS = ITEM_STATS;
