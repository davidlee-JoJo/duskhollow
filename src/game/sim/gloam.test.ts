import { describe, expect, it } from 'vitest';
import {
  GLOAM_EXCHANGES,
  GLOAM_LOCK_GOLD_MULT,
  GLOAM_LOCK_MAX,
  GLOAM_LOCK_RESIDUE_BONUS,
  GLOAM_REROLL_GOLD_BASE,
  GLOAM_REROLL_GOLD_PER_ILVL,
  GLOAM_REROLL_RESIDUE,
  GLOAM_TARGET_GOLD_MULT,
  GLOAM_TARGET_RESIDUE_BONUS,
  REFINE_MAX_LEVEL,
} from '../../content/hub';
import { affixById } from '../../content/affixes';
import { RARITY_AFFIX_COUNT, legendaryById, type MaterialId } from '../../content/items';
import { makeSaveData, migrateSave, parseImport, serializeSave } from '../save/saveStore';
import {
  createDefaultHubState,
  gloamAscendAffix,
  gloamAscendCost,
  gloamExchange,
  gloamExchangeById,
  gloamRerollCost,
  gloamRerollItem,
  gloamRerollSingleItem,
  gloamTargetRerollCost,
  isGloamAscendable,
  isGloamLockable,
  isGloamRerollable,
  isGloamTargetRerollable,
  normalizeHubState,
  rerollItemAffixes,
  rerollSingleAffix,
  type HubState,
} from './hub';
import { addItemAuto, createEmptyProfile, emptyInventory, type ProfileState } from './inventory';
import { resetUidCounter, type ItemInstance } from './items';
import { Rng } from './math';

function item(baseId: string, overrides: Partial<ItemInstance> = {}): ItemInstance {
  return {
    uid: `test_${baseId}`,
    baseId,
    rarity: 'rare',
    ilvl: 25,
    affixes: [{ affixId: 'savage', tier: 2, value: 10.5 }],
    upgradeLevel: 0,
    ...overrides,
  };
}

function profileWith(
  items: ItemInstance[],
  gold = 0,
  materials: Partial<Record<MaterialId, number>> = {},
): ProfileState {
  let inventory = emptyInventory();
  for (const it of items) {
    const next = addItemAuto(inventory, it);
    if (!next) throw new Error('test bag overflow');
    inventory = next;
  }
  const base = createEmptyProfile();
  return {
    ...base,
    gold,
    materials: { ...base.materials, ...materials },
    inventory,
  };
}

function hubWith(overrides: Partial<HubState> = {}): HubState {
  return { ...createDefaultHubState(), ...overrides };
}

