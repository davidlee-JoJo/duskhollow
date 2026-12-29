import { z } from 'zod';
import type { LocaleKey } from './locales';

// ---------------------------------------------------------------------------
// Core types
// ---------------------------------------------------------------------------

export type Rarity = 'common' | 'magic' | 'rare' | 'legendary' | 'set';

export const RARITIES: readonly Rarity[] = ['common', 'magic', 'rare', 'legendary', 'set'];

/** The 10 character equipment slots. Rings occupy two slots but share one base kind. */
export type EquipSlot = 'mainHand' | 'offHand' | 'head' | 'chest' | 'hands' | 'feet' | 'belt' | 'amulet' | 'ring1' | 'ring2';
export type ItemSlotKind = 'mainHand' | 'offHand' | 'head' | 'chest' | 'hands' | 'feet' | 'belt' | 'amulet' | 'ring';

export const EQUIP_SLOTS: readonly EquipSlot[] = [
  'mainHand',
  'offHand',
  'head',
  'chest',
  'hands',
  'feet',
  'belt',
  'amulet',
  'ring1',
  'ring2',
];

export const SLOT_KIND: Record<EquipSlot, ItemSlotKind> = {
  mainHand: 'mainHand',
  offHand: 'offHand',
  head: 'head',
  chest: 'chest',
  hands: 'hands',
  feet: 'feet',
  belt: 'belt',
  amulet: 'amulet',
  ring1: 'ring',
  ring2: 'ring',
};

export type ItemStat =
  | 'maxHp'
  | 'armor'
  | 'damagePct'
  | 'basicDamagePct'
  | 'skillDamagePct'
  | 'burnDamagePct'
  | 'critChance'
  | 'critDamagePct'
  | 'cooldownRatePct'
  | 'oathMax'
  | 'oathGainPct'
  | 'moveSpeedPct'
  | 'potionHealPct'
  | 'damageReductionPct'
  | 'thornsDamage';

export const ITEM_STATS: readonly ItemStat[] = [
  'maxHp',
  'armor',
  'damagePct',
  'basicDamagePct',
  'skillDamagePct',
  'burnDamagePct',
  'critChance',
  'critDamagePct',
  'cooldownRatePct',
  'oathMax',
  'oathGainPct',
  'moveSpeedPct',
  'potionHealPct',
  'damageReductionPct',
  'thornsDamage',
];

export type MaterialId = 'emberDust' | 'shard' | 'gloamResidue' | 'legendaryEssence';
export const MATERIAL_IDS: readonly MaterialId[] = ['emberDust', 'shard', 'gloamResidue', 'legendaryEssence'];

export type FootprintW = 1 | 2;
export type FootprintH = 1 | 2;

export interface ItemBaseDef {
  id: string;
  slot: ItemSlotKind;
  nameKey: LocaleKey;
  /** Minimum item level tier at which this base starts dropping. */
  ilvl: number;
  footprint: { w: FootprintW; h: FootprintH };
  implicit: Partial<Record<ItemStat, number>>;
  twoHanded?: boolean;
  price: number;
  icon: string;
}

const baseSchema = z.object({
  id: z.string().min(1),
  slot: z.enum(['mainHand', 'offHand', 'head', 'chest', 'hands', 'feet', 'belt', 'amulet', 'ring']),
  nameKey: z.string().min(1),
  ilvl: z.number().int().min(1).max(30),
  footprint: z.object({ w: z.union([z.literal(1), z.literal(2)]), h: z.union([z.literal(1), z.literal(2)]) }),
  implicit: z.record(z.string(), z.number()),
  twoHanded: z.boolean().optional(),
  price: z.number().min(1),
  icon: z.string().min(1),
});

