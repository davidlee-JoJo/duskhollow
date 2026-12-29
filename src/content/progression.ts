import { z } from 'zod';
import type { LocaleKey } from './locales';

export const MAX_LEVEL = 30;
/** D-25 (D): paragon levels continue the growth curve after Lv 30. */
export const PARAGON_MAX = 99;

/** D-25 (D): per-paragon-level bonuses applied inside computeBuildMods. */
export const PARAGON_BONUS = {
  damagePct: 0.01,
  maxHpPct: 0.008,
  critChance: 0.001,
  resourceGainPct: 0.005,
} as const;

export const ATTR_IDS = ['might', 'finesse', 'vigor', 'will'] as const;
export type AttrId = (typeof ATTR_IDS)[number];

export const ATTR_DEFS = {
  might: {
    nameKey: 'attr.might.name' as LocaleKey,
    descKey: 'attr.might.desc' as LocaleKey,
    damagePct: 0.02,
  },
  finesse: {
    nameKey: 'attr.finesse.name' as LocaleKey,
    descKey: 'attr.finesse.desc' as LocaleKey,
    critChance: 0.005,
    critDamagePct: 0.01,
  },
  vigor: {
    nameKey: 'attr.vigor.name' as LocaleKey,
    descKey: 'attr.vigor.desc' as LocaleKey,
    maxHpFlat: 4,
    potionHealPct: 0.01,
  },
  will: {
    nameKey: 'attr.will.name' as LocaleKey,
    descKey: 'attr.will.desc' as LocaleKey,
    maxOathfire: 2,
    skillDamagePct: 0.01,
  },
} as const;

/** Rewards granted for every level gained. */
export const LEVEL_REWARDS = {
  skillPoints: 1,
  talentPoints: 1,
  attributePoints: 2,
} as const;

export const AttributesSchema = z.object({
  might: z.number().int().min(0).max(200).default(0),
  finesse: z.number().int().min(0).max(200).default(0),
  vigor: z.number().int().min(0).max(200).default(0),
  will: z.number().int().min(0).max(200).default(0),
});

export function emptyAttributes(): Record<AttrId, number> {
  return { might: 0, finesse: 0, vigor: 0, will: 0 };
}

/** XP required to advance from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return 60 + (lv - 1) * 45;
}

export interface XpGainResult {
  level: number;
  xp: number;
  levelsGained: number;
}

/** Apply an XP gain, rolling over as many levels as earned (capped at MAX_LEVEL). */
export function applyXpGain(level: number, xp: number, amount: number): XpGainResult {
  let lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  let cur = Math.max(0, xp) + Math.max(0, Math.floor(amount));
  let levelsGained = 0;
  while (lv < MAX_LEVEL && cur >= xpToNext(lv)) {
    cur -= xpToNext(lv);
    lv += 1;
    levelsGained += 1;
  }
  if (lv >= MAX_LEVEL) cur = Math.min(cur, xpToNext(MAX_LEVEL));
  return { level: lv, xp: cur, levelsGained };
}

/** XP required to advance from `paragon` to the next paragon level. */
export function paragonXpToNext(paragon: number): number {
  const p = Math.max(0, Math.min(PARAGON_MAX, Math.floor(paragon)));
  return 240 + p * 80;
}

export interface XpParagonResult {
  level: number;
  xp: number;
  paragon: number;
  paragonXp: number;
  levelsGained: number;
  paragonGained: number;
}

/**
 * D-25 (D): XP gain that rolls over into paragon levels once the hero is Lv 30.
 * Any banked `xp` at max level converts into the paragon pool.
 */
export function applyXpGainWithParagon(
  level: number,
  xp: number,
  paragon: number,
  paragonXp: number,
  amount: number,
): XpParagonResult {
  let lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  let cur = Math.max(0, Math.floor(xp));
  let p = Math.max(0, Math.min(PARAGON_MAX, Math.floor(paragon)));
  let pXp = Math.max(0, Math.floor(paragonXp));
  let remaining = Math.max(0, Math.floor(amount));
  let levelsGained = 0;
  let paragonGained = 0;
  while (lv < MAX_LEVEL && cur + remaining >= xpToNext(lv)) {
    remaining -= Math.max(0, xpToNext(lv) - cur);
    cur = 0;
    lv += 1;
    levelsGained += 1;
  }
  cur += remaining;
  if (lv < MAX_LEVEL) {
    return { level: lv, xp: cur, paragon: p, paragonXp: pXp, levelsGained, paragonGained: 0 };
  }
  if (p >= PARAGON_MAX) {
    return { level: lv, xp: 0, paragon: PARAGON_MAX, paragonXp: 0, levelsGained, paragonGained: 0 };
  }
  pXp += cur;
  cur = 0;
  while (p < PARAGON_MAX && pXp >= paragonXpToNext(p)) {
    pXp -= paragonXpToNext(p);
    p += 1;
    paragonGained += 1;
  }
  if (p >= PARAGON_MAX) pXp = 0;
  return { level: lv, xp: 0, paragon: p, paragonXp: pXp, levelsGained, paragonGained };
}

export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let lv = 1; lv < Math.min(MAX_LEVEL, level); lv += 1) total += xpToNext(lv);
  return total;
}

const ENEMY_XP_BASE: Record<string, number> = {
  thrall: 14,
  knight: 38,
  briarhound: 20,
  shrike: 18,
  bellwarden: 160,
  drowned: 26,
  archivist: 44,
  curator: 240,
  slaghusk: 34,
  furnaceKnight: 56,
  regent: 320,
  hollowSentinel: 46,
  eclipseAcolyte: 64,
  sovereign: 420,
};

/** XP dropped by a slain enemy (scales gently with the wave). */
export function enemyXp(kind: string, wave: number): number {
  const base = ENEMY_XP_BASE[kind] ?? 14;
  return Math.round(base * (1 + 0.05 * Math.max(0, wave - 1)));
}