describe('D-11 — Orrin: Gloam Forge reroll costs & affix rerolling', () => {
  it('allows only rare / legendary gear and prices rerolls by rarity and item level', () => {
    expect(isGloamRerollable(item('ironSword', { rarity: 'rare' }))).toBe(true);
    expect(isGloamRerollable(item('ironSword', { rarity: 'legendary', legendaryId: 'oathkeepersBand' }))).toBe(true);
    expect(isGloamRerollable(item('ironSword', { rarity: 'common' }))).toBe(false);
    expect(isGloamRerollable(item('ironSword', { rarity: 'magic' }))).toBe(false);
    expect(isGloamRerollable(item('ironSword', { rarity: 'set' }))).toBe(false);

    const rare = item('hideBelt', { rarity: 'rare', ilvl: 24 });
    expect(gloamRerollCost(rare)).toEqual({
      gold: GLOAM_REROLL_GOLD_BASE.rare + GLOAM_REROLL_GOLD_PER_ILVL.rare * 24,
      gloamResidue: GLOAM_REROLL_RESIDUE.rare,
    });
    expect(gloamRerollCost(rare)).toEqual({ gold: 272, gloamResidue: 4 });

    const legendary = item('oathkeepersBand', { rarity: 'legendary', legendaryId: 'oathkeepersBand', ilvl: 30 });
    expect(gloamRerollCost(legendary)).toEqual({ gold: 420, gloamResidue: 7 });

    expect(gloamRerollCost(item('hideBelt', { rarity: 'magic' }))).toBeNull();
    expect(gloamRerollCost(item('hideBelt', { rarity: 'common' }))).toBeNull();
  });

  it('rerollItemAffixes keeps identity fields and rolls a legal affix count', () => {
    const rare = item('hideBelt', { uid: 'rare_1', rarity: 'rare', ilvl: 26, upgradeLevel: 3, rareTitleId: 'frost' });
    const rolled = rerollItemAffixes(rare, new Rng(1234));
    expect(rolled.uid).toBe('rare_1');
    expect(rolled.baseId).toBe('hideBelt');
    expect(rolled.rarity).toBe('rare');
    expect(rolled.ilvl).toBe(26);
    expect(rolled.upgradeLevel).toBe(3);
    expect(rolled.rareTitleId).toBe('frost');
    expect(rolled.legendaryId).toBeUndefined();
    const counts = RARITY_AFFIX_COUNT.rare;
    expect(rolled.affixes.length).toBeGreaterThanOrEqual(counts.min);
    expect(rolled.affixes.length).toBeLessThanOrEqual(counts.max);
    for (const roll of rolled.affixes) {
      const def = affixById(roll.affixId);
      expect(def).toBeDefined();
      expect(roll.tier).toBeGreaterThanOrEqual(0);
      expect(roll.tier).toBeLessThanOrEqual(2);
    }

    const legendary = item('oathkeepersBand', {
      uid: 'leg_1',
      rarity: 'legendary',
      legendaryId: 'oathkeepersBand',
      ilvl: 19,
      upgradeLevel: 5,
    });
    const legendaryRolled = rerollItemAffixes(legendary, new Rng(4321));
    expect(legendaryRolled.uid).toBe('leg_1');
    expect(legendaryRolled.rarity).toBe('legendary');
    expect(legendaryRolled.legendaryId).toBe('oathkeepersBand');
    expect(legendaryRolled.baseId).toBe('oathkeepersBand');
    expect(legendaryRolled.ilvl).toBe(19);
    expect(legendaryRolled.upgradeLevel).toBe(5);
    expect(legendaryRolled.affixes).toHaveLength(legendaryById('oathkeepersBand')!.affixCount);
    expect(legendaryRolled.affixes).not.toEqual(legendary.affixes);

    // Unsupported rarities are returned untouched.
    const magic = item('hideBelt', { rarity: 'magic', affixes: [{ affixId: 'savage', tier: 1, value: 5 }] });
    expect(rerollItemAffixes(magic, new Rng(1))).toBe(magic);
  });

  it('gloamRerollItem charges gold + residue, rerolls bag and equipped items deterministically and increments the forge counter', () => {
    const bagRare = item('hideBelt', { uid: 'bag_rare', rarity: 'rare', ilvl: 24, upgradeLevel: 2 });
    const eqLegendary = item('oathkeepersBand', {
      uid: 'eq_legendary',
      rarity: 'legendary',
      legendaryId: 'oathkeepersBand',
      ilvl: 20,
      upgradeLevel: 4,
    });
    let profile = profileWith([bagRare], 1000, { gloamResidue: 20 });
    profile = { ...profile, equipment: { ...profile.equipment, ring1: eqLegendary } };
    const hub = hubWith({ gloamForgeCount: 2 });

    const res = gloamRerollItem(profile, hub, 'bag_rare', 777);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost).toEqual({ gold: 272, gloamResidue: 4 });
    expect(res.profile.gold).toBe(728);
    expect(res.profile.materials.gloamResidue).toBe(16);
    expect(res.hub.gloamForgeCount).toBe(3);
    expect(res.item.uid).toBe('bag_rare');
    expect(res.item.upgradeLevel).toBe(2);
    expect(res.item.ilvl).toBe(24);
    expect(res.item.affixes).not.toEqual(bagRare.affixes);
    // Placed item keeps its grid coordinates and swaps only the item payload.
    const placed = res.profile.inventory.items.find((p) => p.item.uid === 'bag_rare');
    expect(placed?.item).toEqual(res.item);
    expect(placed?.x).toBe(0);

    // Deterministic for the same inputs.
    const again = gloamRerollItem(profile, hub, 'bag_rare', 777);
    expect(again).toEqual(res);

    // A different forge counter yields a different roll.
    const next = gloamRerollItem(res.profile, res.hub, 'bag_rare', 777);
    expect(next.ok).toBe(true);
    if (next.ok) {
      expect(next.hub.gloamForgeCount).toBe(4);
      expect(next.item.affixes).not.toEqual(res.item.affixes);
    }

    // Equipped legendary: cost 120 + 10×20 = 320 gold, 7 residue; keeps legendary identity.
    const eqRes = gloamRerollItem(profile, hub, 'eq_legendary', 777);
    expect(eqRes.ok).toBe(true);
    if (eqRes.ok) {
      expect(eqRes.cost).toEqual({ gold: 320, gloamResidue: 7 });
      expect(eqRes.profile.gold).toBe(680);
      expect(eqRes.profile.materials.gloamResidue).toBe(13);
      const slot = eqRes.profile.equipment.ring1;
      expect(slot?.uid).toBe('eq_legendary');
      expect(slot?.legendaryId).toBe('oathkeepersBand');
      expect(slot?.upgradeLevel).toBe(4);
      expect(slot?.affixes).toHaveLength(legendaryById('oathkeepersBand')!.affixCount);
      expect(eqRes.profile.inventory.items.find((p) => p.item.uid === 'bag_rare')?.item).toEqual(bagRare);
    }
  });

  it('gloamRerollItem rejects missing, unsupported, poor or residue-starved rerolls without side effects', () => {
    const rare = item('hideBelt', { uid: 'rare_1', rarity: 'rare', ilvl: 24 });
    const magic = item('hideBelt', { uid: 'magic_1', rarity: 'magic', ilvl: 24 });
    const profile = profileWith([rare, magic], 272, { gloamResidue: 4 });
    const hub = createDefaultHubState();

    expect(gloamRerollItem(profile, hub, 'ghost', 1)).toEqual({ ok: false, reason: 'notFound' });
    expect(gloamRerollItem(profile, hub, 'magic_1', 1)).toEqual({ ok: false, reason: 'rarity' });

    const poor = profileWith([rare], 271, { gloamResidue: 4 });
    expect(gloamRerollItem(poor, hub, 'rare_1', 1)).toEqual({ ok: false, reason: 'gold' });
    const dry = profileWith([rare], 272, { gloamResidue: 3 });
    expect(gloamRerollItem(dry, hub, 'rare_1', 1)).toEqual({ ok: false, reason: 'material' });
  });
});

