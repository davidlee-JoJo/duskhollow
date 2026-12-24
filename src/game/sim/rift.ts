import type { BuildState } from '../../content/build';
import { LEVEL_REWARDS, applyXpGain } from '../../content/progression';
import {
  RIFT_AFFIXES,
  RIFT_AFFIX_IDS,
  RIFT_ARENAS,
  RIFT_BOSS_ECHOES,
  RIFT_ELITE_POOL,
  RIFT_SUPPORT_POOL,
  RIFT_TIER_MAX,
  RIFT_TIER_MIN,
  RiftRunSchema,
  clampRiftTier,
  riftTierDef,
  type RiftAffixId,
  type RiftRun,
  type RiftWave,
} from '../../content/rift';
import type { BossId, EnemyKind } from './types';
import { addItemAuto, type ProfileState } from './inventory';
import { generateItem, type ItemInstance } from './items';
import { Rng } from './math';
import type { ChapterState } from './chapter';

// ---------------------------------------------------------------------------
// D-10 — Gloam Rift run generation (pure) and clear settlement
// ---------------------------------------------------------------------------

/** Rifts unlock once Chapter 4 has been cleared (or a re-oath cycle was started). */
export function isRiftUnlocked(chapter: ChapterState): boolean {
  return chapter.ch4Cleared || chapter.cycle > 1;
}

/** Highest tier selectable right now (0 when rifts are locked). */
export function maxUnlockedRiftTier(chapter: ChapterState): number {
  if (!isRiftUnlocked(chapter)) return 0;
  return Math.min(RIFT_TIER_MAX, Math.max(1, chapter.riftBestTier + 1));
}

export function isRiftTierUnlocked(chapter: ChapterState, tier: number): boolean {
  if (!Number.isInteger(tier) || tier < RIFT_TIER_MIN || tier > RIFT_TIER_MAX) return false;
  return tier <= maxUnlockedRiftTier(chapter);
}

/** True when the tier has been cleared at least once (best tier ≥ tier). */
export function isRiftTierCleared(chapter: ChapterState, tier: number): boolean {
  return chapter.riftBestTier >= tier;
}

