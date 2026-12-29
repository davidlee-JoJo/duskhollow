import { z } from 'zod';
import type { ChapterId } from './chapter';
import type { LocaleKey } from './locales';

export type QuestEventKind =
  | 'kill'
  | 'wave'
  | 'chest'
  | 'equip'
  | 'enterZone'
  | 'bossKill'
  | 'talk'
  | 'shrine'
  | 'spring'
  | 'cursedChest'
  | 'breakable';

export interface QuestDef {
  id: string;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  event: QuestEventKind;
  target: number;
  /**
   * Optional detail filter: the event only counts when its `detail` argument matches
   * (e.g. enemy kind for kill/bossKill, zone id for enterZone, NPC id for talk).
   * Quests without `match` count every event of their kind.
   */
  match?: string;
  /** Quest id that must be completed before this one becomes active. */
  prereq?: string;
  reward: {
    gold?: number;
    xp?: number;
    emberDust?: number;
    shard?: number;
  };
}

/** Quests whose ids start with `q.<chapter>.` belong to that chapter (the HUD tracks them per chapter context). */
export const CHAPTER_QUEST_PREFIX = 'q.ch1.';
export const CHAPTER_QUEST_PREFIXES: Record<ChapterId, string> = {
  ch1: 'q.ch1.',
  ch2: 'q.ch2.',
  ch3: 'q.ch3.',
  ch4: 'q.ch4.',
};