describe('D-12 — Orrin: Gloam Ascension (affix tier up)', () => {
  it('detects ascendable items and prices ascension by rarity and item level (legendary needs essence)', () => {
    const rareAscendable = item('hideBelt', {
      rarity: 'rare',
      affixes: [
        { affixId: 'savage', tier: 0, value: 4.2 },
        { affixId: 'sturdy', tier: 2, value: 40 },
      ],
    });
    const rareMaxed = item('hideBelt', {
      rarity: 'rare',
      affixes: [{ affixId: 'sturdy', tier: 2, value: 40 }],
    });
    const legendaryAscendable = item('oathkeepersBand', {
      rarity: 'legendary',
      legendaryId: 'oathkeepersBand',
      affixes: [{ affixId: 'savage', tier: 1, value: 7 }],
    });
    expect(isGloamAscendable(rareAscendable)).toBe(true);
    expect(isGloamAscendable(rareMaxed)).toBe(false);
    expect(isGloamAscendable(legendaryAscendable)).toBe(true);
    expect(isGloamAscendable(item('hideBelt', { rarity: 'magic', affixes: [{ affixId: 'savage', tier: 0, value: 4 }] }))).toBe(false);
    expect(isGloamAscendable(item('hideBelt', { rarity: 'common', affixes: [] }))).toBe(false);

    // Both fixtures default to item level 25 (helper default): rare 100 + 10×25, legendary 150 + 12×25.
    expect(gloamAscendCost(rareAscendable, 0)).toEqual({ gold: 350, gloamResidue: 6, legendaryEssence: 0 });
    expect(gloamAscendCost(legendaryAscendable, 0)).toEqual({ gold: 450, gloamResidue: 9, legendaryEssence: 1 });
    expect(gloamAscendCost(rareAscendable, 1)).toBeNull(); // already top tier
    expect(gloamAscendCost(rareAscendable, 2)).toBeNull();
    expect(gloamAscendCost(rareAscendable, -1)).toBeNull();
    expect(gloamAscendCost(item('hideBelt', { rarity: 'magic', affixes: [{ affixId: 'savage', tier: 0, value: 4 }] }), 0)).toBeNull();
  });

  it('ascends a bag rare affix 0 → 1 → 2 deterministically, charges gold + residue and preserves identity fields', () => {
    const rare = item('hideBelt', {
      uid: 'rare_asc',
      rarity: 'rare',
      ilvl: 24,
      upgradeLevel: 2,
      rareTitleId: 'frost',
      affixes: [
        { affixId: 'savage', tier: 0, value: 4.2 },
        { affixId: 'sturdy', tier: 2, value: 40 },
      ],
    });
    const profile = profileWith([rare], 2000, { gloamResidue: 20, legendaryEssence: 2 });
    const hub = hubWith({ gloamForgeCount: 5 });

    const first = gloamAscendAffix(profile, hub, 'rare_asc', 0, 777);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.cost).toEqual({ gold: 340, gloamResidue: 6, legendaryEssence: 0 });
    expect(first.affixId).toBe('savage');
    expect(first.tier).toBe(1);
    expect(first.value).toBeGreaterThanOrEqual(4.2);
    expect(first.value).toBeGreaterThanOrEqual(affixById('savage')!.tiers[1]!.min);
    expect(first.value).toBeLessThanOrEqual(affixById('savage')!.tiers[1]!.max);
    expect(first.profile.gold).toBe(1660);
    expect(first.profile.materials.gloamResidue).toBe(14);
    expect(first.profile.materials.legendaryEssence).toBe(2);
    expect(first.hub.gloamForgeCount).toBe(6);
    const firstItem = first.item;
    expect(firstItem.uid).toBe('rare_asc');
    expect(firstItem.baseId).toBe('hideBelt');
    expect(firstItem.rarity).toBe('rare');
    expect(firstItem.ilvl).toBe(24);
    expect(firstItem.upgradeLevel).toBe(2);
    expect(firstItem.rareTitleId).toBe('frost');
    expect(firstItem.affixes[0]).toEqual({ affixId: 'savage', tier: 1, value: first.value });
    expect(firstItem.affixes[1]).toEqual({ affixId: 'sturdy', tier: 2, value: 40 });
    expect(first.profile.inventory.items[0]!.item).toEqual(firstItem);
    expect(first.profile.inventory.items[0]!.x).toBe(0);

    // Deterministic for identical inputs.
    expect(gloamAscendAffix(profile, hub, 'rare_asc', 0, 777)).toEqual(first);

    // Second ascension: tier 1 → 2 (value in the top tier range, never below the tier-1 value).
    const second = gloamAscendAffix(first.profile, first.hub, 'rare_asc', 0, 777);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.tier).toBe(2);
    expect(second.value).toBeGreaterThanOrEqual(first.value);
    expect(second.value).toBeGreaterThanOrEqual(affixById('savage')!.tiers[2]!.min);
    expect(second.value).toBeLessThanOrEqual(affixById('savage')!.tiers[2]!.max);
    expect(second.profile.gold).toBe(1320);
    expect(second.profile.materials.gloamResidue).toBe(8);
    expect(second.hub.gloamForgeCount).toBe(7);
    expect(second.item.affixes[0]!.tier).toBe(2);

    // Top tier: no further ascension, and the item is no longer listed as ascendable.
    expect(gloamAscendAffix(second.profile, second.hub, 'rare_asc', 0, 777)).toEqual({ ok: false, reason: 'maxTier' });
    expect(gloamAscendAffix(second.profile, second.hub, 'rare_asc', 1, 777)).toEqual({ ok: false, reason: 'maxTier' });
    expect(isGloamAscendable(second.item)).toBe(false);
  });

  it('ascends equipped legendary affixes only with Legendary Essence and keeps the legendary identity', () => {
    const legendary = item('oathkeepersBand', {
      uid: 'eq_leg',
      rarity: 'legendary',
      legendaryId: 'oathkeepersBand',
      ilvl: 20,
      upgradeLevel: 4,
      affixes: [
        { affixId: 'savage', tier: 1, value: 7.1 },
        { affixId: 'sturdy', tier: 0, value: 15 },
      ],
    });
    let profile = profileWith([], 1000, { gloamResidue: 10, legendaryEssence: 1 });
    profile = { ...profile, equipment: { ...profile.equipment, ring1: legendary } };
    const hub = hubWith({ gloamForgeCount: 1 });

    const noEssence = { ...profile, materials: { ...profile.materials, legendaryEssence: 0 } };
    expect(gloamAscendAffix(noEssence, hub, 'eq_leg', 0, 42)).toEqual({ ok: false, reason: 'essence' });

    const res = gloamAscendAffix(profile, hub, 'eq_leg', 0, 42);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost).toEqual({ gold: 390, gloamResidue: 9, legendaryEssence: 1 });
    expect(res.profile.gold).toBe(610);
    expect(res.profile.materials.gloamResidue).toBe(1);
    expect(res.profile.materials.legendaryEssence).toBe(0);
    expect(res.hub.gloamForgeCount).toBe(2);
    const slot = res.profile.equipment.ring1;
    expect(slot?.uid).toBe('eq_leg');
    expect(slot?.baseId).toBe('oathkeepersBand');
    expect(slot?.rarity).toBe('legendary');
    expect(slot?.legendaryId).toBe('oathkeepersBand');
    expect(slot?.ilvl).toBe(20);
    expect(slot?.upgradeLevel).toBe(4);
    expect(slot?.affixes[0]!.tier).toBe(2);
    expect(slot?.affixes[0]!.value).toBeGreaterThanOrEqual(7.1);
    expect(slot?.affixes[0]!.value).toBeGreaterThanOrEqual(affixById('savage')!.tiers[2]!.min);
    expect(slot?.affixes[0]!.value).toBeLessThanOrEqual(affixById('savage')!.tiers[2]!.max);
    expect(slot?.affixes[1]).toEqual({ affixId: 'sturdy', tier: 0, value: 15 });
  });

  it('gloamAscendAffix rejects missing, unsupported, out-of-range and unaffordable ascensions without side effects', () => {
    const rare = item('hideBelt', {
      uid: 'rare_1',
      rarity: 'rare',
      ilvl: 24,
      affixes: [
        { affixId: 'savage', tier: 0, value: 4 },
        { affixId: 'sturdy', tier: 2, value: 40 },
      ],
    });
    const magic = item('hideBelt', {
      uid: 'magic_1',
      rarity: 'magic',
      ilvl: 24,
      affixes: [{ affixId: 'savage', tier: 0, value: 4 }],
    });
    const profile = profileWith([rare, magic], 340, { gloamResidue: 6, legendaryEssence: 0 });
    const hub = createDefaultHubState();

    expect(gloamAscendAffix(profile, hub, 'ghost', 0, 1)).toEqual({ ok: false, reason: 'notFound' });
    expect(gloamAscendAffix(profile, hub, 'magic_1', 0, 1)).toEqual({ ok: false, reason: 'rarity' });
    expect(gloamAscendAffix(profile, hub, 'rare_1', 1, 1)).toEqual({ ok: false, reason: 'maxTier' });
    expect(gloamAscendAffix(profile, hub, 'rare_1', -1, 1)).toEqual({ ok: false, reason: 'maxTier' });
    expect(gloamAscendAffix(profile, hub, 'rare_1', 2, 1)).toEqual({ ok: false, reason: 'maxTier' });
    expect(gloamAscendAffix(profile, hub, 'rare_1', 0.5, 1)).toEqual({ ok: false, reason: 'maxTier' });
    expect(gloamAscendAffix(profile, hub, 'rare_1', 0, 1).ok).toBe(true);

    expect(gloamAscendAffix(profileWith([rare], 339, { gloamResidue: 6 }), hub, 'rare_1', 0, 1)).toEqual({
      ok: false,
      reason: 'gold',
    });
    expect(gloamAscendAffix(profileWith([rare], 340, { gloamResidue: 5 }), hub, 'rare_1', 0, 1)).toEqual({
      ok: false,
      reason: 'material',
    });
  });
});

