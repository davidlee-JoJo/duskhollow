import { describe, expect, it } from 'vitest';
import { AFFIXES, affixById, affixTierIndex } from '../../content/affixes';
import {
  ITEM_BASES,
  LEGENDARIES,
  RARITIES,
  RARITY_AFFIX_COUNT,
  baseById,
  legendaryById,
  type EquipSlot,
} from '../../content/items';
import {
  emptyEquipmentRecord,
  emptyStatTotals,
  equipmentToGear,
  generateItem,
  gearStatsFromTotals,
  itemStatLines,
  legendaryPowerId,
  normalizeItem,
  rollAffixes,
  salvageYield,
  sellPrice,
  statTotalsFromEquipment,
  type ItemInstance,
} from './items';
import { Rng } from './math';

describe('P2B — item content', () => {
  it('has 30+ bases, 30+ affixes and 6 legendaries with valid footprints and slots', () => {
    expect(ITEM_BASES.length).toBeGreaterThanOrEqual(40);
    expect(AFFIXES.length).toBeGreaterThanOrEqual(40);
    expect(LEGENDARIES).toHaveLength(18);
    expect(new Set(ITEM_BASES.map((b) => b.id)).size).toBe(ITEM_BASES.length);
    expect(new Set(AFFIXES.map((a) => a.id)).size).toBe(AFFIXES.length);
    expect(new Set(LEGENDARIES.map((l) => l.powerId)).size).toBe(18);
    for (const base of ITEM_BASES) {
      expect([1, 2]).toContain(base.footprint.w);
      expect([1, 2]).toContain(base.footprint.h);
    }
    // Every equipment slot kind is covered by at least one base.
    const kinds = new Set(ITEM_BASES.map((b) => b.slot));
    for (const kind of ['mainHand', 'offHand', 'head', 'chest', 'hands', 'feet', 'belt', 'amulet', 'ring']) {
      expect(kinds.has(kind as never)).toBe(true);
    }
    for (const legendary of LEGENDARIES) {
      const base = baseById(legendary.baseId);
      expect(base).toBeDefined();
      expect(legendaryPowerId({ uid: 'x', baseId: base!.id, rarity: 'legendary', ilvl: 10, affixes: [], legendaryId: legendary.id, upgradeLevel: 0 })).toBe(legendary.powerId);
    }
  });

  it('rarity tier rules: magic 1–2, rare 3–4, legendary 3 affixes, set 2 affixes', () => {
    expect(RARITY_AFFIX_COUNT.magic).toEqual({ min: 1, max: 2 });
    expect(RARITY_AFFIX_COUNT.rare).toEqual({ min: 3, max: 4 });
    expect(RARITY_AFFIX_COUNT.legendary).toEqual({ min: 3, max: 3 });
    expect(RARITY_AFFIX_COUNT.set).toEqual({ min: 2, max: 2 });
    expect(RARITIES).toContain('set');
  });
});

