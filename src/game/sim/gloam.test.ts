import { describe, expect, it } from 'vitest';
import {
  GLOAM_EXCHANGES,
  GLOAM_REROLL_GOLD_BASE,
  GLOAM_REROLL_GOLD_PER_ILVL,
  GLOAM_REROLL_RESIDUE,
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
  isGloamAscendable,
  isGloamRerollable,
  normalizeHubState,
  rerollItemAffixes,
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