describe('D-11 — Orrin: Gloam Residue exchanges', () => {
  it('defines three validated exchanges with unique ids', () => {
    expect(GLOAM_EXCHANGES.map((p) => p.id)).toEqual(['riftCache', 'legendaryEssence', 'emberDust']);
    expect(new Set(GLOAM_EXCHANGES.map((p) => p.id)).size).toBe(GLOAM_EXCHANGES.length);
    expect(gloamExchangeById('riftCache')?.item).toEqual({ ilvl: 28, legendaryChance: 0.18 });
    expect(gloamExchangeById('nope')).toBeUndefined();
  });

  it('exchanges residue for materials and increments the forge counter', () => {
    const profile = profileWith([], 500, { gloamResidue: 30, emberDust: 1, legendaryEssence: 0 });
    const hub = createDefaultHubState();

    const dust = gloamExchange(profile, hub, 'emberDust', 55);
    expect(dust.ok).toBe(true);
    if (!dust.ok) return;
    expect(dust.pack.id).toBe('emberDust');
    expect(dust.item).toBeUndefined();
    expect(dust.profile.gold).toBe(500);
    expect(dust.profile.materials.gloamResidue).toBe(26);
    expect(dust.profile.materials.emberDust).toBe(13);
    expect(dust.hub.gloamForgeCount).toBe(1);

    const essence = gloamExchange(dust.profile, dust.hub, 'legendaryEssence', 55);
    expect(essence.ok).toBe(true);
    if (!essence.ok) return;
    expect(essence.profile.gold).toBe(350);
    expect(essence.profile.materials.gloamResidue).toBe(16);
    expect(essence.profile.materials.legendaryEssence).toBe(1);
    expect(essence.hub.gloamForgeCount).toBe(2);
  });

  it('rolls the rift cache deterministically (ilvl 28 rare/legendary), respects bag space and failure reasons', () => {
    resetUidCounter();
    const profile = profileWith([], 10000, { gloamResidue: 12 });
    const hub = createDefaultHubState();

    const first = gloamExchange(profile, hub, 'riftCache', 2024);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.item).toBeDefined();
    const rolled = first.item!;
    expect(rolled.ilvl).toBe(28);
    expect(['rare', 'legendary']).toContain(rolled.rarity);
    expect(first.profile.gold).toBe(9700);
    expect(first.profile.materials.gloamResidue).toBe(0);
    expect(first.profile.inventory.items.map((p) => p.item.uid)).toContain(rolled.uid);
    expect(first.hub.gloamForgeCount).toBe(1);

    // Same inputs → identical roll apart from the global uid counter.
    const same = gloamExchange(profile, hub, 'riftCache', 2024);
    expect(same.ok).toBe(true);
    if (same.ok) {
      expect(same.item?.baseId).toBe(rolled.baseId);
      expect(same.item?.rarity).toBe(rolled.rarity);
      expect(same.item?.affixes).toEqual(rolled.affixes);
      expect(same.item?.legendaryId).toBe(rolled.legendaryId);
      expect(same.item?.rareTitleId).toBe(rolled.rareTitleId);
      expect(same.profile.gold).toBe(first.profile.gold);
      expect(same.profile.materials.gloamResidue).toBe(first.profile.materials.gloamResidue);
    }

    // Across forge counters both outcomes appear (deterministic given the fixed seed).
    const rarities = new Set<string>();
    for (let count = 0; count < 40; count += 1) {
      const res = gloamExchange(profile, hubWith({ gloamForgeCount: count }), 'riftCache', 2024);
      expect(res.ok).toBe(true);
      if (res.ok) rarities.add(res.item!.rarity);
    }
    expect(rarities.has('rare')).toBe(true);
    expect(rarities.has('legendary')).toBe(true);

    // Full bag: space failure, nothing charged and the counter does not advance.
    const blockers = Array.from({ length: 15 }, (_, i) => item('paddedHauberk', { uid: `blocker_${i}`, rarity: 'common' }));
    const full = profileWith(blockers, 10000, { gloamResidue: 12 });
    expect(gloamExchange(full, hub, 'riftCache', 2024)).toEqual({ ok: false, reason: 'space' });

    expect(gloamExchange(profile, hub, 'nope', 1)).toEqual({ ok: false, reason: 'notFound' });
    expect(gloamExchange(profileWith([], 299, { gloamResidue: 12 }), hub, 'riftCache', 1)).toEqual({
      ok: false,
      reason: 'gold',
    });
    expect(gloamExchange(profileWith([], 10000, { gloamResidue: 11 }), hub, 'riftCache', 1)).toEqual({
      ok: false,
      reason: 'material',
    });
  });

  it('normalizes, persists and migrates the gloamForgeCount hub field inside v4 saves', () => {
    expect(createDefaultHubState().gloamForgeCount).toBe(0);
    expect(normalizeHubState({ gloamForgeCount: 4.9 }).gloamForgeCount).toBe(4);
    expect(normalizeHubState({ gloamForgeCount: -3 }).gloamForgeCount).toBe(0);
    expect(normalizeHubState({ gloamForgeCount: 'x' }).gloamForgeCount).toBe(0);
    expect(normalizeHubState({}).gloamForgeCount).toBe(0);

    const hub = hubWith({ gloamForgeCount: 7 });
    const save = makeSaveData({ hub }, 1_900_000_000_000);
    expect(save.version).toBe(4);
    expect(save.hub.gloamForgeCount).toBe(7);
    const parsed = parseImport(serializeSave(save));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.save.hub.gloamForgeCount).toBe(7);

    // Older v4 saves without the D-11 field fill in 0.
    const legacy = migrateSave({
      version: 4,
      build: {},
      hub: { shopRestock: 2, shopPurchased: ['2-0'], bounty: { activeId: null, progress: 0, completed: false, claimedCount: 0 } },
    });
    expect(legacy?.version).toBe(4);
    expect(legacy?.hub.gloamForgeCount).toBe(0);
    expect(legacy?.hub.shopRestock).toBe(2);
  });
});

