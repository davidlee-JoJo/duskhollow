import type { BuildState } from '../../content/build';
import {
  CHAPTER_CLEAR_REWARD,
  CHAPTER_ZONE_IDS,
  isChapterZoneId,
  type ChapterZoneId,
} from '../../content/chapter';
import { LEVEL_REWARDS, applyXpGain } from '../../content/progression';
import { addItemAuto, type ProfileState } from './inventory';
import { generateItem, type ItemInstance } from './items';
import { Rng } from './math';

// ---------------------------------------------------------------------------
// D-5 — Chapter progress state (persisted additively inside SaveData v4)
// ---------------------------------------------------------------------------

export interface ChapterState {
  /** True once the Bellwarden has been defeated at least once. */
  ch1Cleared: boolean;
  /** Number of Chapter 1 clears (drives replay rewards). */
  ch1Clears: number;
}

export function createDefaultChapterState(): ChapterState {
  return { ch1Cleared: false, ch1Clears: 0 };
}

export function normalizeChapterState(raw: unknown): ChapterState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return createDefaultChapterState();
  const obj = raw as Record<string, unknown>;
  const clears =
    typeof obj.ch1Clears === 'number' && Number.isFinite(obj.ch1Clears)
      ? Math.max(0, Math.floor(obj.ch1Clears))
      : obj.ch1Cleared === true
        ? 1
        : 0;
  return { ch1Cleared: obj.ch1Cleared === true || clears > 0, ch1Clears: clears };
}

/** Chapter 1 zone transitions: Weeping Pines → Sunken Bell Chapel → Bellwarden's Spire → null. */
export function nextChapterZone(zone: string): ChapterZoneId | null {
  if (!isChapterZoneId(zone)) return null;
  const idx = CHAPTER_ZONE_IDS.indexOf(zone);
  return idx >= 0 && idx < CHAPTER_ZONE_IDS.length - 1 ? (CHAPTER_ZONE_IDS[idx + 1] as ChapterZoneId) : null;
}

export function chapterZoneIndex(zone: string): number {
  return isChapterZoneId(zone) ? CHAPTER_ZONE_IDS.indexOf(zone) : -1;
}

// ---------------------------------------------------------------------------
// Chapter 1 settlement (pure; the store applies the result and persists it)
// ---------------------------------------------------------------------------

export interface ChapterReward {
  gold: number;
  xp: number;
  emberDust: number;
  shard: number;
  /** Guaranteed equipment reward; null when the bag was full and it was converted to gold. */
  item: ItemInstance | null;
  /** Extra gold granted when the bag could not accept the reward item. */
  convertedGold: number;
  levelsGained: number;
}

export interface ChapterClearResult {
  build: BuildState;
  profile: ProfileState;
  chapter: ChapterState;
  reward: ChapterReward;
}

/** Deterministic seed for the chapter reward roll (character seed + clear count). */
export function chapterRewardSeed(characterSeed: number, clears: number): number {
  let h = (Math.floor(characterSeed) ^ 0x51ed270b) >>> 0;
  h = Math.imul(h ^ (clears + 0x9e3779b9), 0xc2b2ae35) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

/** Apply the Chapter 1 clear rewards: gold, XP, materials and one guaranteed item. */
export function grantChapterClear(
  build: BuildState,
  profile: ProfileState,
  chapter: ChapterState,
  characterSeed: number,
  rewardMult = 1,
): ChapterClearResult {
  const firstClear = !chapter.ch1Cleared;
  const rewardMultSafe = Math.max(0.1, rewardMult);
  const gold = Math.round(CHAPTER_CLEAR_REWARD.gold * rewardMultSafe);
  const xp = Math.round(CHAPTER_CLEAR_REWARD.xp * rewardMultSafe);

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

  const rng = new Rng(chapterRewardSeed(characterSeed, chapter.ch1Clears));
  const item = generateItem(rng, CHAPTER_CLEAR_REWARD.itemIlvl, {
    rarity: firstClear ? 'rare' : 'magic',
  });
  const inventory = addItemAuto(profile.inventory, item);
  const convertedGold = inventory ? 0 : 100;
  const nextProfile: ProfileState = {
    ...profile,
    gold: profile.gold + gold + convertedGold,
    materials: {
      ...profile.materials,
      emberDust: profile.materials.emberDust + CHAPTER_CLEAR_REWARD.emberDust,
      shard: profile.materials.shard + CHAPTER_CLEAR_REWARD.shard,
    },
    inventory: inventory ?? profile.inventory,
  };
  const nextChapter: ChapterState = {
    ch1Cleared: true,
    ch1Clears: chapter.ch1Clears + 1,
  };

  return {
    build: nextBuild,
    profile: nextProfile,
    chapter: nextChapter,
    reward: {
      gold: gold + convertedGold,
      xp,
      emberDust: CHAPTER_CLEAR_REWARD.emberDust,
      shard: CHAPTER_CLEAR_REWARD.shard,
      item: inventory ? item : null,
      convertedGold,
      levelsGained: lv,
    },
  };
}
