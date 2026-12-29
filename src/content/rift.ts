import { z } from 'zod';
import type { LocaleKey } from './locales';
import type { WaveEntry } from './chapter';
import type { BossId, EnemyKind } from '../game/sim/types';

// ---------------------------------------------------------------------------
// D-10 — 暮蝕裂隙 Gloam Rifts (endgame, unlocked after Chapter 4 is cleared)
//
// A rift run is generated deterministically from (character seed, attempt, tier):
//   arena module (one of the re-used chapter arenas) + boss echo + 3–5 affixes +
//   2–3 elite waves + the echo boss. Tiers I–X unlock one after another; clearing
//   a new best tier unlocks the next one. Rewards are item level 24–30 with a
//   guaranteed item and Gloam Residue materials.
//   D-11: expanded to 7 affixes and 9 arena modules (all four chapters' a/b
//   zones plus the Ashen Throne); Gloam Residue can be spent at Orrin's Gloam Forge.
// ---------------------------------------------------------------------------

export const RIFT_TIER_MIN = 1;
export const RIFT_TIER_MAX = 10;

export interface RiftTierDef {
  tier: number;
  /** Enemy health multiplier from the tier alone (cycle and affixes multiply on top). */
  enemyHpMult: number;
  /** Enemy damage multiplier from the tier alone. */
  enemyDmgMult: number;
  /** Gold / XP / material reward multiplier. */
  rewardMult: number;
  /** Number of random affixes rolled for this tier (3–5). */
  affixCount: number;
  /** Elite waves before the echo boss (total waves = eliteWaves + 1 = 3 or 4). */
  eliteWaves: number;
  /** Guaranteed clear reward item level (24–30). */
  itemIlvl: number;
  gold: number;
  xp: number;
  emberDust: number;
  shard: number;
  gloamResidue: number;
  /** Extra gold when the bag is full and the reward item is converted. */
  convertedGold: number;
}

export function clampRiftTier(raw: unknown): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw) : RIFT_TIER_MIN;
  return Math.max(RIFT_TIER_MIN, Math.min(RIFT_TIER_MAX, n));
}

/** Tier scaling table (pure; clamps out-of-range tiers into I–X). */
export function riftTierDef(raw: number): RiftTierDef {
  const tier = clampRiftTier(raw);
  const step = tier - 1;
  const rewardMult = Math.round((1 + 0.14 * step) * 100) / 100;
  return {
    tier,
    enemyHpMult: Math.round((1 + 0.2 * step) * 100) / 100,
    enemyDmgMult: Math.round((1 + 0.11 * step) * 100) / 100,
    rewardMult,
    affixCount: 3 + (tier >= 4 ? 1 : 0) + (tier >= 7 ? 1 : 0),
    eliteWaves: tier >= 5 ? 3 : 2,
    itemIlvl: Math.min(30, 23 + Math.ceil(tier * 0.7)),
    gold: Math.round(320 * rewardMult),
    xp: Math.round(520 * rewardMult),
    emberDust: 10 + Math.floor(step / 2),
    shard: 5 + Math.floor(step / 3),
    gloamResidue: 2 + Math.floor(tier / 2),
    convertedGold: Math.round(220 * rewardMult),
  };
}

export const RIFT_TIERS: readonly number[] = Array.from(
  { length: RIFT_TIER_MAX - RIFT_TIER_MIN + 1 },
  (_, i) => RIFT_TIER_MIN + i,
);

const RIFT_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;

/** Roman numeral label for a rift tier (I–X). */
export function riftTierRoman(raw: number): string {
  return RIFT_ROMAN[clampRiftTier(raw) - 1] ?? 'I';
}

// ---------------------------------------------------------------------------
// Affixes (rolled 3–5 per run; every affix has a real simulation effect)
// ---------------------------------------------------------------------------

export const RIFT_AFFIX_IDS = [
  'gloamRise',
  'bloodless',
  'emberdrought',
  'fragileOath',
  'eclipseOverload',
  'gildedGloam',
  'gloamVeil',
] as const;
export type RiftAffixId = (typeof RIFT_AFFIX_IDS)[number];

export interface RiftAffixDef {
  id: RiftAffixId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  enemyHpMult?: number;
  enemyDmgMult?: number;
  enemySpeedMult?: number;
  playerDmgMult?: number;
  playerTakenMult?: number;
  potionHealMult?: number;
  resourceRegenMult?: number;
  /** Heal this fraction of max HP on every non-boss kill. */
  killHealPct?: number;
  rewardMult?: number;
  lootIlvlBonus?: number;
  itemChanceMult?: number;
  rareChanceBonus?: number;
}

