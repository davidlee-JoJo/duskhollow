import type { BuildState } from '../../content/build';
import {
  CHAPTER_DEFS,
  CHAPTER_IDS,
  CHAPTER_REWARDS,
  chapterIdOfZone,
  isBossZone,
  type ChapterId,
  type ChapterZoneId,
} from '../../content/chapter';
import { LEVEL_REWARDS, applyXpGain } from '../../content/progression';
import { addItemAuto, type ProfileState } from './inventory';
import { generateItem, type ItemInstance } from './items';
import { Rng } from './math';

// ---------------------------------------------------------------------------
// D-5 / D-7 / D-8 — Chapter progress state (persisted additively inside SaveData v4)
// ---------------------------------------------------------------------------

export interface ChapterState {
  /** True once the Bellwarden has been defeated at least once. */
  ch1Cleared: boolean;
  /** Number of Chapter 1 clears (drives replay rewards). */
  ch1Clears: number;
  /** True once the Tidebound Curator has been defeated at least once. */
  ch2Cleared: boolean;
  /** Number of Chapter 2 clears (drives replay rewards). */
  ch2Clears: number;
  /** True once the Molten Regent has been defeated at least once. */
  ch3Cleared: boolean;
  /** Number of Chapter 3 clears (drives replay rewards). */
  ch3Clears: number;
}

export function createDefaultChapterState(): ChapterState {
  return { ch1Cleared: false, ch1Clears: 0, ch2Cleared: false, ch2Clears: 0, ch3Cleared: false, ch3Clears: 0 };
}

function normalizeChapterEntry(cleared: unknown, clears: unknown): { cleared: boolean; clears: number } {
  const n =
    typeof clears === 'number' && Number.isFinite(clears) ? Math.max(0, Math.floor(clears)) : cleared === true ? 1 : 0;
  return { cleared: cleared === true || n > 0, clears: n };
}

export function normalizeChapterState(raw: unknown): ChapterState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return createDefaultChapterState();
  const obj = raw as Record<string, unknown>;
  const ch1 = normalizeChapterEntry(obj.ch1Cleared, obj.ch1Clears);
  const ch2 = normalizeChapterEntry(obj.ch2Cleared, obj.ch2Clears);
  const ch3 = normalizeChapterEntry(obj.ch3Cleared, obj.ch3Clears);
  return {
    ch1Cleared: ch1.cleared,
    ch1Clears: ch1.clears,
    ch2Cleared: ch2.cleared,
    ch2Clears: ch2.clears,
    ch3Cleared: ch3.cleared,
    ch3Clears: ch3.clears,
  };
}

/** True when a chapter has been cleared at least once (reads the per-chapter flags). */
export function isChapterCleared(chapter: ChapterState, chapterId: ChapterId): boolean {
  if (chapterId === 'ch3') return chapter.ch3Cleared;
  return chapterId === 'ch2' ? chapter.ch2Cleared : chapter.ch1Cleared;
}

/** Clears recorded for a chapter (reads `ch1Clears` / `ch2Clears` / `ch3Clears`). */
export function chapterClearCount(chapter: ChapterState, chapterId: ChapterId): number {
  if (chapterId === 'ch3') return chapter.ch3Clears;
  return chapterId === 'ch2' ? chapter.ch2Clears : chapter.ch1Clears;
}

/** True when the chapter's hub gate is unlocked (Chapter 1 is open from the start). */
export function isChapterUnlocked(chapter: ChapterState, chapterId: ChapterId): boolean {
  const requires = CHAPTER_DEFS[chapterId].requires;
  return requires === null || isChapterCleared(chapter, requires);
}

/**
 * Next zone inside the same chapter: a → b → boss → null.
 * Boss zones end through `boss-defeated`, so they never advance through `zone-clear`.
 */
export function nextChapterZone(zone: string): ChapterZoneId | null {
  const chapter = chapterIdOfZone(zone);
  if (!chapter) return null;
  const zones = CHAPTER_DEFS[chapter].zones;
  const idx = zones.indexOf(zone as ChapterZoneId);
  return idx >= 0 && idx < zones.length - 1 ? (zones[idx + 1] as ChapterZoneId) : null;
}