describe('D-14 — Orrin: Gloam locked reroll (keep one affix)', () => {
  it('prices locked rerolls with the gold multiplier and residue surcharge', () => {
    const rare = item('hideBelt', { rarity: 'rare', ilvl: 24 });
    expect(gloamRerollCost(rare, 0)).toEqual({ gold: 272, gloamResidue: 4 });
    expect(gloamRerollCost(rare, 1)).toEqual({
      gold: Math.round(272 * GLOAM_LOCK_GOLD_MULT),
      gloamResidue: 4 + GLOAM_LOCK_RESIDUE_BONUS,
    });
    expect(gloamRerollCost(rare, 1)).toEqual({ gold: 408, gloamResidue: 7 });
    // More than the allowed lock count clamps to GLOAM_LOCK_MAX; negatives behave as no lock.
    expect(gloamRerollCost(rare, 2)).toEqual(gloamRerollCost(rare, GLOAM_LOCK_MAX));
    expect(gloamRerollCost(rare, -3)).toEqual(gloamRerollCost(rare, 0));

    const legendary = item('oathkeepersBand', { rarity: 'legendary', legendaryId: 'oathkeepersBand', ilvl: 30 });
    expect(gloamRerollCost(legendary, 1)).toEqual({ gold: 630, gloamResidue: 10 });
    expect(gloamRerollCost(item('hideBelt', { rarity: 'magic' }), 1)).toBeNull();
  });

  it('rerollItemAffixes keeps the locked affix intact and rerolls only the others', () => {
    const rare = item('hideBelt', {
      uid: 'rare_lock',
      rarity: 'rare',
      ilvl: 26,
      upgradeLevel: 3,
      rareTitleId: 'frost',
      affixes: [
        { affixId: 'savage', tier: 2, value: 11.4 },
        { affixId: 'sturdy', tier: 1, value: 30 },
        { affixId: 'keen', tier: 0, value: 2 },
      ],
    });
    expect(isGloamLockable(rare, 0)).toBe(true);
    expect(isGloamLockable(rare, 2)).toBe(true);
    expect(isGloamLockable(rare, 3)).toBe(false);
    expect(isGloamLockable(rare, -1)).toBe(false);
    expect(isGloamLockable(rare, 0.5)).toBe(false);
    expect(isGloamLockable(item('hideBelt', { rarity: 'magic' }), 0)).toBe(false);

    const rolled = rerollItemAffixes(rare, new Rng(2024), 0);
    expect(rolled).not.toBe(rare);
    expect(rolled.uid).toBe('rare_lock');
    expect(rolled.baseId).toBe('hideBelt');
    expect(rolled.rarity).toBe('rare');
    expect(rolled.ilvl).toBe(26);
    expect(rolled.upgradeLevel).toBe(3);
    expect(rolled.rareTitleId).toBe('frost');
    const counts = RARITY_AFFIX_COUNT.rare;
    expect(rolled.affixes.length).toBeGreaterThanOrEqual(counts.min);
    expect(rolled.affixes.length).toBeLessThanOrEqual(counts.max);
    // Locked affix is identical and stays at index 0.
    expect(rolled.affixes[0]).toEqual({ affixId: 'savage', tier: 2, value: 11.4 });
    // Freshly rolled affixes never duplicate the locked group (damagePct) or each other.
    const groups = rolled.affixes.map((roll) => affixById(roll.affixId)!.group);
    expect(new Set(groups).size).toBe(groups.length);
    expect(groups.slice(1)).not.toContain('damagePct');
    for (const roll of rolled.affixes.slice(1)) {
      const def = affixById(roll.affixId)!;
      expect(def).toBeDefined();
      expect(roll.tier).toBeGreaterThanOrEqual(0);
      expect(roll.tier).toBeLessThanOrEqual(2);
    }
    // Deterministic for identical inputs.
    expect(rerollItemAffixes(rare, new Rng(2024), 0)).toEqual(rolled);

    // Legendary: fixed affix count, locked middle affix preserved at its index.
    const legendary = item('oathkeepersBand', {
      uid: 'leg_lock',
      rarity: 'legendary',
      legendaryId: 'oathkeepersBand',
      ilvl: 22,
      affixes: [
        { affixId: 'savage', tier: 1, value: 7.2 },
        { affixId: 'vital', tier: 2, value: 52 },
        { affixId: 'warded', tier: 0, value: 6 },
      ],
    });
    const legRolled = rerollItemAffixes(legendary, new Rng(99), 1);
    expect(legRolled.legendaryId).toBe('oathkeepersBand');
    expect(legRolled.affixes).toHaveLength(legendaryById('oathkeepersBand')!.affixCount);
    expect(legRolled.affixes[1]).toEqual({ affixId: 'vital', tier: 2, value: 52 });
    expect(affixById(legRolled.affixes[0]!.affixId)!.group).not.toBe('maxHp');
    expect(affixById(legRolled.affixes[2]!.affixId)!.group).not.toBe('maxHp');
  });

  it('gloamRerollItem with a locked affix charges the locked price, preserves the affix and stays deterministic', () => {
    const rareAffixes = [
      { affixId: 'deadly', tier: 2, value: 29.8 },
      { affixId: 'burning', tier: 1, value: 10.6 },
      { affixId: 'oathbound', tier: 1, value: 22.5 },
      { affixId: 'warded', tier: 1, value: 9.3 },
    ];
    const rare = item('ironGrips', {
      uid: 'bag_lock',
      rarity: 'rare',
      ilvl: 10,
      upgradeLevel: 2,
      rareTitleId: 'iron',
      affixes: rareAffixes,
    });
    const profile = profileWith([rare], 1000, { gloamResidue: 20 });
    const hub = hubWith({ gloamForgeCount: 4 });
    const res = gloamRerollItem(profile, hub, 'bag_lock', 777, 0);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost).toEqual({ gold: 240, gloamResidue: 7 });
    expect(res.profile.gold).toBe(760);
    expect(res.profile.materials.gloamResidue).toBe(13);
    expect(res.hub.gloamForgeCount).toBe(5);
    const next = res.item;
    expect(next.uid).toBe('bag_lock');
    expect(next.baseId).toBe('ironGrips');
    expect(next.rarity).toBe('rare');
    expect(next.ilvl).toBe(10);
    expect(next.upgradeLevel).toBe(2);
    expect(next.rareTitleId).toBe('iron');
    expect(next.affixes[0]).toEqual({ affixId: 'deadly', tier: 2, value: 29.8 });
    const counts = RARITY_AFFIX_COUNT.rare;
    expect(next.affixes.length).toBeGreaterThanOrEqual(counts.min);
    expect(next.affixes.length).toBeLessThanOrEqual(counts.max);
    const groups = next.affixes.map((roll) => affixById(roll.affixId)!.group);
    expect(new Set(groups).size).toBe(groups.length);
    expect(groups.slice(1)).not.toContain('critDamagePct');
    expect(next.affixes.slice(1)).not.toEqual(rareAffixes.slice(1));
    const placed = res.profile.inventory.items.find((p) => p.item.uid === 'bag_lock');
    expect(placed?.item).toEqual(next);
    expect(placed?.x).toBe(0);

    // Deterministic for identical inputs; unlocked reroll of the same state uses the base price.
    expect(gloamRerollItem(profile, hub, 'bag_lock', 777, 0)).toEqual(res);
    const unlocked = gloamRerollItem(profile, hub, 'bag_lock', 777);
    expect(unlocked.ok).toBe(true);
    if (unlocked.ok) expect(unlocked.cost).toEqual({ gold: 160, gloamResidue: 4 });
  });

  it('locks an affix on an equipped legendary and keeps its legendary identity', () => {
    const legendary = item('sunKiteShield', {
      uid: 'eq_lock_leg',
      rarity: 'legendary',
      legendaryId: 'ashenAegis',
      ilvl: 12,
      affixes: [
        { affixId: 'ironclad', tier: 2, value: 24 },
        { affixId: 'zealous', tier: 1, value: 9.2 },
        { affixId: 'vital', tier: 1, value: 36.4 },
      ],
    });
    let profile = profileWith([], 2000, { gloamResidue: 12 });
    profile = { ...profile, equipment: { ...profile.equipment, offHand: legendary } };
    const hub = hubWith({ gloamForgeCount: 1 });
    const res = gloamRerollItem(profile, hub, 'eq_lock_leg', 99, 0);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost).toEqual({ gold: 360, gloamResidue: 10 });
    expect(res.profile.gold).toBe(1640);
    expect(res.profile.materials.gloamResidue).toBe(2);
    expect(res.hub.gloamForgeCount).toBe(2);
    const slot = res.profile.equipment.offHand;
    expect(slot?.uid).toBe('eq_lock_leg');
    expect(slot?.baseId).toBe('sunKiteShield');
    expect(slot?.rarity).toBe('legendary');
    expect(slot?.legendaryId).toBe('ashenAegis');
    expect(slot?.ilvl).toBe(12);
    expect(slot?.affixes).toHaveLength(legendaryById('ashenAegis')!.affixCount);
    expect(slot?.affixes[0]).toEqual({ affixId: 'ironclad', tier: 2, value: 24 });
    const groups = slot!.affixes.map((roll) => affixById(roll.affixId)!.group);
    expect(new Set(groups).size).toBe(groups.length);
    expect(groups.slice(1)).not.toContain('armor');
  });

  it('rejects invalid locks and locked rerolls the player cannot afford without side effects', () => {
    const rare = item('hideBelt', {
      uid: 'rare_lock_fail',
      rarity: 'rare',
      ilvl: 24,
      affixes: [
        { affixId: 'savage', tier: 1, value: 7 },
        { affixId: 'sturdy', tier: 1, value: 30 },
      ],
    });
    const magic = item('hideBelt', { uid: 'magic_lock_fail', rarity: 'magic' });
    const baseProfile = profileWith([rare, magic], 408, { gloamResidue: 7 });
    const hub = hubWith({ gloamForgeCount: 3 });

    expect(gloamRerollItem(baseProfile, hub, 'ghost', 1, 0)).toEqual({ ok: false, reason: 'notFound' });
    expect(gloamRerollItem(baseProfile, hub, 'magic_lock_fail', 1, 0)).toEqual({ ok: false, reason: 'rarity' });
    expect(gloamRerollItem(baseProfile, hub, 'rare_lock_fail', 1, -1)).toEqual({ ok: false, reason: 'lock' });
    expect(gloamRerollItem(baseProfile, hub, 'rare_lock_fail', 1, 2)).toEqual({ ok: false, reason: 'lock' });
    expect(gloamRerollItem(baseProfile, hub, 'rare_lock_fail', 1, 1.5)).toEqual({ ok: false, reason: 'lock' });

    // Enough for the base reroll (272/4) but not for the locked price (408/7).
    expect(gloamRerollItem(profileWith([rare], 407, { gloamResidue: 7 }), hub, 'rare_lock_fail', 1, 0)).toEqual({
      ok: false,
      reason: 'gold',
    });
    expect(gloamRerollItem(profileWith([rare], 408, { gloamResidue: 6 }), hub, 'rare_lock_fail', 1, 0)).toEqual({
      ok: false,
      reason: 'material',
    });

    // Exact locked price succeeds and only then charges.
    const ok = gloamRerollItem(baseProfile, hub, 'rare_lock_fail', 1, 0);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.profile.gold).toBe(0);
      expect(ok.profile.materials.gloamResidue).toBe(0);
      expect(ok.hub.gloamForgeCount).toBe(4);
      expect(ok.item.affixes[0]).toEqual({ affixId: 'savage', tier: 1, value: 7 });
    }
  });
});

