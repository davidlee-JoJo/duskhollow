import { z } from 'zod';
import type { LocaleKey } from './locales';
import { ITEM_STATS, type ItemStat } from './items';

export interface AffixTier {
  minIlvl: number;
  min: number;
  max: number;
}

export interface AffixDef {
  id: string;
  kind: 'prefix' | 'suffix';
  nameKey: LocaleKey;
  /** Only one affix of each group can roll on the same item. */
  group: string;
  stat: ItemStat;
  tiers: [AffixTier, AffixTier, AffixTier];
}

function tiers(
  min1: number,
  max1: number,
  min2: number,
  max2: number,
  min3: number,
  max3: number,
): [AffixTier, AffixTier, AffixTier] {
  return [
    { minIlvl: 1, min: min1, max: max1 },
    { minIlvl: 9, min: min2, max: max2 },
    { minIlvl: 18, min: min3, max: max3 },
  ];
}

/** 40 affixes (D-23): naming variants per stat, grouped so stats never duplicate on one item. */
export const AFFIXES: readonly AffixDef[] = [
  // Life & armor
  { id: 'sturdy', kind: 'suffix', nameKey: 'affix.sturdy', group: 'maxHp', stat: 'maxHp', tiers: tiers(12, 20, 21, 35, 36, 55) },
  { id: 'vital', kind: 'prefix', nameKey: 'affix.vital', group: 'maxHp', stat: 'maxHp', tiers: tiers(16, 26, 28, 44, 46, 66) },
  { id: 'ironclad', kind: 'prefix', nameKey: 'affix.ironclad', group: 'armor', stat: 'armor', tiers: tiers(6, 10, 12, 18, 20, 30) },
  { id: 'warded', kind: 'suffix', nameKey: 'affix.warded', group: 'armor', stat: 'armor', tiers: tiers(5, 8, 9, 14, 15, 24) },
  // Damage
  { id: 'sharp', kind: 'prefix', nameKey: 'affix.sharp', group: 'damagePct', stat: 'damagePct', tiers: tiers(3, 5, 6, 8, 9, 12) },
  { id: 'brutal', kind: 'suffix', nameKey: 'affix.brutal', group: 'damagePct', stat: 'damagePct', tiers: tiers(4, 6, 7, 9, 10, 13) },
  { id: 'savage', kind: 'suffix', nameKey: 'affix.savage', group: 'damagePct', stat: 'damagePct', tiers: tiers(3, 5, 6, 8, 9, 12) },
  // Crit
  { id: 'keen', kind: 'prefix', nameKey: 'affix.keen', group: 'critChance', stat: 'critChance', tiers: tiers(1.5, 2.5, 3, 4.5, 5, 7) },
  { id: 'cunning', kind: 'suffix', nameKey: 'affix.cunning', group: 'critChance', stat: 'critChance', tiers: tiers(1.5, 2.5, 2.5, 4, 4.5, 6.5) },
  { id: 'frenzied', kind: 'prefix', nameKey: 'affix.frenzied', group: 'critChance', stat: 'critChance', tiers: tiers(1.5, 2.5, 3, 4.5, 5, 7) },
  { id: 'deadly', kind: 'suffix', nameKey: 'affix.deadly', group: 'critDamagePct', stat: 'critDamagePct', tiers: tiers(10, 16, 18, 26, 28, 40) },
  { id: 'lucent', kind: 'prefix', nameKey: 'affix.lucent', group: 'critDamagePct', stat: 'critDamagePct', tiers: tiers(8, 14, 16, 24, 26, 36) },
  // Cooldowns
  { id: 'swift', kind: 'suffix', nameKey: 'affix.swift', group: 'cooldownRatePct', stat: 'cooldownRatePct', tiers: tiers(3, 5, 6, 8, 9, 12) },
  { id: 'focused', kind: 'prefix', nameKey: 'affix.focused', group: 'cooldownRatePct', stat: 'cooldownRatePct', tiers: tiers(2, 4, 5, 7, 8, 10) },
  // Oathfire
  { id: 'oathbound', kind: 'prefix', nameKey: 'affix.oathbound', group: 'oathMax', stat: 'oathMax', tiers: tiers(8, 14, 15, 24, 25, 38) },
  { id: 'vowed', kind: 'suffix', nameKey: 'affix.vowed', group: 'oathMax', stat: 'oathMax', tiers: tiers(6, 11, 12, 19, 20, 30) },
  { id: 'kindled', kind: 'suffix', nameKey: 'affix.kindled', group: 'oathGainPct', stat: 'oathGainPct', tiers: tiers(6, 10, 11, 16, 17, 24) },
  { id: 'zealous', kind: 'prefix', nameKey: 'affix.zealous', group: 'oathGainPct', stat: 'oathGainPct', tiers: tiers(5, 8, 9, 14, 15, 21) },
  // Movement & potions
  { id: 'fleet', kind: 'suffix', nameKey: 'affix.fleet', group: 'moveSpeedPct', stat: 'moveSpeedPct', tiers: tiers(3, 5, 6, 8, 9, 11) },
  { id: 'surefooted', kind: 'prefix', nameKey: 'affix.surefooted', group: 'moveSpeedPct', stat: 'moveSpeedPct', tiers: tiers(2, 4, 4, 6, 6, 8) },
  { id: 'mending', kind: 'suffix', nameKey: 'affix.mending', group: 'potionHealPct', stat: 'potionHealPct', tiers: tiers(8, 14, 15, 22, 23, 32) },
  { id: 'sanguine', kind: 'prefix', nameKey: 'affix.sanguine', group: 'potionHealPct', stat: 'potionHealPct', tiers: tiers(6, 11, 12, 19, 20, 28) },
  // Burn & skills
  { id: 'embered', kind: 'prefix', nameKey: 'affix.embered', group: 'burnDamagePct', stat: 'burnDamagePct', tiers: tiers(6, 10, 12, 18, 20, 28) },
  { id: 'burning', kind: 'suffix', nameKey: 'affix.burning', group: 'burnDamagePct', stat: 'burnDamagePct', tiers: tiers(5, 9, 10, 16, 18, 25) },
  { id: 'runed', kind: 'prefix', nameKey: 'affix.runed', group: 'skillDamagePct', stat: 'skillDamagePct', tiers: tiers(4, 7, 8, 11, 12, 16) },
  { id: 'tutored', kind: 'suffix', nameKey: 'affix.tutored', group: 'skillDamagePct', stat: 'skillDamagePct', tiers: tiers(3, 6, 7, 10, 11, 14) },
  { id: 'honed', kind: 'suffix', nameKey: 'affix.honed', group: 'basicDamagePct', stat: 'basicDamagePct', tiers: tiers(5, 8, 9, 13, 14, 19) },
  { id: 'tempered', kind: 'prefix', nameKey: 'affix.tempered', group: 'basicDamagePct', stat: 'basicDamagePct', tiers: tiers(4, 7, 8, 11, 12, 16) },
  // Mitigation & thorns
  { id: 'guarded', kind: 'suffix', nameKey: 'affix.guarded', group: 'damageReductionPct', stat: 'damageReductionPct', tiers: tiers(1, 2, 2, 3, 3.5, 5) },
  { id: 'aegis', kind: 'prefix', nameKey: 'affix.aegis', group: 'damageReductionPct', stat: 'damageReductionPct', tiers: tiers(1, 2, 2, 3, 3, 4.5) },
  { id: 'thorned', kind: 'prefix', nameKey: 'affix.thorned', group: 'thornsDamage', stat: 'thornsDamage', tiers: tiers(3, 6, 8, 13, 15, 24) },
  { id: 'spiked', kind: 'suffix', nameKey: 'affix.spiked', group: 'thornsDamage', stat: 'thornsDamage', tiers: tiers(2, 5, 6, 11, 12, 20) },
  // D-23: 8 new affixes (total 40) — extra naming variants across existing stat groups.
  { id: 'stalwart', kind: 'prefix', nameKey: 'affix.stalwart', group: 'armor', stat: 'armor', tiers: tiers(7, 11, 13, 20, 22, 33) },
  { id: 'colossal', kind: 'prefix', nameKey: 'affix.colossal', group: 'maxHp', stat: 'maxHp', tiers: tiers(14, 22, 24, 38, 40, 58) },
  { id: 'ruthless', kind: 'suffix', nameKey: 'affix.ruthless', group: 'critDamagePct', stat: 'critDamagePct', tiers: tiers(9, 15, 17, 25, 27, 38) },
  { id: 'echoing', kind: 'suffix', nameKey: 'affix.echoing', group: 'cooldownRatePct', stat: 'cooldownRatePct', tiers: tiers(2.5, 4.5, 5.5, 7.5, 8.5, 11) },
  { id: 'blazing', kind: 'prefix', nameKey: 'affix.blazing', group: 'burnDamagePct', stat: 'burnDamagePct', tiers: tiers(7, 11, 13, 19, 21, 30) },
  { id: 'arcane', kind: 'suffix', nameKey: 'affix.arcane', group: 'skillDamagePct', stat: 'skillDamagePct', tiers: tiers(4, 7, 8, 12, 13, 17) },
  { id: 'fortified', kind: 'prefix', nameKey: 'affix.fortified', group: 'damageReductionPct', stat: 'damageReductionPct', tiers: tiers(1, 2, 2.5, 3.5, 4, 5.5) },
  { id: 'barbed', kind: 'suffix', nameKey: 'affix.barbed', group: 'thornsDamage', stat: 'thornsDamage', tiers: tiers(4, 7, 9, 14, 16, 25) },
];