export const RIFT_AFFIXES: Record<RiftAffixId, RiftAffixDef> = {
  gloamRise: {
    id: 'gloamRise',
    nameKey: 'rift.affix.gloamRise.name',
    descKey: 'rift.affix.gloamRise.desc',
    enemyHpMult: 1.18,
    enemySpeedMult: 1.08,
  },
  bloodless: {
    id: 'bloodless',
    nameKey: 'rift.affix.bloodless.name',
    descKey: 'rift.affix.bloodless.desc',
    potionHealMult: 0.5,
    killHealPct: 0.02,
  },
  emberdrought: {
    id: 'emberdrought',
    nameKey: 'rift.affix.emberdrought.name',
    descKey: 'rift.affix.emberdrought.desc',
    resourceRegenMult: 0.5,
    playerDmgMult: 1.2,
  },
  fragileOath: {
    id: 'fragileOath',
    nameKey: 'rift.affix.fragileOath.name',
    descKey: 'rift.affix.fragileOath.desc',
    playerTakenMult: 1.2,
    rewardMult: 1.2,
  },
  eclipseOverload: {
    id: 'eclipseOverload',
    nameKey: 'rift.affix.eclipseOverload.name',
    descKey: 'rift.affix.eclipseOverload.desc',
    enemyDmgMult: 1.15,
    lootIlvlBonus: 1,
    itemChanceMult: 1.25,
    rareChanceBonus: 0.08,
  },
  gildedGloam: {
    id: 'gildedGloam',
    nameKey: 'rift.affix.gildedGloam.name',
    descKey: 'rift.affix.gildedGloam.desc',
    enemyHpMult: 1.15,
    rewardMult: 1.3,
  },
  gloamVeil: {
    id: 'gloamVeil',
    nameKey: 'rift.affix.gloamVeil.name',
    descKey: 'rift.affix.gloamVeil.desc',
    playerTakenMult: 0.85,
    enemyHpMult: 1.25,
  },
};

export const RiftAffixIdSchema = z.enum(RIFT_AFFIX_IDS);

// ---------------------------------------------------------------------------
// Arena modules, boss echoes and enemy pools
// ---------------------------------------------------------------------------

/**
 * Rift arena modules: the nine reused chapter arenas plus the dedicated rift-only
 * modules — D-15 `rift-void` (`maps/map-rift-void.jpg`) and D-20 `rift-tide`,
 * `rift-forge`, `rift-eclipse` (`maps/map-rift-tide.jpg`, …).
 */
export const RIFT_ARENAS = [
  'ch1-a',
  'ch1-b',
  'ch2-a',
  'ch2-b',
  'ch3-a',
  'ch3-b',
  'ch4-a',
  'ch4-b',
  'ch4-boss',
  'rift-void',
  'rift-tide',
  'rift-forge',
  'rift-eclipse',
] as const;
export type RiftArenaId = (typeof RIFT_ARENAS)[number];

/** D-15/D-20: rift-only map plates (chapter arenas keep using `CHAPTER_ZONES[id]`). */
export interface RiftArenaPlate {
  /** Plate id passed to `mapArtUrl()` (loads `art/maps/map-<mapId>.jpg`). */
  mapId: string;
  shade: number;
  shadeColor: number;
}

export const RIFT_ARENA_PLATES: Partial<Record<RiftArenaId, RiftArenaPlate>> = {
  'rift-void': { mapId: 'rift-void', shade: 0.24, shadeColor: 0x0b0818 },
  'rift-tide': { mapId: 'rift-tide', shade: 0.26, shadeColor: 0x07161c },
  'rift-forge': { mapId: 'rift-forge', shade: 0.24, shadeColor: 0x150b08 },
  'rift-eclipse': { mapId: 'rift-eclipse', shade: 0.24, shadeColor: 0x0c0a1c },
};

/** The echo boss is one of the four campaign bosses (scaled by tier/cycle/affixes). */
export const RIFT_BOSS_ECHOES = ['bellwarden', 'curator', 'regent', 'sovereign'] as const satisfies readonly BossId[];
export type RiftBossId = (typeof RIFT_BOSS_ECHOES)[number];

/** Elite chassis for rift waves (all four are treated as elite drops by GameSim). */
export const RIFT_ELITE_POOL: readonly EnemyKind[] = ['knight', 'archivist', 'furnaceKnight', 'eclipseAcolyte'];
/** Supporting enemies mixed into each elite wave. */
export const RIFT_SUPPORT_POOL: readonly EnemyKind[] = [
  'thrall',
  'briarhound',
  'shrike',
  'drowned',
  'slaghusk',
  'hollowSentinel',
];

export interface RiftWave {
  enemies: WaveEntry[];
}

export interface RiftRun {
  tier: number;
  /** Deterministic run seed derived from character seed + attempt + tier. */
  seed: number;
  /** ChapterState.riftClears at generation time (varies runs between clears). */
  attempt: number;
  arenaId: RiftArenaId;
  bossId: RiftBossId;
  affixes: RiftAffixId[];
  /** Elite waves only; the final wave is always the echo boss. */
  waves: RiftWave[];
  itemIlvl: number;
}

const EnemyKindSchema = z.enum([
  'thrall',
  'knight',
  'briarhound',
  'shrike',
  'bellwarden',
  'drowned',
  'archivist',
  'curator',
  'slaghusk',
  'furnaceKnight',
  'regent',
  'hollowSentinel',
  'eclipseAcolyte',
  'sovereign',
]);

export const RiftRunSchema = z.object({
  tier: z.number().int().min(RIFT_TIER_MIN).max(RIFT_TIER_MAX),
  seed: z.number().int().min(0),
  attempt: z.number().int().min(0),
  arenaId: z.enum(RIFT_ARENAS),
  bossId: z.enum(RIFT_BOSS_ECHOES),
  affixes: z.array(RiftAffixIdSchema).min(3).max(5),
  waves: z
    .array(
      z.object({
        enemies: z.array(z.object({ kind: EnemyKindSchema, count: z.number().int().min(1).max(15) })).min(1),
      }),
    )
    .min(2)
    .max(3),
  itemIlvl: z.number().int().min(24).max(30),
});
