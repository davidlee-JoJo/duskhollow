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

// ---------------------------------------------------------------------------
// D-10 — Re-oath cycles (New Game+): cleared Chapter 4 unlocks the next cycle.
// Characters, gear, stash, endings and rift progress carry over; all chapters
// relock and enemies / rewards scale up (max cycle 3).
// ---------------------------------------------------------------------------

export const CYCLE_MAX = 3;

export interface CycleDef {
  cycle: number;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  /** Extra enemy health multiplier from the cycle alone. */
  enemyHpMult: number;
  /** Extra enemy damage multiplier from the cycle alone. */
  enemyDmgMult: number;
  /** Extra gold / XP multiplier from the cycle alone. */
  rewardMult: number;
  /** Extra item level added to dropped loot (capped by the item generator at 30). */
  lootIlvlBonus: number;
}

export const CYCLE_DEFS: Record<number, CycleDef> = {
  1: {
    cycle: 1,
    nameKey: 'cycle.1.name',
    descKey: 'cycle.1.desc',
    enemyHpMult: 1,
    enemyDmgMult: 1,
    rewardMult: 1,
    lootIlvlBonus: 0,
  },
  2: {
    cycle: 2,
    nameKey: 'cycle.2.name',
    descKey: 'cycle.2.desc',
    enemyHpMult: 1.35,
    enemyDmgMult: 1.25,
    rewardMult: 1.25,
    lootIlvlBonus: 1,
  },
  3: {
    cycle: 3,
    nameKey: 'cycle.3.name',
    descKey: 'cycle.3.desc',
    enemyHpMult: 1.8,
    enemyDmgMult: 1.55,
    rewardMult: 1.55,
    lootIlvlBonus: 2,
  },
};

export function clampCycle(raw: unknown): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : 1;
  return Math.max(1, Math.min(CYCLE_MAX, n));
}

export function cycleDef(cycleRaw: number): CycleDef {
  return CYCLE_DEFS[clampCycle(cycleRaw)] ?? CYCLE_DEFS[1]!;
}