/** 31 item bases across all 9 base slot kinds (10 equipment slots with ring ×2). */
export const ITEM_BASES: readonly ItemBaseDef[] = [
  // mainHand
  { id: 'ironSword', slot: 'mainHand', nameKey: 'item.base.ironSword', ilvl: 1, footprint: { w: 1, h: 2 }, implicit: { basicDamagePct: 6 }, price: 40, icon: 'sword' },
  { id: 'warMaul', slot: 'mainHand', nameKey: 'item.base.warMaul', ilvl: 5, footprint: { w: 2, h: 2 }, implicit: { damagePct: 9 }, twoHanded: true, price: 80, icon: 'maul' },
  { id: 'ashenBlade', slot: 'mainHand', nameKey: 'item.base.ashenBlade', ilvl: 8, footprint: { w: 1, h: 2 }, implicit: { basicDamagePct: 10, burnDamagePct: 6 }, price: 90, icon: 'sword' },
  { id: 'bellMaul', slot: 'mainHand', nameKey: 'item.base.bellMaul', ilvl: 12, footprint: { w: 2, h: 2 }, implicit: { damagePct: 12 }, twoHanded: true, price: 140, icon: 'maul' },
  { id: 'emberScepter', slot: 'mainHand', nameKey: 'item.base.emberScepter', ilvl: 10, footprint: { w: 1, h: 2 }, implicit: { skillDamagePct: 8 }, price: 110, icon: 'scepter' },
  { id: 'oathHalberd', slot: 'mainHand', nameKey: 'item.base.oathHalberd', ilvl: 16, footprint: { w: 2, h: 2 }, implicit: { damagePct: 11, basicDamagePct: 6 }, twoHanded: true, price: 180, icon: 'halberd' },
  // offHand
  { id: 'woodBuckler', slot: 'offHand', nameKey: 'item.base.woodBuckler', ilvl: 1, footprint: { w: 1, h: 2 }, implicit: { armor: 8 }, price: 35, icon: 'shield' },
  { id: 'towerShield', slot: 'offHand', nameKey: 'item.base.towerShield', ilvl: 6, footprint: { w: 1, h: 2 }, implicit: { armor: 18, maxHp: 12 }, price: 70, icon: 'shield' },
  { id: 'sunKiteShield', slot: 'offHand', nameKey: 'item.base.sunKiteShield', ilvl: 12, footprint: { w: 1, h: 2 }, implicit: { armor: 26, damageReductionPct: 2 }, price: 130, icon: 'shield' },
  { id: 'emberLantern', slot: 'offHand', nameKey: 'item.base.emberLantern', ilvl: 4, footprint: { w: 1, h: 1 }, implicit: { oathGainPct: 8, oathMax: 10 }, price: 60, icon: 'lantern' },
  // head
  { id: 'ironSallet', slot: 'head', nameKey: 'item.base.ironSallet', ilvl: 1, footprint: { w: 1, h: 1 }, implicit: { armor: 7 }, price: 30, icon: 'helm' },
  { id: 'cinderCirclet', slot: 'head', nameKey: 'item.base.cinderCirclet', ilvl: 8, footprint: { w: 1, h: 1 }, implicit: { armor: 5, skillDamagePct: 4 }, price: 90, icon: 'circlet' },
  { id: 'wardenGreathelm', slot: 'head', nameKey: 'item.base.wardenGreathelm', ilvl: 14, footprint: { w: 1, h: 1 }, implicit: { armor: 16, maxHp: 14 }, price: 120, icon: 'helm' },
  // chest
  { id: 'paddedHauberk', slot: 'chest', nameKey: 'item.base.paddedHauberk', ilvl: 1, footprint: { w: 2, h: 2 }, implicit: { armor: 12 }, price: 45, icon: 'chest' },
  { id: 'ironCuirass', slot: 'chest', nameKey: 'item.base.ironCuirass', ilvl: 6, footprint: { w: 2, h: 2 }, implicit: { armor: 22, maxHp: 16 }, price: 85, icon: 'chest' },
  { id: 'oathplate', slot: 'chest', nameKey: 'item.base.oathplate', ilvl: 13, footprint: { w: 2, h: 2 }, implicit: { armor: 34, damageReductionPct: 2 }, price: 150, icon: 'chest' },
  // hands
  { id: 'leatherGloves', slot: 'hands', nameKey: 'item.base.leatherGloves', ilvl: 1, footprint: { w: 1, h: 1 }, implicit: { critChance: 2 }, price: 25, icon: 'gloves' },
  { id: 'brandbearersGauntlets', slot: 'hands', nameKey: 'item.base.brandbearersGauntlets', ilvl: 6, footprint: { w: 1, h: 1 }, implicit: { armor: 6, basicDamagePct: 5 }, price: 80, icon: 'gloves' },
  { id: 'ironGrips', slot: 'hands', nameKey: 'item.base.ironGrips', ilvl: 10, footprint: { w: 1, h: 1 }, implicit: { armor: 10, damagePct: 3 }, price: 95, icon: 'gloves' },
  // feet
  { id: 'scoutBoots', slot: 'feet', nameKey: 'item.base.scoutBoots', ilvl: 1, footprint: { w: 1, h: 2 }, implicit: { moveSpeedPct: 5 }, price: 30, icon: 'boots' },
  { id: 'ironGreaves', slot: 'feet', nameKey: 'item.base.ironGreaves', ilvl: 5, footprint: { w: 1, h: 2 }, implicit: { armor: 9, maxHp: 8 }, price: 60, icon: 'boots' },
  { id: 'emberTreads', slot: 'feet', nameKey: 'item.base.emberTreads', ilvl: 11, footprint: { w: 1, h: 2 }, implicit: { armor: 12, moveSpeedPct: 6 }, price: 110, icon: 'boots' },
  // belt
  { id: 'hideBelt', slot: 'belt', nameKey: 'item.base.hideBelt', ilvl: 1, footprint: { w: 1, h: 1 }, implicit: { potionHealPct: 6 }, price: 20, icon: 'belt' },
  { id: 'oathbuckle', slot: 'belt', nameKey: 'item.base.oathbuckle', ilvl: 7, footprint: { w: 1, h: 1 }, implicit: { armor: 6, oathGainPct: 6 }, price: 65, icon: 'belt' },
  { id: 'emberSash', slot: 'belt', nameKey: 'item.base.emberSash', ilvl: 12, footprint: { w: 1, h: 1 }, implicit: { oathMax: 18, critChance: 3 }, price: 105, icon: 'belt' },
  // amulet
  { id: 'travelerCharm', slot: 'amulet', nameKey: 'item.base.travelerCharm', ilvl: 2, footprint: { w: 1, h: 1 }, implicit: { oathMax: 12 }, price: 45, icon: 'amulet' },
  { id: 'lastEmberPendant', slot: 'amulet', nameKey: 'item.base.lastEmberPendant', ilvl: 9, footprint: { w: 1, h: 1 }, implicit: { maxHp: 10, oathGainPct: 6 }, price: 95, icon: 'amulet' },
  { id: 'gloamTalisman', slot: 'amulet', nameKey: 'item.base.gloamTalisman', ilvl: 15, footprint: { w: 1, h: 1 }, implicit: { critDamagePct: 15, critChance: 3 }, price: 125, icon: 'amulet' },
  // ring
  { id: 'copperBand', slot: 'ring', nameKey: 'item.base.copperBand', ilvl: 1, footprint: { w: 1, h: 1 }, implicit: { critChance: 2 }, price: 25, icon: 'ring' },
  { id: 'oathkeepersBand', slot: 'ring', nameKey: 'item.base.oathkeepersBand', ilvl: 7, footprint: { w: 1, h: 1 }, implicit: { maxHp: 12, oathGainPct: 5 }, price: 85, icon: 'ring' },
  { id: 'emberSignet', slot: 'ring', nameKey: 'item.base.emberSignet', ilvl: 12, footprint: { w: 1, h: 1 }, implicit: { damagePct: 4, burnDamagePct: 8 }, price: 110, icon: 'ring' },
  // D-23: 9 additional high-level bases (40 total); they reuse the raster icon set via assets aliases.
  { id: 'dawnReaver', slot: 'mainHand', nameKey: 'item.base.dawnReaver', ilvl: 16, footprint: { w: 1, h: 2 }, implicit: { basicDamagePct: 9, critChance: 2 }, price: 170, icon: 'sword' },
  { id: 'gloamfang', slot: 'mainHand', nameKey: 'item.base.gloamfang', ilvl: 18, footprint: { w: 1, h: 2 }, implicit: { skillDamagePct: 10, critDamagePct: 10 }, price: 190, icon: 'sword' },
  { id: 'bulwarkAegis', slot: 'offHand', nameKey: 'item.base.bulwarkAegis', ilvl: 17, footprint: { w: 1, h: 2 }, implicit: { armor: 30, damageReductionPct: 2 }, price: 170, icon: 'shield' },
  { id: 'stormCrown', slot: 'head', nameKey: 'item.base.stormCrown', ilvl: 16, footprint: { w: 1, h: 1 }, implicit: { armor: 10, skillDamagePct: 5 }, price: 150, icon: 'circlet' },
  { id: 'ashenMantle', slot: 'chest', nameKey: 'item.base.ashenMantle', ilvl: 17, footprint: { w: 2, h: 2 }, implicit: { armor: 32, maxHp: 22 }, price: 175, icon: 'chest' },
  { id: 'gamblersWraps', slot: 'hands', nameKey: 'item.base.gamblersWraps', ilvl: 14, footprint: { w: 1, h: 1 }, implicit: { critChance: 4, damagePct: 3 }, price: 120, icon: 'gloves' },
  { id: 'riftstalkersTreads', slot: 'feet', nameKey: 'item.base.riftstalkersTreads', ilvl: 16, footprint: { w: 1, h: 2 }, implicit: { moveSpeedPct: 7, cooldownRatePct: 3 }, price: 140, icon: 'boots' },
  { id: 'cinderheart', slot: 'amulet', nameKey: 'item.base.cinderheart', ilvl: 18, footprint: { w: 1, h: 1 }, implicit: { burnDamagePct: 12, oathGainPct: 8 }, price: 160, icon: 'amulet' },
  { id: 'sovereignSignet', slot: 'ring', nameKey: 'item.base.sovereignSignet', ilvl: 18, footprint: { w: 1, h: 1 }, implicit: { damagePct: 5, critDamagePct: 12 }, price: 150, icon: 'ring' },
];

