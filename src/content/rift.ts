import { z } from 'zod';
import type { LocaleKey } from './locales';
import type { WaveEntry } from './chapter';
import type { ItemSlotKind } from './items';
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
/** D-25 (D): Rift 2.0 extends the ladder from X to XV. */
export const RIFT_TIER_MAX = 15;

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

/** Tier scaling table (pure; clamps out-of-range tiers into I–XV). */
export function riftTierDef(raw: number): RiftTierDef {
  const tier = clampRiftTier(raw);
  const step = tier - 1;
  const rewardMult = Math.round((1 + 0.14 * step) * 100) / 100;
  return {
    tier,
    enemyHpMult: Math.round((1 + 0.2 * step) * 100) / 100,
    enemyDmgMult: Math.round((1 + 0.11 * step) * 100) / 100,
    rewardMult,
    affixCount: 3 + (tier >= 4 ? 1 : 0) + (tier >= 7 ? 1 : 0) + (tier >= 11 ? 1 : 0),
    eliteWaves: tier >= 11 ? 4 : tier >= 5 ? 3 : 2,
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

const RIFT_ROMAN = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
] as const;

/** Roman numeral label for a rift tier (I–XV). */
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
  // D-25 (D): Rift 2.0 adds five high-risk / high-reward affixes (pool 7 → 12).
  'stormSurge',
  'brittleStone',
  'gloamFrenzy',
  'hollowEcho',
  'ashenWeight',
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
  stormSurge: {
    id: 'stormSurge',
    nameKey: 'rift.affix.stormSurge.name',
    descKey: 'rift.affix.stormSurge.desc',
    enemySpeedMult: 1.18,
    enemyDmgMult: 1.08,
    rewardMult: 1.25,
    itemChanceMult: 1.15,
  },
  brittleStone: {
    id: 'brittleStone',
    nameKey: 'rift.affix.brittleStone.name',
    descKey: 'rift.affix.brittleStone.desc',
    enemyHpMult: 1.3,
    playerDmgMult: 1.25,
  },
  gloamFrenzy: {
    id: 'gloamFrenzy',
    nameKey: 'rift.affix.gloamFrenzy.name',
    descKey: 'rift.affix.gloamFrenzy.desc',
    enemySpeedMult: 1.12,
    killHealPct: 0.03,
    rareChanceBonus: 0.06,
  },
  hollowEcho: {
    id: 'hollowEcho',
    nameKey: 'rift.affix.hollowEcho.name',
    descKey: 'rift.affix.hollowEcho.desc',
    enemyHpMult: 1.2,
    lootIlvlBonus: 1,
    itemChanceMult: 1.2,
    rareChanceBonus: 0.1,
  },
  ashenWeight: {
    id: 'ashenWeight',
    nameKey: 'rift.affix.ashenWeight.name',
    descKey: 'rift.affix.ashenWeight.desc',
    potionHealMult: 0.6,
    resourceRegenMult: 0.75,
    rewardMult: 1.35,
  },
};

export const RiftAffixIdSchema = z.enum(RIFT_AFFIX_IDS);

// ---------------------------------------------------------------------------
// D-25 (D) — Rift 2.0: stability / deepen choice (risk-reward depth stacks)
// ---------------------------------------------------------------------------

export const RIFT_DEPTH = {
  /** Enemy health / damage added per depth stack. */
  hpPerStack: 0.12,
  dmgPerStack: 0.1,
  /** Boss-clear reward bonus per stack (1 + 0.18 × depth). */
  rewardPerStack: 0.18,
  /** +1 guaranteed loot ilvl every 2 stacks. */
  ilvlPerStacks: 2,
  itemChancePerStack: 0.1,
  rareChancePerStack: 0.05,
  /** Banking (extracting) pays this fraction of the base reward per stack. */
  extractBase: 0.45,
  extractPerStack: 0.18,
  maxDepth: 12,
} as const;

export interface RiftDepthMods {
  enemyHpMult: number;
  enemyDmgMult: number;
  rewardMult: number;
  lootIlvlBonus: number;
  itemChanceMult: number;
  rareChanceBonus: number;
}

