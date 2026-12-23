import { z } from 'zod';
import type { LocaleKey } from './locales';

/** Campaign difficulty tiers (chosen at character creation, stored in the save). */
export const DIFFICULTY_IDS = ['wayfarer', 'oathkeeper', 'gloamTouched'] as const;
export type DifficultyId = (typeof DIFFICULTY_IDS)[number];

export interface DifficultyDef {
  id: DifficultyId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  /** Enemy health multiplier. */
  enemyHpMult: number;
  /** Enemy damage multiplier. */
  enemyDmgMult: number;
  /** XP and gold multiplier. */
  rewardMult: number;
}

export const DIFFICULTY_DEFS: Record<DifficultyId, DifficultyDef> = {
  wayfarer: {
    id: 'wayfarer',
    nameKey: 'difficulty.wayfarer.name',
    descKey: 'difficulty.wayfarer.desc',
    enemyHpMult: 1,
    enemyDmgMult: 1,
    rewardMult: 1,
  },
  oathkeeper: {
    id: 'oathkeeper',
    nameKey: 'difficulty.oathkeeper.name',
    descKey: 'difficulty.oathkeeper.desc',
    enemyHpMult: 1.25,
    enemyDmgMult: 1.25,
    rewardMult: 1.15,
  },
  gloamTouched: {
    id: 'gloamTouched',
    nameKey: 'difficulty.gloamTouched.name',
    descKey: 'difficulty.gloamTouched.desc',
    enemyHpMult: 1.5,
    enemyDmgMult: 1.45,
    rewardMult: 1.35,
  },
};

export const DifficultyIdSchema = z.enum(DIFFICULTY_IDS);

export function isDifficultyId(value: unknown): value is DifficultyId {
  return typeof value === 'string' && (DIFFICULTY_IDS as readonly string[]).includes(value);
}

export function difficultyDef(id: string | null | undefined): DifficultyDef {
  return isDifficultyId(id) ? DIFFICULTY_DEFS[id] : DIFFICULTY_DEFS.wayfarer;
}
