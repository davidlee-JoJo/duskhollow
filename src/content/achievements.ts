import type { LocaleKey } from './locales';

/**
 * D-23 (B) — Achievements & selectable titles.
 * Progress is stored per browser profile (localStorage), independent of save slots.
 */
export const ACHIEVEMENT_IDS = [
  'eliteHunter',
  'eliteSlayer',
  'emberChain',
  'bellBreaker',
  'worldWalker',
  'setCollector',
  'legendKeeper',
  'riftVeteran',
] as const;
export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

export interface AchievementDef {
  id: AchievementId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  /** The unlocked title shown in the HUD / selectable in the pause menu. */
  titleKey: LocaleKey;
}

export const ACHIEVEMENTS: Record<AchievementId, AchievementDef> = {
  eliteHunter: {
    id: 'eliteHunter',
    nameKey: 'achievement.eliteHunter.name',
    descKey: 'achievement.eliteHunter.desc',
    titleKey: 'achievement.eliteHunter.title',
  },
  eliteSlayer: {
    id: 'eliteSlayer',
    nameKey: 'achievement.eliteSlayer.name',
    descKey: 'achievement.eliteSlayer.desc',
    titleKey: 'achievement.eliteSlayer.title',
  },
  emberChain: {
    id: 'emberChain',
    nameKey: 'achievement.emberChain.name',
    descKey: 'achievement.emberChain.desc',
    titleKey: 'achievement.emberChain.title',
  },
  bellBreaker: {
    id: 'bellBreaker',
    nameKey: 'achievement.bellBreaker.name',
    descKey: 'achievement.bellBreaker.desc',
    titleKey: 'achievement.bellBreaker.title',
  },
  worldWalker: {
    id: 'worldWalker',
    nameKey: 'achievement.worldWalker.name',
    descKey: 'achievement.worldWalker.desc',
    titleKey: 'achievement.worldWalker.title',
  },
  setCollector: {
    id: 'setCollector',
    nameKey: 'achievement.setCollector.name',
    descKey: 'achievement.setCollector.desc',
    titleKey: 'achievement.setCollector.title',
  },
  legendKeeper: {
    id: 'legendKeeper',
    nameKey: 'achievement.legendKeeper.name',
    descKey: 'achievement.legendKeeper.desc',
    titleKey: 'achievement.legendKeeper.title',
  },
  riftVeteran: {
    id: 'riftVeteran',
    nameKey: 'achievement.riftVeteran.name',
    descKey: 'achievement.riftVeteran.desc',
    titleKey: 'achievement.riftVeteran.title',
  },
};

export const ACHIEVEMENT_LIST: readonly AchievementDef[] = ACHIEVEMENT_IDS.map((id) => ACHIEVEMENTS[id]);

export function achievementById(id: string | undefined | null): AchievementDef | undefined {
  if (!id) return undefined;
  return (ACHIEVEMENTS as Record<string, AchievementDef | undefined>)[id];
}

/** Pure threshold helper used by the store when elite kills are recorded. */
export function eliteKillAchievementsFor(count: number): AchievementId[] {
  const out: AchievementId[] = [];
  if (count >= 1) out.push('eliteHunter');
  if (count >= 10) out.push('eliteSlayer');
  return out;
}