const affixSchema = z
  .object({
    id: z.string().min(1),
    kind: z.enum(['prefix', 'suffix']),
    nameKey: z.string().min(1),
    group: z.string().min(1),
    stat: z.enum(ITEM_STATS as [ItemStat, ...ItemStat[]]),
    tiers: z.tuple([
      z.object({ minIlvl: z.number().int().min(1), min: z.number(), max: z.number() }),
      z.object({ minIlvl: z.number().int().min(1), min: z.number(), max: z.number() }),
      z.object({ minIlvl: z.number().int().min(1), min: z.number(), max: z.number() }),
    ]),
  })
  .refine((a) => a.tiers.every((t) => t.min <= t.max), 'affix tier min must be <= max');

z.array(affixSchema)
  .min(30)
  .refine((list) => new Set(list.map((a) => a.id)).size === list.length, 'duplicate affix ids')
  .parse(AFFIXES);

export function affixById(id: string): AffixDef | undefined {
  return AFFIXES.find((a) => a.id === id);
}

/** Highest tier index (0..2) available for this affix at the given item level. */
export function affixTierIndex(affix: AffixDef, ilvl: number): number {
  let idx = 0;
  for (let i = 0; i < affix.tiers.length; i += 1) {
    const tier = affix.tiers[i];
    if (tier && ilvl >= tier.minIlvl) idx = i;
  }
  return idx;
}