z.array(baseSchema).parse(ITEM_BASES);

export function baseById(id: string): ItemBaseDef | undefined {
  return ITEM_BASES.find((b) => b.id === id);
}

export function requireBase(id: string): ItemBaseDef {
  const base = baseById(id);
  if (!base) throw new Error(`Unknown item base: ${id}`);
  return base;
}

// ---------------------------------------------------------------------------
// Legendary items (6 examples; each power is wired into the simulation)
// ---------------------------------------------------------------------------

export interface LegendaryDef {
  id: string;
  baseId: string;
  powerId: string;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  fixedStats: Partial<Record<ItemStat, number>>;
  affixCount: number;
}

const legendarySchema = z.object({
  id: z.string().min(1),
  baseId: z.string().min(1),
  powerId: z.string().min(1),
  nameKey: z.string().min(1),
  descKey: z.string().min(1),
  fixedStats: z.record(z.string(), z.number()),
  affixCount: z.number().int().min(0).max(4),
});

export const LEGENDARIES: readonly LegendaryDef[] = [
  {
    id: 'bellwardenRebuke',
    baseId: 'bellMaul',
    powerId: 'bellwardenRebuke',
    nameKey: 'item.legendary.bellwardenRebuke.name',
    descKey: 'item.legendary.bellwardenRebuke.desc',
    fixedStats: { damagePct: 12 },
    affixCount: 3,
  },
  {
    id: 'cinderCirclet',
    baseId: 'cinderCirclet',
    powerId: 'cinderCirclet',
    nameKey: 'item.legendary.cinderCirclet.name',
    descKey: 'item.legendary.cinderCirclet.desc',
    fixedStats: { skillDamagePct: 5, armor: 8 },
    affixCount: 3,
  },
  {
    id: 'oathkeepersBand',
    baseId: 'oathkeepersBand',
    powerId: 'oathkeepersBand',
    nameKey: 'item.legendary.oathkeepersBand.name',
    descKey: 'item.legendary.oathkeepersBand.desc',
    fixedStats: { maxHp: 15, oathGainPct: 6 },
    affixCount: 3,
  },
  {
    id: 'ashenAegis',
    baseId: 'sunKiteShield',
    powerId: 'ashenAegis',
    nameKey: 'item.legendary.ashenAegis.name',
    descKey: 'item.legendary.ashenAegis.desc',
    fixedStats: { armor: 28, damageReductionPct: 2 },
    affixCount: 3,
  },
  {
    id: 'brandbearersGauntlets',
    baseId: 'brandbearersGauntlets',
    powerId: 'brandbearersGauntlets',
    nameKey: 'item.legendary.brandbearersGauntlets.name',
    descKey: 'item.legendary.brandbearersGauntlets.desc',
    fixedStats: { armor: 8, basicDamagePct: 6 },
    affixCount: 3,
  },
  {
    id: 'lastEmberPendant',
    baseId: 'lastEmberPendant',
    powerId: 'lastEmberPendant',
    nameKey: 'item.legendary.lastEmberPendant.name',
    descKey: 'item.legendary.lastEmberPendant.desc',
    fixedStats: { maxHp: 12, oathGainPct: 6 },
    affixCount: 3,
  },
  // D-23: legendary pool expanded 6 → 18; every powerId is wired in computeBuildMods().
  {
    id: 'stormLantern',
    baseId: 'emberLantern',
    powerId: 'stormLantern',
    nameKey: 'item.legendary.stormLantern.name',
    descKey: 'item.legendary.stormLantern.desc',
    fixedStats: { oathMax: 12, oathGainPct: 8 },
    affixCount: 3,
  },
  {
    id: 'gravecallerMaul',
    baseId: 'warMaul',
    powerId: 'gravecallerMaul',
    nameKey: 'item.legendary.gravecallerMaul.name',
    descKey: 'item.legendary.gravecallerMaul.desc',
    fixedStats: { damagePct: 10 },
    affixCount: 3,
  },
  {
    id: 'huntersTalisman',
    baseId: 'gloamTalisman',
    powerId: 'huntersTalisman',
    nameKey: 'item.legendary.huntersTalisman.name',
    descKey: 'item.legendary.huntersTalisman.desc',
    fixedStats: { critChance: 3, critDamagePct: 12 },
    affixCount: 3,
  },
  {
    id: 'windstepBoots',
    baseId: 'scoutBoots',
    powerId: 'windstepBoots',
    nameKey: 'item.legendary.windstepBoots.name',
    descKey: 'item.legendary.windstepBoots.desc',
    fixedStats: { moveSpeedPct: 6 },
    affixCount: 3,
  },
  {
    id: 'ironVowCuirass',
    baseId: 'ironCuirass',
    powerId: 'ironVowCuirass',
    nameKey: 'item.legendary.ironVowCuirass.name',
    descKey: 'item.legendary.ironVowCuirass.desc',
    fixedStats: { armor: 26, maxHp: 24 },
    affixCount: 3,
  },
  {
    id: 'emberheartLocket',
    baseId: 'lastEmberPendant',
    powerId: 'emberheartLocket',
    nameKey: 'item.legendary.emberheartLocket.name',
    descKey: 'item.legendary.emberheartLocket.desc',
    fixedStats: { maxHp: 18, damageReductionPct: 2 },
    affixCount: 3,
  },
  {
    id: 'kindlingWraps',
    baseId: 'leatherGloves',
    powerId: 'kindlingWraps',
    nameKey: 'item.legendary.kindlingWraps.name',
    descKey: 'item.legendary.kindlingWraps.desc',
    fixedStats: { burnDamagePct: 12 },
    affixCount: 3,
  },
  {
    id: 'dawnwardSallet',
    baseId: 'ironSallet',
    powerId: 'dawnwardSallet',
    nameKey: 'item.legendary.dawnwardSallet.name',
    descKey: 'item.legendary.dawnwardSallet.desc',
    fixedStats: { armor: 10, critChance: 2 },
    affixCount: 3,
  },
  {
    id: 'gloamstrideTreads',
    baseId: 'emberTreads',
    powerId: 'gloamstrideTreads',
    nameKey: 'item.legendary.gloamstrideTreads.name',
    descKey: 'item.legendary.gloamstrideTreads.desc',
    fixedStats: { moveSpeedPct: 6, cooldownRatePct: 5 },
    affixCount: 3,
  },
  {
    id: 'thornboundMail',
    baseId: 'paddedHauberk',
    powerId: 'thornboundMail',
    nameKey: 'item.legendary.thornboundMail.name',
    descKey: 'item.legendary.thornboundMail.desc',
    fixedStats: { armor: 24, thornsDamage: 10 },
    affixCount: 3,
  },
  {
    id: 'aegisOfDusk',
    baseId: 'towerShield',
    powerId: 'aegisOfDusk',
    nameKey: 'item.legendary.aegisOfDusk.name',
    descKey: 'item.legendary.aegisOfDusk.desc',
    fixedStats: { armor: 22, damageReductionPct: 2 },
    affixCount: 3,
  },
  {
    id: 'oathbreakersCharm',
    baseId: 'travelerCharm',
    powerId: 'oathbreakersCharm',
    nameKey: 'item.legendary.oathbreakersCharm.name',
    descKey: 'item.legendary.oathbreakersCharm.desc',
    fixedStats: { oathMax: 15, oathGainPct: 7 },
    affixCount: 3,
  },
];