describe('P2B — affix rolls & item generation', () => {
  it('rolled affix values stay inside their tier range and never duplicate a group', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const ilvl = (seed % 25) + 1;
      const rng = new Rng(seed * 7919);
      const rolls = rollAffixes(rng, 4, ilvl);
      expect(rolls.length).toBeGreaterThanOrEqual(3);
      const groups = new Set<string>();
      for (const roll of rolls) {
        const affix = affixById(roll.affixId);
        expect(affix).toBeDefined();
        expect(roll.tier).toBe(affixTierIndex(affix!, ilvl));
        const tier = affix!.tiers[roll.tier]!;
        expect(roll.value).toBeGreaterThanOrEqual(tier.min);
        expect(roll.value).toBeLessThanOrEqual(tier.max);
        expect(groups.has(affix!.group)).toBe(false);
        groups.add(affix!.group);
      }
    }
  });

  it('generateItem is deterministic for a seed and respects rarity affix counts', () => {
    const a = new Rng(4242);
    const b = new Rng(4242);
    const itemA = generateItem(a, 10, { rarity: 'rare' });
    const itemB = generateItem(b, 10, { rarity: 'rare' });
    expect(itemA.baseId).toBe(itemB.baseId);
    expect(itemA.affixes).toEqual(itemB.affixes);
    expect(itemA.rareTitleId).toBe(itemB.rareTitleId);
    expect(itemA.uid).not.toBe(itemB.uid);

    for (let seed = 1; seed <= 25; seed += 1) {
      const rng = new Rng(seed * 104729);
      const magic = generateItem(rng, 6, { rarity: 'magic' });
      expect(magic.affixes.length).toBeGreaterThanOrEqual(1);
      expect(magic.affixes.length).toBeLessThanOrEqual(2);
      const rare = generateItem(rng, 14, { rarity: 'rare' });
      expect(rare.affixes.length).toBeGreaterThanOrEqual(3);
      expect(rare.affixes.length).toBeLessThanOrEqual(4);
      expect(rare.rareTitleId).toBeTruthy();
      const common = generateItem(rng, 3, { rarity: 'common' });
      expect(common.affixes).toHaveLength(0);
    }
  });

  it('natural rarity rolls can produce magic, rare and legendary items', () => {
    const rng = new Rng(2026);
    const seen = new Set<string>();
    for (let i = 0; i < 120; i += 1) {
      seen.add(generateItem(rng, 12).rarity);
    }
    expect(seen.has('common')).toBe(true);
    expect(seen.has('magic')).toBe(true);
    expect(seen.has('rare')).toBe(true);
    expect(seen.has('legendary')).toBe(true);
  });

  it('legendary generation applies base, fixed stats and affixes', () => {
    const rng = new Rng(77);
    const item = generateItem(rng, 5, { legendaryId: 'bellwardenRebuke' });
    expect(item.rarity).toBe('legendary');
    expect(item.baseId).toBe('bellMaul');
    expect(item.ilvl).toBe(12); // raised to the base's item level
    expect(item.affixes).toHaveLength(3);
    const baseLines = itemStatLines(item).filter((l) => l.source !== 'affix');
    expect(baseLines).toEqual(
      expect.arrayContaining([
        { stat: 'damagePct', value: 12, source: 'implicit' },
        { stat: 'damagePct', value: 12, source: 'fixed' },
      ]),
    );
    expect(itemStatLines(item).filter((l) => l.source === 'affix')).toHaveLength(3);
  });

  it('normalizeItem rejects broken data and strips unknown affixes', () => {
    expect(normalizeItem(null)).toBeNull();
    expect(normalizeItem({ uid: 'a', baseId: 'not-a-base', rarity: 'common', ilvl: 1, affixes: [], upgradeLevel: 0 })).toBeNull();
    const ok = normalizeItem({
      uid: 'a',
      baseId: 'ironSword',
      rarity: 'magic',
      ilvl: 3,
      affixes: [
        { affixId: 'sharp', tier: 0, value: 4 },
        { affixId: 'ghost-affix', tier: 0, value: 9 },
      ],
      upgradeLevel: 0,
    });
    expect(ok?.affixes).toHaveLength(1);
    expect(ok?.affixes[0]?.affixId).toBe('sharp');
  });
});