export function clampRiftDepth(raw: unknown): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : 0;
  return Math.max(0, Math.min(RIFT_DEPTH.maxDepth, n));
}

/** Aggregated depth-stack modifiers (all neutral at depth 0). */
export function riftDepthMods(raw: number): RiftDepthMods {
  const depth = clampRiftDepth(raw);
  return {
    enemyHpMult: Math.round((1 + RIFT_DEPTH.hpPerStack * depth) * 100) / 100,
    enemyDmgMult: Math.round((1 + RIFT_DEPTH.dmgPerStack * depth) * 100) / 100,
    rewardMult: Math.round((1 + RIFT_DEPTH.rewardPerStack * depth) * 100) / 100,
    lootIlvlBonus: Math.floor(depth / RIFT_DEPTH.ilvlPerStacks),
    itemChanceMult: Math.round((1 + RIFT_DEPTH.itemChancePerStack * depth) * 100) / 100,
    rareChanceBonus: Math.round(RIFT_DEPTH.rareChancePerStack * depth * 100) / 100,
  };
}

/** Reward multiplier when the hero banks / extracts instead of facing the echo boss. */
export function riftExtractRewardMult(raw: number): number {
  const depth = clampRiftDepth(raw);
  return Math.round((RIFT_DEPTH.extractBase + RIFT_DEPTH.extractPerStack * depth) * 100) / 100;
}

// ---------------------------------------------------------------------------
// D-25 (D) — Oath stones (誓約石): choose one before entering to steer rewards
// ---------------------------------------------------------------------------

export const RIFT_OATH_STONE_IDS = ['ember', 'blade', 'aegis', 'sage', 'gloam'] as const;
export type RiftOathStoneId = (typeof RIFT_OATH_STONE_IDS)[number];

export interface RiftOathStoneDef {
  id: RiftOathStoneId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  goldMult?: number;
  xpMult?: number;
  emberDustMult?: number;
  shardMult?: number;
  residueMult?: number;
  /** Forces the guaranteed reward item into this equipment slot kind. */
  slot?: ItemSlotKind;
  /** Extra legendary chance for the guaranteed reward item (0–1). */
  legendaryChance?: number;
}

export const RIFT_OATH_STONES: Record<RiftOathStoneId, RiftOathStoneDef> = {
  ember: {
    id: 'ember',
    nameKey: 'rift.oath.ember.name',
    descKey: 'rift.oath.ember.desc',
    emberDustMult: 1.5,
    goldMult: 1.15,
  },
  blade: {
    id: 'blade',
    nameKey: 'rift.oath.blade.name',
    descKey: 'rift.oath.blade.desc',
    slot: 'mainHand',
    legendaryChance: 0.1,
  },
  aegis: {
    id: 'aegis',
    nameKey: 'rift.oath.aegis.name',
    descKey: 'rift.oath.aegis.desc',
    slot: 'chest',
    legendaryChance: 0.1,
  },
  sage: {
    id: 'sage',
    nameKey: 'rift.oath.sage.name',
    descKey: 'rift.oath.sage.desc',
    xpMult: 1.35,
    shardMult: 1.5,
  },
  gloam: {
    id: 'gloam',
    nameKey: 'rift.oath.gloam.name',
    descKey: 'rift.oath.gloam.desc',
    residueMult: 2,
    legendaryChance: 0.18,
  },
};

export function isRiftOathStoneId(raw: unknown): raw is RiftOathStoneId {
  return typeof raw === 'string' && (RIFT_OATH_STONE_IDS as readonly string[]).includes(raw);
}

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
  /** D-25 (D): chosen oath stone (null / missing = no oath). */
  oathStone?: RiftOathStoneId | null;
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
  affixes: z.array(RiftAffixIdSchema).min(3).max(6),
  waves: z
    .array(
      z.object({
        enemies: z.array(z.object({ kind: EnemyKindSchema, count: z.number().int().min(1).max(15) })).min(1),
      }),
    )
    .min(2)
    .max(4),
  itemIlvl: z.number().int().min(24).max(30),
  oathStone: z.enum(RIFT_OATH_STONE_IDS).nullable().optional(),
});