z.array(legendarySchema).parse(LEGENDARIES);

export function legendaryById(id: string): LegendaryDef | undefined {
  return LEGENDARIES.find((l) => l.id === id);
}

// ---------------------------------------------------------------------------
// Rarity metadata & generated rare titles
// ---------------------------------------------------------------------------

export const RARITY_AFFIX_COUNT: Record<Rarity, { min: number; max: number }> = {
  common: { min: 0, max: 0 },
  magic: { min: 1, max: 2 },
  rare: { min: 3, max: 4 },
  legendary: { min: 3, max: 3 },
  set: { min: 2, max: 2 },
};

export const RARITY_PRICE_MULT: Record<Rarity, number> = {
  common: 0.25,
  magic: 0.55,
  rare: 1.1,
  legendary: 2.8,
  set: 3.2,
};

export const RARITY_NAME_KEY: Record<Rarity, LocaleKey> = {
  common: 'rarity.common',
  magic: 'rarity.magic',
  rare: 'rarity.rare',
  legendary: 'rarity.legendary',
  set: 'rarity.set',
};

export const RARE_TITLE_IDS = ['gloam', 'ember', 'oath', 'ashen', 'unbroken', 'bell', 'frost', 'iron'] as const;
export type RareTitleId = (typeof RARE_TITLE_IDS)[number];

export function rareTitleKey(id: RareTitleId): LocaleKey {
  return `item.rareTitle.${id}` as LocaleKey;
}
