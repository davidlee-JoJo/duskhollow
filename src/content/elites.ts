import type { LocaleKey } from './locales';

/**
 * D-22 (A1) — Elite monsters and their six affixes.
 *
 * A normal (non-boss, non-empty) wave has a 22% chance to promote one enemy to an elite.
 * Rift "elite waves" always include one. Elites are bigger, tougher, hit harder, drop
 * guaranteed rare-or-better loot and extra materials, and carry exactly one affix.
 */
export const ELITE_AFFIX_IDS = ['gloamPool', 'wardOrbit', 'frenzy', 'volatile', 'summon', 'thorns'] as const;
export type EliteAffixId = (typeof ELITE_AFFIX_IDS)[number];

export interface EliteAffixDef {
  id: EliteAffixId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  /** Accent colour for the name bar / aura (also used by the renderer). */
  color: number;
}

export const ELITE_AFFIXES: Record<EliteAffixId, EliteAffixDef> = {
  gloamPool: {
    id: 'gloamPool',
    nameKey: 'elite.affix.gloamPool.name',
    descKey: 'elite.affix.gloamPool.desc',
    color: 0x9b6dff,
  },
  wardOrbit: {
    id: 'wardOrbit',
    nameKey: 'elite.affix.wardOrbit.name',
    descKey: 'elite.affix.wardOrbit.desc',
    color: 0x86d7d2,
  },
  frenzy: {
    id: 'frenzy',
    nameKey: 'elite.affix.frenzy.name',
    descKey: 'elite.affix.frenzy.desc',
    color: 0xff7a5c,
  },
  volatile: {
    id: 'volatile',
    nameKey: 'elite.affix.volatile.name',
    descKey: 'elite.affix.volatile.desc',
    color: 0xffb347,
  },
  summon: {
    id: 'summon',
    nameKey: 'elite.affix.summon.name',
    descKey: 'elite.affix.summon.desc',
    color: 0x7fd18b,
  },
  thorns: {
    id: 'thorns',
    nameKey: 'elite.affix.thorns.name',
    descKey: 'elite.affix.thorns.desc',
    color: 0xe08aa0,
  },
};

export const ELITE_TUNING = {
  /** Chance for a normal proving/chapter wave to contain one elite (15–25% target band). */
  spawnChance: 0.22,
  hpMult: 1.9,
  dmgMult: 1.15,
  radiusMult: 1.12,
  speedMult: 1.05,
  /** Visual sprite/shadow scale multiplier. */
  scaleMult: 1.28,
  xpMult: 2.2,
  goldMult: 2.0,
  /** Chance the guaranteed elite drop is legendary instead of rare. */
  legendaryChance: 0.16,
  /** Gloam pool affix. */
  poolInterval: 6.4,
  poolWarn: 0.8,
  poolDuration: 3.4,
  poolRadius: 1.6,
  poolTickDamage: 6,
  poolTickInterval: 0.6,
  /** Ward orbit affix. */
  wardOrbitCount: 2,
  wardOrbitRadius: 1.15,
  wardOrbitSpeed: 1.6,
  wardOrbitHitRadius: 0.5,
  wardOrbitDamage: 7,
  wardOrbitHitCooldown: 0.85,
  wardDamageReduction: 0.2,
  /** Frenzy affix. */
  frenzyThreshold: 0.5,
  frenzySpeedMult: 1.4,
  frenzyCooldownMult: 0.65,
  frenzyDamageMult: 1.2,
  /** Volatile affix (death explosion). */
  volatileRadius: 1.9,
  volatileDamage: 18,
  /** Summon affix. */
  summonInterval: 8.0,
  summonCount: 2,
  summonMaxAlive: 18,
  /** Thorns affix (retaliatory damage per direct hit). */
  thornsDamage: 5,
  thornsCooldown: 0.35,
} as const;

/** Roll one affix using the simulation RNG (kept generic so tests can pass a stub). */
export function rollEliteAffix(rng: { pick<T>(items: readonly T[]): T }): EliteAffixId {
  return rng.pick(ELITE_AFFIX_IDS);
}

/** D-22 (A3) Ember Streak tuning: chain kills within the window to build a streak. */
export const EMBER_STREAK = {
  window: 2.5,
  maxDisplay: 99,
  tiers: [5, 10, 15] as const,
  healPct: 0.08,
  resourceGain: 15,
  goldAmount: 30,
} as const;

export function emberStreakReward(streak: number): 'heal' | 'resource' | 'gold' | null {
  if (streak === EMBER_STREAK.tiers[0]) return 'heal';
  if (streak === EMBER_STREAK.tiers[1]) return 'resource';
  if (streak >= EMBER_STREAK.tiers[2] && streak % EMBER_STREAK.tiers[2] === 0) return 'gold';
  return null;
}