/** Deterministic run seed from character seed + attempt counter + tier. */
export function riftSeed(characterSeed: number, attempt: number, tier: number): number {
  let h = (Math.floor(characterSeed) ^ 0x7f4a7c15) >>> 0;
  h = Math.imul(h ^ (Math.max(0, Math.floor(attempt)) + 0x9e3779b9), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (clampRiftTier(tier) + 0xc2b2ae35), 0x27d4eb2f) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

export interface RollRiftOptions {
  characterSeed: number;
  /** ChapterState.riftClears at generation time. */
  attempt: number;
  tier: number;
}

/** Generate a deterministic rift run: arena module, echo boss, affixes and elite waves. */
export function rollRiftRun(opts: RollRiftOptions): RiftRun {
  const tier = clampRiftTier(opts.tier);
  const def = riftTierDef(tier);
  const attempt = Math.max(0, Math.floor(opts.attempt));
  const seed = riftSeed(opts.characterSeed, attempt, tier);
  const rng = new Rng(seed);

  const affixes = rng.shuffle([...RIFT_AFFIX_IDS]).slice(0, def.affixCount) as RiftAffixId[];
  const arenaId = rng.pick([...RIFT_ARENAS]);
  const bossId = rng.pick([...RIFT_BOSS_ECHOES]) as BossId;

  const waves: RiftWave[] = [];
  for (let w = 0; w < def.eliteWaves; w += 1) {
    const eliteCount = 1 + (tier >= 3 ? 1 : 0) + (tier >= 7 ? 1 : 0);
    const supportCount = 3 + Math.min(2, Math.floor(tier / 4));
    const elitePool = rng.shuffle([...RIFT_ELITE_POOL]);
    const firstElite = elitePool[0] as EnemyKind;
    const secondElite = (elitePool[1] ?? firstElite) as EnemyKind;
    const supportPool = rng.shuffle([...RIFT_SUPPORT_POOL]);
    const firstSupport = supportPool[0] as EnemyKind;
    const secondSupport = (supportPool[1] ?? firstSupport) as EnemyKind;

    const e1 = Math.ceil(eliteCount / 2);
    const e2 = eliteCount - e1;
    const s1 = Math.ceil(supportCount / 2);
    const s2 = supportCount - s1;

    const enemies = [{ kind: firstElite, count: e1 }];
    if (e2 > 0) enemies.push({ kind: secondElite, count: e2 });
    enemies.push({ kind: firstSupport, count: s1 });
    if (s2 > 0) enemies.push({ kind: secondSupport, count: s2 });
    waves.push({ enemies });
  }

  const run: RiftRun = {
    tier,
    seed,
    attempt,
    arenaId,
    bossId,
    affixes,
    waves,
    itemIlvl: def.itemIlvl,
  };
  return RiftRunSchema.parse(run);
}

/** Total waves in a rift run: elite waves + the final echo boss wave. */
export function riftTotalWaves(run: RiftRun): number {
  return run.waves.length + 1;
}

/** Aggregated combat / reward modifiers of a rift run (all 1 / 0 for null). */
export interface RiftCombatMods {
  enemyHpMult: number;
  enemyDmgMult: number;
  enemySpeedMult: number;
  playerDmgMult: number;
  playerTakenMult: number;
  potionHealMult: number;
  resourceRegenMult: number;
  killHealPct: number;
  rewardMult: number;
  lootIlvlBonus: number;
  itemChanceMult: number;
  rareChanceBonus: number;
}

export function riftModsFor(run: RiftRun | null | undefined): RiftCombatMods {
  const mods: RiftCombatMods = {
    enemyHpMult: 1,
    enemyDmgMult: 1,
    enemySpeedMult: 1,
    playerDmgMult: 1,
    playerTakenMult: 1,
    potionHealMult: 1,
    resourceRegenMult: 1,
    killHealPct: 0,
    rewardMult: 1,
    lootIlvlBonus: 0,
    itemChanceMult: 1,
    rareChanceBonus: 0,
  };
  if (!run) return mods;
  const tier = riftTierDef(run.tier);
  mods.enemyHpMult *= tier.enemyHpMult;
  mods.enemyDmgMult *= tier.enemyDmgMult;
  mods.rewardMult *= tier.rewardMult;
  for (const id of run.affixes) {
    const affix = RIFT_AFFIXES[id];
    if (!affix) continue;
    mods.enemyHpMult *= affix.enemyHpMult ?? 1;
    mods.enemyDmgMult *= affix.enemyDmgMult ?? 1;
    mods.enemySpeedMult *= affix.enemySpeedMult ?? 1;
    mods.playerDmgMult *= affix.playerDmgMult ?? 1;
    mods.playerTakenMult *= affix.playerTakenMult ?? 1;
    mods.potionHealMult *= affix.potionHealMult ?? 1;
    mods.resourceRegenMult *= affix.resourceRegenMult ?? 1;
    mods.rewardMult *= affix.rewardMult ?? 1;
    mods.itemChanceMult *= affix.itemChanceMult ?? 1;
    mods.killHealPct += affix.killHealPct ?? 0;
    mods.lootIlvlBonus += affix.lootIlvlBonus ?? 0;
    mods.rareChanceBonus += affix.rareChanceBonus ?? 0;
  }
  return mods;
}

// ---------------------------------------------------------------------------
// Rift clear settlement (pure; the store applies the result and persists it)
// ---------------------------------------------------------------------------

export interface RiftReward {
  gold: number;
  xp: number;
  emberDust: number;
  shard: number;
  gloamResidue: number;
  /** Guaranteed equipment reward; null when the bag was full and it was converted to gold. */
  item: ItemInstance | null;
  convertedGold: number;
  levelsGained: number;
}

export interface RiftClearResult {
  build: BuildState;
  profile: ProfileState;
  chapter: ChapterState;
  reward: RiftReward;
  firstClear: boolean;
  bestTier: number;
}

/** Deterministic seed for the rift reward item roll. */
export function riftRewardSeed(run: RiftRun, clears: number): number {
  let h = (run.seed ^ 0x51ed270b) >>> 0;
  h = Math.imul(h ^ (clears + 0x9e3779b9), 0xc2b2ae35) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

/**
 * Apply a rift clear: gold, XP, materials (incl. Gloam Residue) and one guaranteed item
 * (rare on a new best tier, otherwise rolled rarity incl. legendary chance).
 * `rewardMult` folds in difficulty and cycle reward multipliers; `lootIlvlBonus` folds in cycle ilvl bonus.
 */
export function grantRiftClear(
  build: BuildState,
  profile: ProfileState,
  chapter: ChapterState,
  run: RiftRun,
  rewardMult = 1,
  lootIlvlBonus = 0,
): RiftClearResult {
  const def = riftTierDef(run.tier);
  const firstClear = run.tier > chapter.riftBestTier;
  const mult = Math.max(0.1, rewardMult);
  const gold = Math.round(def.gold * mult);
  const xp = Math.round(def.xp * mult);

  const gained = applyXpGain(build.level, build.xp, xp);
  const lv = gained.levelsGained;
  const nextBuild: BuildState = {
    ...build,
    level: gained.level,
    xp: gained.xp,
    skillPoints: build.skillPoints + lv * LEVEL_REWARDS.skillPoints,
    talentPoints: build.talentPoints + lv * LEVEL_REWARDS.talentPoints,
    attributePoints: build.attributePoints + lv * LEVEL_REWARDS.attributePoints,
  };

  const rng = new Rng(riftRewardSeed(run, chapter.riftClears));
  const item = generateItem(rng, Math.min(30, run.itemIlvl + Math.max(0, Math.floor(lootIlvlBonus))), {
    rarity: firstClear ? 'rare' : undefined,
  });
  const inventory = addItemAuto(profile.inventory, item);
  const convertedGold = inventory ? 0 : def.convertedGold;
  const nextProfile: ProfileState = {
    ...profile,
    gold: profile.gold + gold + convertedGold,
    materials: {
      ...profile.materials,
      emberDust: profile.materials.emberDust + def.emberDust,
      shard: profile.materials.shard + def.shard,
      gloamResidue: profile.materials.gloamResidue + def.gloamResidue,
    },
    inventory: inventory ?? profile.inventory,
  };
  const bestTier = Math.max(chapter.riftBestTier, run.tier);
  const nextChapter: ChapterState = {
    ...chapter,
    riftBestTier: bestTier,
    riftClears: chapter.riftClears + 1,
  };

  return {
    build: nextBuild,
    profile: nextProfile,
    chapter: nextChapter,
    firstClear,
    bestTier,
    reward: {
      gold: gold + convertedGold,
      xp,
      emberDust: def.emberDust,
      shard: def.shard,
      gloamResidue: def.gloamResidue,
      item: inventory ? item : null,
      convertedGold,
      levelsGained: lv,
    },
  };
}