describe('P2B — equipment stats, prices and salvage', () => {
  function equip(partial: Partial<Record<EquipSlot, ItemInstance>>): Record<EquipSlot, ItemInstance | null> {
    return { ...emptyEquipmentRecord(), ...partial };
  }

  it('sums implicit, fixed and affix stats across all 10 slots and collects legendary powers', () => {
    const rng = new Rng(9);
    const sword = generateItem(rng, 1, { baseId: 'ironSword', rarity: 'common' });
    expect(sword.affixes).toHaveLength(0);
    const shield = generateItem(rng, 6, { baseId: 'towerShield', rarity: 'common' });
    const bell = generateItem(rng, 12, { legendaryId: 'bellwardenRebuke' });
    const ring = generateItem(rng, 7, { legendaryId: 'oathkeepersBand' });

    const { stats, powers } = statTotalsFromEquipment(equip({ mainHand: bell, offHand: shield, ring1: ring }));
    expect(powers).toEqual(['bellwardenRebuke', 'oathkeepersBand']);
    // Basic sword implicit + armour + a hidden slot check.
    const swordOnly = statTotalsFromEquipment(equip({ mainHand: sword, offHand: shield }));
    expect(swordOnly.stats.basicDamagePct).toBe(6);
    expect(swordOnly.stats.armor).toBe(18);
    expect(swordOnly.stats.maxHp).toBe(12);
    expect(swordOnly.stats.thornsDamage).toBe(0);
    // Fixed legendary stats stack with the base implicit.
    expect(stats.damagePct).toBeGreaterThanOrEqual(24);
    // towerShield 12 + oathkeepersBand implicit 12 + fixed 15 (+ possible maxHp affix rolls).
    expect(stats.maxHp).toBeGreaterThanOrEqual(39);
    expect(statTotalsFromEquipment(equip({})).powers).toEqual([]);
  });

  it('converts percentage stats into GearStats fractions', () => {
    const stats = emptyStatTotals();
    stats.armor = 80.4;
    stats.maxHp = 41.6;
    stats.damagePct = 8;
    stats.critChance = 2.5;
    stats.critDamagePct = 15;
    stats.cooldownRatePct = 4;
    stats.oathMax = 12;
    stats.thornsDamage = 7;
    const gear = gearStatsFromTotals(stats, ['bellwardenRebuke']);
    expect(gear.armor).toBe(80);
    expect(gear.maxHp).toBe(42);
    expect(gear.damagePct).toBeCloseTo(0.08, 6);
    expect(gear.critChance).toBeCloseTo(0.025, 6);
    expect(gear.critDamagePct).toBeCloseTo(0.15, 6);
    expect(gear.cooldownRatePct).toBeCloseTo(0.04, 6);
    expect(gear.oathMax).toBe(12);
    expect(gear.thornsDamage).toBe(7);
    expect(gear.powers).toEqual(['bellwardenRebuke']);

    const rng = new Rng(3);
    const sword = generateItem(rng, 1, { baseId: 'ironSword', rarity: 'common' });
    const viaEquipment = equipmentToGear(equip({ mainHand: sword }));
    expect(viaEquipment.basicDamagePct).toBeCloseTo(0.06, 6);
    expect(viaEquipment.powers).toEqual([]);
  });

  it('sell prices and salvage yields scale with rarity and item level', () => {
    const rng = new Rng(11);
    const common = generateItem(rng, 1, { baseId: 'ironSword', rarity: 'common' });
    const rare = generateItem(rng, 20, { baseId: 'ironSword', rarity: 'rare' });
    const legendary = generateItem(rng, 12, { legendaryId: 'bellwardenRebuke' });
    expect(sellPrice(common)).toBe(10);
    expect(sellPrice(rare)).toBeGreaterThan(sellPrice(common) * 4);
    expect(sellPrice(legendary)).toBe(Math.round(140 * 2.8 * (1 + 0.03 * 11)));

    expect(salvageYield(common)).toEqual({ emberDust: 2 });
    const magic = generateItem(rng, 12, { rarity: 'magic' });
    expect(salvageYield(magic).emberDust).toBeGreaterThanOrEqual(4);
    expect(salvageYield(magic).shard).toBe(1);
    expect(salvageYield(rare).shard).toBeGreaterThanOrEqual(2);
    expect(salvageYield(legendary).legendaryEssence).toBe(1);
    expect(legendaryById('bellwardenRebuke')?.powerId).toBe('bellwardenRebuke');
  });
});