describe('D-19 — Orrin: double-affix lock, targeted reroll and refine +10', () => {
  const twoLockRareAffixes = [
    { affixId: 'deadly', tier: 2, value: 29.8 },
    { affixId: 'burning', tier: 1, value: 10.6 },
    { affixId: 'oathbound', tier: 1, value: 22.5 },
    { affixId: 'warded', tier: 1, value: 9.3 },
  ];

  it('prices up to two locks linearly (×1.5 / ×2.0 gold, +3 / +6 residue)', () => {
    expect(GLOAM_LOCK_MAX).toBe(2);
    const rare = item('hideBelt', { rarity: 'rare', ilvl: 24 });
    expect(gloamRerollCost(rare, 1)).toEqual({ gold: 408, gloamResidue: 7 });
    expect(gloamRerollCost(rare, 2)).toEqual({ gold: 544, gloamResidue: 10 });
    const legendary = item('oathkeepersBand', { rarity: 'legendary', legendaryId: 'oathkeepersBand', ilvl: 30 });
    expect(gloamRerollCost(legendary, 1)).toEqual({ gold: 630, gloamResidue: 10 });
    expect(gloamRerollCost(legendary, 2)).toEqual({ gold: 840, gloamResidue: 13 });
    // Three or more locks clamp to GLOAM_LOCK_MAX.
    expect(gloamRerollCost(rare, 3)).toEqual(gloamRerollCost(rare, 2));
  });

  it('rerollItemAffixes keeps two locked affixes intact and only rerolls the rest', () => {
    const rare = item('ironGrips', {
      uid: 'rare_two_lock',
      rarity: 'rare',
      ilvl: 26,
      upgradeLevel: 4,
      rareTitleId: 'iron',
      affixes: twoLockRareAffixes,
    });
    const rolled = rerollItemAffixes(rare, new Rng(2025), [0, 2]);
    expect(rolled).not.toBe(rare);
    expect(rolled.uid).toBe('rare_two_lock');
    expect(rolled.baseId).toBe('ironGrips');
    expect(rolled.rarity).toBe('rare');
    expect(rolled.ilvl).toBe(26);
    expect(rolled.upgradeLevel).toBe(4);
    expect(rolled.rareTitleId).toBe('iron');
    expect(rolled.affixes[0]).toEqual(twoLockRareAffixes[0]);
    expect(rolled.affixes[2]).toEqual(twoLockRareAffixes[2]);
    const counts = RARITY_AFFIX_COUNT.rare;
    expect(rolled.affixes.length).toBeGreaterThanOrEqual(counts.min);
    expect(rolled.affixes.length).toBeLessThanOrEqual(counts.max);
    const groups = rolled.affixes.map((roll) => affixById(roll.affixId)!.group);
    expect(new Set(groups).size).toBe(groups.length);
    expect(groups.filter((g) => g === 'critDamagePct')).toHaveLength(1);
    expect(groups.filter((g) => g === 'oathMax')).toHaveLength(1);
    // Deterministic for identical inputs, and the legacy single-index form still works.
    expect(rerollItemAffixes(rare, new Rng(2025), [0, 2])).toEqual(rolled);
    const single = rerollItemAffixes(rare, new Rng(2025), 2);
    expect(single.affixes[2]).toEqual(twoLockRareAffixes[2]);
  });

  it('gloamRerollItem charges the double-lock price, preserves both affixes and rejects invalid lock lists', () => {
    const rare = item('ironGrips', {
      uid: 'bag_two_lock',
      rarity: 'rare',
      ilvl: 24,
      affixes: twoLockRareAffixes,
    });
    const profile = profileWith([rare], 1000, { gloamResidue: 20 });
    const hub = hubWith({ gloamForgeCount: 4 });
    const res = gloamRerollItem(profile, hub, 'bag_two_lock', 777, [0, 2]);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost).toEqual({ gold: 544, gloamResidue: 10 });
    expect(res.profile.gold).toBe(456);
    expect(res.profile.materials.gloamResidue).toBe(10);
    expect(res.hub.gloamForgeCount).toBe(5);
    expect(res.item.affixes[0]).toEqual(twoLockRareAffixes[0]);
    expect(res.item.affixes[2]).toEqual(twoLockRareAffixes[2]);
    const groups = res.item.affixes.map((roll) => affixById(roll.affixId)!.group);
    expect(new Set(groups).size).toBe(groups.length);
    expect(gloamRerollItem(profile, hub, 'bag_two_lock', 777, [0, 2])).toEqual(res);

    // Invalid lock lists fail with `lock` and no side effects.
    expect(gloamRerollItem(profile, hub, 'bag_two_lock', 777, [0, 1, 2])).toEqual({ ok: false, reason: 'lock' });
    expect(gloamRerollItem(profile, hub, 'bag_two_lock', 777, [0, 0])).toEqual({ ok: false, reason: 'lock' });
    expect(gloamRerollItem(profile, hub, 'bag_two_lock', 777, [0, 9])).toEqual({ ok: false, reason: 'lock' });
    // Enough gold for two locks (544) but not residue (10 vs 9).
    expect(gloamRerollItem(profileWith([rare], 544, { gloamResidue: 9 }), hub, 'bag_two_lock', 1, [0, 2])).toEqual({
      ok: false,
      reason: 'material',
    });
    expect(gloamRerollItem(profileWith([rare], 543, { gloamResidue: 10 }), hub, 'bag_two_lock', 1, [0, 2])).toEqual({
      ok: false,
      reason: 'gold',
    });
  });

  it('gloamTargetRerollCost prices a single-affix reroll and rejects invalid targets', () => {
    const rare = item('hideBelt', { rarity: 'rare', ilvl: 24 });
    expect(GLOAM_TARGET_GOLD_MULT).toBe(1.25);
    expect(GLOAM_TARGET_RESIDUE_BONUS).toBe(2);
    expect(gloamTargetRerollCost(rare, 0)).toEqual({ gold: 340, gloamResidue: 6 });
    const legendary = item('oathkeepersBand', { rarity: 'legendary', legendaryId: 'oathkeepersBand', ilvl: 30 });
    expect(gloamTargetRerollCost(legendary, 0)).toEqual({ gold: 525, gloamResidue: 9 });
    expect(gloamTargetRerollCost(item('hideBelt', { rarity: 'magic' }), 0)).toBeNull();
    expect(gloamTargetRerollCost(rare, -1)).toBeNull();
    expect(gloamTargetRerollCost(rare, 1)).toBeNull();
    expect(gloamTargetRerollCost(rare, 0.5)).toBeNull();
    expect(isGloamTargetRerollable(rare, 0)).toBe(true);
    expect(isGloamTargetRerollable(rare, 1)).toBe(false);
    expect(isGloamTargetRerollable(item('hideBelt', { rarity: 'rare', affixes: [{ affixId: 'unknown', tier: 0, value: 1 }] }), 0)).toBe(false);
  });

  it('rerollSingleAffix replaces only the chosen affix and keeps every other affix unchanged', () => {
    const rare = item('ironGrips', {
      uid: 'rare_target',
      rarity: 'rare',
      ilvl: 26,
      upgradeLevel: 3,
      rareTitleId: 'iron',
      affixes: twoLockRareAffixes,
    });
    const rolled = rerollSingleAffix(rare, new Rng(4040), 1);
    expect(rolled).not.toBe(rare);
    expect(rolled.uid).toBe('rare_target');
    expect(rolled.rarity).toBe('rare');
    expect(rolled.upgradeLevel).toBe(3);
    expect(rolled.rareTitleId).toBe('iron');
    expect(rolled.affixes).toHaveLength(4);
    expect(rolled.affixes[0]).toEqual(twoLockRareAffixes[0]);
    expect(rolled.affixes[2]).toEqual(twoLockRareAffixes[2]);
    expect(rolled.affixes[3]).toEqual(twoLockRareAffixes[3]);
    const newDef = affixById(rolled.affixes[1]!.affixId)!;
    expect(newDef).toBeDefined();
    // The replacement never duplicates a group kept by the other three affixes.
    expect(['critDamagePct', 'oathMax', 'armor']).not.toContain(newDef.group);
    expect(rolled.affixes[1]!.tier).toBeGreaterThanOrEqual(0);
    expect(rolled.affixes[1]!.tier).toBeLessThanOrEqual(2);
    expect(rerollSingleAffix(rare, new Rng(4040), 1)).toEqual(rolled);
    // Unsupported items/targets are returned unchanged.
    const magic = item('hideBelt', { rarity: 'magic' });
    expect(rerollSingleAffix(magic, new Rng(1), 0)).toBe(magic);
    expect(rerollSingleAffix(rare, new Rng(1), 9)).toBe(rare);
  });

  it('gloamRerollSingleItem charges gold + residue, rerolls bag/equipped targets deterministically and rejects failures', () => {
    const rare = item('ironGrips', {
      uid: 'bag_target',
      rarity: 'rare',
      ilvl: 24,
      affixes: twoLockRareAffixes,
    });
    const profile = profileWith([rare], 1000, { gloamResidue: 20 });
    const hub = hubWith({ gloamForgeCount: 4 });
    const res = gloamRerollSingleItem(profile, hub, 'bag_target', 1, 777);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cost).toEqual({ gold: 340, gloamResidue: 6 });
    expect(res.affixIndex).toBe(1);
    expect(res.profile.gold).toBe(660);
    expect(res.profile.materials.gloamResidue).toBe(14);
    expect(res.hub.gloamForgeCount).toBe(5);
    expect(res.item.affixes[0]).toEqual(twoLockRareAffixes[0]);
    expect(res.item.affixes[2]).toEqual(twoLockRareAffixes[2]);
    expect(res.item.affixes[3]).toEqual(twoLockRareAffixes[3]);
    expect(gloamRerollSingleItem(profile, hub, 'bag_target', 1, 777)).toEqual(res);

    // Equipped legendary keeps identity + other affixes and uses the legendary target price.
    const legendary = item('sunKiteShield', {
      uid: 'eq_target_leg',
      rarity: 'legendary',
      legendaryId: 'ashenAegis',
      ilvl: 12,
      affixes: [
        { affixId: 'ironclad', tier: 2, value: 24 },
        { affixId: 'zealous', tier: 1, value: 9.2 },
        { affixId: 'vital', tier: 1, value: 36.4 },
      ],
    });
    const eqProfile: ProfileState = {
      ...profileWith([], 600, { gloamResidue: 9 }),
      equipment: { ...createEmptyProfile().equipment, offHand: legendary },
    };
    const eqRes = gloamRerollSingleItem(eqProfile, hub, 'eq_target_leg', 0, 99);
    expect(eqRes.ok).toBe(true);
    if (eqRes.ok) {
      expect(eqRes.cost).toEqual({ gold: 300, gloamResidue: 9 });
      expect(eqRes.item.legendaryId).toBe('ashenAegis');
      expect(eqRes.item.affixes[1]).toEqual({ affixId: 'zealous', tier: 1, value: 9.2 });
      expect(eqRes.item.affixes[2]).toEqual({ affixId: 'vital', tier: 1, value: 36.4 });
      expect(eqRes.item.affixes[0]!.affixId).not.toBe('ironclad');
    }

    const magic = item('hideBelt', { uid: 'magic_target', rarity: 'magic' });
    expect(gloamRerollSingleItem(profile, hub, 'ghost', 0, 1)).toEqual({ ok: false, reason: 'notFound' });
    expect(gloamRerollSingleItem(profileWith([magic], 999, { gloamResidue: 99 }), hub, 'magic_target', 0, 1)).toEqual({
      ok: false,
      reason: 'rarity',
    });
    expect(gloamRerollSingleItem(profile, hub, 'bag_target', 9, 1)).toEqual({ ok: false, reason: 'affix' });
    expect(gloamRerollSingleItem(profileWith([rare], 339, { gloamResidue: 6 }), hub, 'bag_target', 1, 1)).toEqual({
      ok: false,
      reason: 'gold',
    });
    expect(gloamRerollSingleItem(profileWith([rare], 340, { gloamResidue: 5 }), hub, 'bag_target', 1, 1)).toEqual({
      ok: false,
      reason: 'material',
    });
    // Exact price succeeds and only then charges.
    const exact = gloamRerollSingleItem(profileWith([rare], 340, { gloamResidue: 6 }), hub, 'bag_target', 1, 1);
    expect(exact.ok).toBe(true);
    if (exact.ok) {
      expect(exact.profile.gold).toBe(0);
      expect(exact.profile.materials.gloamResidue).toBe(0);
      expect(exact.hub.gloamForgeCount).toBe(5);
    }
  });

  it('extends Orrin refine to +10 through the shared REFINE_MAX_LEVEL constant', () => {
    expect(REFINE_MAX_LEVEL).toBe(10);
  });
});
