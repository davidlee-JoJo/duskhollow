import type { LocaleKey } from './locales';
import type { ItemStat } from './items';

/**
 * D-23 (B) — Item sets: 6 sets × 4 pieces = 24 set items.
 *
 * Set items reuse the existing base roster (and its raster icons), carry rarity `set`,
 * two rolled affixes and a `setId`. Equipping 2 / 4 pieces of the same set activates the
 * corresponding stat bonuses (applied by `statTotalsFromEquipment`).
 */
export const SET_IDS = ['oathforged', 'gloamstalker', 'emberweaver', 'cinderhold', 'bellwarden', 'eclipse'] as const;
export type SetId = (typeof SET_IDS)[number];

export interface SetBonusDef {
  /** Stat bonuses applied while 2 pieces of the set are equipped. */
  two: Partial<Record<ItemStat, number>>;
  /** Stat bonuses applied while 4 pieces of the set are equipped (in addition to 2-piece). */
  four: Partial<Record<ItemStat, number>>;
}

export interface ItemSetDef {
  id: SetId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  twoKey: LocaleKey;
  fourKey: LocaleKey;
  /** Four base ids that make up the set (order = display order). */
  baseIds: readonly [string, string, string, string];
  bonus: SetBonusDef;
  color: number;
}

export const ITEM_SETS: Record<SetId, ItemSetDef> = {
  oathforged: {
    id: 'oathforged',
    nameKey: 'set.oathforged.name',
    descKey: 'set.oathforged.desc',
    twoKey: 'set.oathforged.two',
    fourKey: 'set.oathforged.four',
    baseIds: ['wardenGreathelm', 'ironCuirass', 'ironGrips', 'ironGreaves'],
    bonus: {
      two: { armor: 30, maxHp: 40 },
      four: { damageReductionPct: 4, thornsDamage: 8 },
    },
    color: 0xd0a85c,
  },
  gloamstalker: {
    id: 'gloamstalker',
    nameKey: 'set.gloamstalker.name',
    descKey: 'set.gloamstalker.desc',
    twoKey: 'set.gloamstalker.two',
    fourKey: 'set.gloamstalker.four',
    baseIds: ['cinderCirclet', 'paddedHauberk', 'leatherGloves', 'emberTreads'],
    bonus: {
      two: { critChance: 4, critDamagePct: 15 },
      four: { cooldownRatePct: 8, moveSpeedPct: 5 },
    },
    color: 0x86d7d2,
  },
  emberweaver: {
    id: 'emberweaver',
    nameKey: 'set.emberweaver.name',
    descKey: 'set.emberweaver.desc',
    twoKey: 'set.emberweaver.two',
    fourKey: 'set.emberweaver.four',
    baseIds: ['emberScepter', 'emberLantern', 'cinderCirclet', 'gloamTalisman'],
    bonus: {
      two: { skillDamagePct: 10, burnDamagePct: 15 },
      four: { damagePct: 8, oathMax: 25 },
    },
    color: 0xff9a4a,
  },
  cinderhold: {
    id: 'cinderhold',
    nameKey: 'set.cinderhold.name',
    descKey: 'set.cinderhold.desc',
    twoKey: 'set.cinderhold.two',
    fourKey: 'set.cinderhold.four',
    baseIds: ['towerShield', 'oathplate', 'emberSash', 'ironGreaves'],
    bonus: {
      two: { maxHp: 50, armor: 25 },
      four: { damageReductionPct: 3, potionHealPct: 15 },
    },
    color: 0x9fb4c8,
  },
  bellwarden: {
    id: 'bellwarden',
    nameKey: 'set.bellwarden.name',
    descKey: 'set.bellwarden.desc',
    twoKey: 'set.bellwarden.two',
    fourKey: 'set.bellwarden.four',
    baseIds: ['bellMaul', 'wardenGreathelm', 'oathbuckle', 'lastEmberPendant'],
    bonus: {
      two: { damagePct: 8 },
      four: { basicDamagePct: 12, critChance: 3 },
    },
    color: 0xb59cff,
  },
  eclipse: {
    id: 'eclipse',
    nameKey: 'set.eclipse.name',
    descKey: 'set.eclipse.desc',
    twoKey: 'set.eclipse.two',
    fourKey: 'set.eclipse.four',
    baseIds: ['gloamfang', 'bulwarkAegis', 'stormCrown', 'sovereignSignet'],
    bonus: {
      two: { critDamagePct: 20 },
      four: { skillDamagePct: 10, cooldownRatePct: 6 },
    },
    color: 0xc8b8ff,
  },
};

export const SET_LIST: readonly ItemSetDef[] = SET_IDS.map((id) => ITEM_SETS[id]);

export function setById(id: string | undefined | null): ItemSetDef | undefined {
  if (!id) return undefined;
  return (ITEM_SETS as Record<string, ItemSetDef | undefined>)[id];
}

/** Return the set definition when `baseId` is one of the set's four pieces. */
export function setForPiece(setId: string | undefined | null, baseId: string): ItemSetDef | undefined {
  const def = setById(setId);
  if (!def) return undefined;
  return def.baseIds.includes(baseId) ? def : undefined;
}

/** All 24 set pieces flattened (used by codex / tests / drop validation). */
export const SET_PIECES: readonly { setId: SetId; baseId: string }[] = SET_IDS.flatMap((setId) =>
  ITEM_SETS[setId].baseIds.map((baseId) => ({ setId, baseId })),
);

/** Chance for elite kills to drop a set piece instead of a rare/legendary item. */
export const SET_DROP_CHANCE = 0.18;