/** P2C quest skeleton for the proving ground (Chapter 1 main chain plugs into the same shape in P2D). */
export const QUESTS: readonly QuestDef[] = [
  {
    id: 'q.firstBlood',
    nameKey: 'quest.firstBlood.name',
    descKey: 'quest.firstBlood.desc',
    event: 'kill',
    target: 8,
    reward: { gold: 25, xp: 30 },
  },
  {
    id: 'q.dustToDust',
    nameKey: 'quest.dustToDust.name',
    descKey: 'quest.dustToDust.desc',
    event: 'kill',
    target: 25,
    prereq: 'q.firstBlood',
    reward: { gold: 45, xp: 70, emberDust: 2 },
  },
  {
    id: 'q.ironClad',
    nameKey: 'quest.ironClad.name',
    descKey: 'quest.ironClad.desc',
    event: 'equip',
    target: 1,
    reward: { gold: 15, xp: 25, emberDust: 1 },
  },
  {
    id: 'q.emberTrial',
    nameKey: 'quest.emberTrial.name',
    descKey: 'quest.emberTrial.desc',
    event: 'chest',
    target: 1,
    reward: { gold: 20, xp: 20 },
  },
  {
    id: 'q.holdTheLine',
    nameKey: 'quest.holdTheLine.name',
    descKey: 'quest.holdTheLine.desc',
    event: 'wave',
    target: 3,
    prereq: 'q.firstBlood',
    reward: { gold: 60, xp: 90, shard: 1 },
  },
  // ---- D-5: Chapter 1 main chain (Weeping Pines → Sunken Bell Chapel → The Bellwarden) ----
  {
    id: 'q.ch1.enter',
    nameKey: 'quest.ch1Enter.name',
    descKey: 'quest.ch1Enter.desc',
    event: 'enterZone',
    match: 'ch1-a',
    target: 1,
    reward: { gold: 30, xp: 40 },
  },
  {
    id: 'q.ch1.briar',
    nameKey: 'quest.ch1Briar.name',
    descKey: 'quest.ch1Briar.desc',
    event: 'kill',
    match: 'briarhound',
    target: 3,
    prereq: 'q.ch1.enter',
    reward: { gold: 35, xp: 50, emberDust: 1 },
  },
  {
    id: 'q.ch1.chapel',
    nameKey: 'quest.ch1Chapel.name',
    descKey: 'quest.ch1Chapel.desc',
    event: 'enterZone',
    match: 'ch1-b',
    target: 1,
    prereq: 'q.ch1.enter',
    reward: { gold: 40, xp: 60 },
  },
  {
    id: 'q.ch1.bellwarden',
    nameKey: 'quest.ch1Bellwarden.name',
    descKey: 'quest.ch1Bellwarden.desc',
    event: 'bossKill',
    match: 'bellwarden',
    target: 1,
    prereq: 'q.ch1.chapel',
    reward: { gold: 120, xp: 180, shard: 1 },
  },
  // ---- D-7: Chapter 2 main chain (Misttide Marsh → The Drowned Archive → The Tidebound Curator) ----
  {
    id: 'q.ch2.enter',
    nameKey: 'quest.ch2Enter.name',
    descKey: 'quest.ch2Enter.desc',
    event: 'enterZone',
    match: 'ch2-a',
    target: 1,
    reward: { gold: 50, xp: 80 },
  },
  {
    id: 'q.ch2.drowned',
    nameKey: 'quest.ch2Drowned.name',
    descKey: 'quest.ch2Drowned.desc',
    event: 'kill',
    match: 'drowned',
    target: 4,
    prereq: 'q.ch2.enter',
    reward: { gold: 60, xp: 95, emberDust: 1 },
  },
  {
    id: 'q.ch2.archive',
    nameKey: 'quest.ch2Archive.name',
    descKey: 'quest.ch2Archive.desc',
    event: 'enterZone',
    match: 'ch2-b',
    target: 1,
    prereq: 'q.ch2.enter',
    reward: { gold: 70, xp: 110 },
  },
  {
    id: 'q.ch2.curator',
    nameKey: 'quest.ch2Curator.name',
    descKey: 'quest.ch2Curator.desc',
    event: 'bossKill',
    match: 'curator',
    target: 1,
    prereq: 'q.ch2.archive',
    reward: { gold: 200, xp: 320, shard: 2 },
  },
  // ---- D-8: Chapter 3 main chain (Cindervein Mines → Undermount Forge → The Molten Regent) ----
  {
    id: 'q.ch3.enter',
    nameKey: 'quest.ch3Enter.name',
    descKey: 'quest.ch3Enter.desc',
    event: 'enterZone',
    match: 'ch3-a',
    target: 1,
    reward: { gold: 70, xp: 120 },
  },
  {
    id: 'q.ch3.slag',
    nameKey: 'quest.ch3Slag.name',
    descKey: 'quest.ch3Slag.desc',
    event: 'kill',
    match: 'slaghusk',
    target: 4,
    prereq: 'q.ch3.enter',
    reward: { gold: 80, xp: 140, emberDust: 1 },
  },
  {
    id: 'q.ch3.forge',
    nameKey: 'quest.ch3Forge.name',
    descKey: 'quest.ch3Forge.desc',
    event: 'enterZone',
    match: 'ch3-b',
    target: 1,
    prereq: 'q.ch3.enter',
    reward: { gold: 90, xp: 160 },
  },
  {
    id: 'q.ch3.regent',
    nameKey: 'quest.ch3Regent.name',
    descKey: 'quest.ch3Regent.desc',
    event: 'bossKill',
    match: 'regent',
    target: 1,
    prereq: 'q.ch3.forge',
    reward: { gold: 260, xp: 420, shard: 2 },
  },
  // ---- D-9: Chapter 4 main chain (Silent Causeway → Hollow Cathedral → The Hollow Sovereign) ----
  {
    id: 'q.ch4.enter',
    nameKey: 'quest.ch4Enter.name',
    descKey: 'quest.ch4Enter.desc',
    event: 'enterZone',
    match: 'ch4-a',
    target: 1,
    reward: { gold: 90, xp: 160 },
  },
  {
    id: 'q.ch4.sentinel',
    nameKey: 'quest.ch4Sentinel.name',
    descKey: 'quest.ch4Sentinel.desc',
    event: 'kill',
    match: 'hollowSentinel',
    target: 4,
    prereq: 'q.ch4.enter',
    reward: { gold: 100, xp: 180, emberDust: 2 },
  },
  {
    id: 'q.ch4.cathedral',
    nameKey: 'quest.ch4Cathedral.name',
    descKey: 'quest.ch4Cathedral.desc',
    event: 'enterZone',
    match: 'ch4-b',
    target: 1,
    prereq: 'q.ch4.enter',
    reward: { gold: 110, xp: 200 },
  },
  {
    id: 'q.ch4.sovereign',
    nameKey: 'quest.ch4Sovereign.name',
    descKey: 'quest.ch4Sovereign.desc',
    event: 'bossKill',
    match: 'sovereign',
    target: 1,
    prereq: 'q.ch4.cathedral',
    reward: { gold: 320, xp: 560, shard: 3 },
  },
  // ---- D-24 (C): NPC talk quests (hub conversation chain) ----
  {
    id: 'q.talk.mara',
    nameKey: 'quest.talkMara.name',
    descKey: 'quest.talkMara.desc',
    event: 'talk',
    match: 'mara',
    target: 1,
    reward: { gold: 20, xp: 25 },
  },
  {
    id: 'q.talk.orrin',
    nameKey: 'quest.talkOrrin.name',
    descKey: 'quest.talkOrrin.desc',
    event: 'talk',
    match: 'orrin',
    target: 1,
    prereq: 'q.talk.mara',
    reward: { gold: 20, xp: 25 },
  },
  {
    id: 'q.talk.oldPell',
    nameKey: 'quest.talkOldPell.name',
    descKey: 'quest.talkOldPell.desc',
    event: 'talk',
    match: 'oldPell',
    target: 1,
    prereq: 'q.talk.orrin',
    reward: { gold: 20, xp: 25 },
  },
  {
    id: 'q.talk.elowen',
    nameKey: 'quest.talkElowen.name',
    descKey: 'quest.talkElowen.desc',
    event: 'talk',
    match: 'elowen',
    target: 1,
    prereq: 'q.talk.oldPell',
    reward: { gold: 25, xp: 30 },
  },
];