/** Chapter following the given one (ch1 → ch2 → ch3 → null). */
export function nextChapterId(chapter: ChapterId): ChapterId | null {
  const idx = CHAPTER_IDS.indexOf(chapter);
  return idx >= 0 && idx < CHAPTER_IDS.length - 1 ? (CHAPTER_IDS[idx + 1] as ChapterId) : null;
}

/** First zone of the chapter that follows the given boss zone (ch1-boss → ch2-a, ch2-boss → ch3-a, ch3-boss → null). */
export function nextChapterStart(zone: string): ChapterZoneId | null {
  if (!isBossZone(zone)) return null;
  const chapter = chapterIdOfZone(zone);
  if (!chapter) return null;
  const next = nextChapterId(chapter);
  return next ? CHAPTER_DEFS[next].zones[0] : null;
}

/** Position of a zone inside its own chapter (0 = a, 1 = b, 2 = boss; -1 outside chapter zones). */
export function chapterZoneIndex(zone: string): number {
  const chapter = chapterIdOfZone(zone);
  if (!chapter) return -1;
  return CHAPTER_DEFS[chapter].zones.indexOf(zone as ChapterZoneId);
}

// ---------------------------------------------------------------------------
// Chapter settlement (pure; the store applies the result and persists it)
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
  chapterId: ChapterId;
  build: BuildState;
  profile: ProfileState;
  chapter: ChapterState;
  reward: ChapterReward;
}

/** Deterministic seed for the chapter reward roll (character seed + clear count + chapter salt). */
export function chapterRewardSeed(characterSeed: number, clears: number, salt = 0): number {
  let h = (Math.floor(characterSeed) ^ 0x51ed270b) >>> 0;
  h = Math.imul(h ^ (clears + 0x9e3779b9 + salt), 0xc2b2ae35) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}

const CHAPTER_REWARD_SALT: Record<ChapterId, number> = { ch1: 0, ch2: 0x7a1d5b3, ch3: 0x3f9a1c7 };

/** Apply a chapter clear (default Chapter 1): gold, XP, materials and one guaranteed item. */
export function grantChapterClear(
  build: BuildState,
  profile: ProfileState,
  chapter: ChapterState,
  characterSeed: number,
  rewardMult = 1,
  chapterId: ChapterId = 'ch1',
): ChapterClearResult {
  const rewardDef = CHAPTER_REWARDS[chapterId];
  const prevClears = chapterClearCount(chapter, chapterId);
  const firstClear = !isChapterCleared(chapter, chapterId);
  const rewardMultSafe = Math.max(0.1, rewardMult);
  const gold = Math.round(rewardDef.gold * rewardMultSafe);
  const xp = Math.round(rewardDef.xp * rewardMultSafe);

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

  const rng = new Rng(chapterRewardSeed(characterSeed, prevClears, CHAPTER_REWARD_SALT[chapterId]));
  const item = generateItem(rng, rewardDef.itemIlvl, {
    rarity: firstClear ? 'rare' : 'magic',
  });
  const inventory = addItemAuto(profile.inventory, item);
  const convertedGold = inventory ? 0 : rewardDef.convertedGold;
  const nextProfile: ProfileState = {
    ...profile,
    gold: profile.gold + gold + convertedGold,
    materials: {
      ...profile.materials,
      emberDust: profile.materials.emberDust + rewardDef.emberDust,
      shard: profile.materials.shard + rewardDef.shard,
    },
    inventory: inventory ?? profile.inventory,
  };
  const nextChapter: ChapterState =
    chapterId === 'ch3'
      ? { ...chapter, ch3Cleared: true, ch3Clears: prevClears + 1 }
      : chapterId === 'ch2'
        ? { ...chapter, ch2Cleared: true, ch2Clears: prevClears + 1 }
        : { ...chapter, ch1Cleared: true, ch1Clears: prevClears + 1 };

  return {
    chapterId,
    build: nextBuild,
    profile: nextProfile,
    chapter: nextChapter,
    reward: {
      gold: gold + convertedGold,
      xp,
      emberDust: rewardDef.emberDust,
      shard: rewardDef.shard,
      item: inventory ? item : null,
      convertedGold,
      levelsGained: lv,
    },
  };
}