const questDefSchema = z.object({
  id: z.string().min(1),
  nameKey: z.string().min(1),
  descKey: z.string().min(1),
  event: z.enum(['kill', 'wave', 'chest', 'equip', 'enterZone', 'bossKill', 'talk', 'shrine', 'spring', 'cursedChest', 'breakable']),
  target: z.number().int().min(1),
  match: z.string().min(1).optional(),
  prereq: z.string().optional(),
  reward: z.object({
    gold: z.number().int().min(0).optional(),
    xp: z.number().int().min(0).optional(),
    emberDust: z.number().int().min(0).optional(),
    shard: z.number().int().min(0).optional(),
  }),
});

z.array(questDefSchema)
  .min(1)
  .refine((list) => new Set(list.map((q) => q.id)).size === list.length, 'duplicate quest ids')
  .refine(
    (list) => {
      const ids = new Set(list.map((q) => q.id));
      return list.every((q) => !q.prereq || ids.has(q.prereq));
    },
    'quest prereq must reference an existing quest',
  )
  .parse(QUESTS);

export function questById(id: string): QuestDef | undefined {
  return QUESTS.find((q) => q.id === id);
}

/** Chapter a main-chain quest belongs to (`q.ch1.*` / `q.ch2.*` / `q.ch3.*` / `q.ch4.*`), or null for proving-ground quests. */
export function questChapterId(quest: QuestDef): ChapterId | null {
  if (quest.id.startsWith(CHAPTER_QUEST_PREFIXES.ch1)) return 'ch1';
  if (quest.id.startsWith(CHAPTER_QUEST_PREFIXES.ch2)) return 'ch2';
  if (quest.id.startsWith(CHAPTER_QUEST_PREFIXES.ch3)) return 'ch3';
  if (quest.id.startsWith(CHAPTER_QUEST_PREFIXES.ch4)) return 'ch4';
  return null;
}

/** True for main-chain chapter quests (`q.ch1.*` / `q.ch2.*` / `q.ch3.*`). */
export function isChapterQuest(quest: QuestDef): boolean {
  return questChapterId(quest) !== null;
}
