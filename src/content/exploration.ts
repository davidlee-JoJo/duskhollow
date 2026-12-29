import type { MaterialId } from './items';

/**
 * D-24 (C) — Exploration interactables & chapter bounties.
 * Purely positional data + tuning; GameSim owns the runtime state.
 */
export type ExplorationZoneId = 'ch1-a' | 'ch1-b' | 'ch2-a' | 'ch2-b' | 'ch3-a' | 'ch3-b' | 'ch4-a' | 'ch4-b';

export interface ExplorationZoneDef {
  chapter: 'ch1' | 'ch2' | 'ch3' | 'ch4';
  shrine: boolean;
  spring: boolean;
  cursedChest: boolean;
  breakables: number;
  /** Relative offsets applied to `arena.playerStart` (resolved in GameSim with collision fallback). */
  shrineOffset: { x: number; y: number };
  springOffset: { x: number; y: number };
  cursedOffset: { x: number; y: number };
  breakableOffsets: readonly { x: number; y: number }[];
  breakMaterial: MaterialId;
  breakMaterialAmount: [number, number];
}

export const EXPLORATION_ZONES: Record<ExplorationZoneId, ExplorationZoneDef> = {
  'ch1-a': {
    chapter: 'ch1',
    shrine: true,
    spring: true,
    cursedChest: false,
    breakables: 2,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'emberDust',
    breakMaterialAmount: [1, 2],
  },
  'ch1-b': {
    chapter: 'ch1',
    shrine: true,
    spring: true,
    cursedChest: false,
    breakables: 2,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'emberDust',
    breakMaterialAmount: [1, 2],
  },
  'ch2-a': {
    chapter: 'ch2',
    shrine: false,
    spring: true,
    cursedChest: true,
    breakables: 3,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'emberDust',
    breakMaterialAmount: [1, 2],
  },
  'ch2-b': {
    chapter: 'ch2',
    shrine: false,
    spring: true,
    cursedChest: true,
    breakables: 3,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'emberDust',
    breakMaterialAmount: [1, 2],
  },
  'ch3-a': {
    chapter: 'ch3',
    shrine: true,
    spring: false,
    cursedChest: true,
    breakables: 4,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'shard',
    breakMaterialAmount: [1, 1],
  },
  'ch3-b': {
    chapter: 'ch3',
    shrine: true,
    spring: false,
    cursedChest: true,
    breakables: 4,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'shard',
    breakMaterialAmount: [1, 1],
  },
  'ch4-a': {
    chapter: 'ch4',
    shrine: true,
    spring: true,
    cursedChest: true,
    breakables: 3,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'emberDust',
    breakMaterialAmount: [2, 3],
  },
  'ch4-b': {
    chapter: 'ch4',
    shrine: true,
    spring: true,
    cursedChest: true,
    breakables: 3,
    shrineOffset: { x: 2.6, y: -1.4 },
    springOffset: { x: -2.6, y: -1.4 },
    cursedOffset: { x: 0, y: -3.4 },
    breakableOffsets: [
      { x: -3.4, y: 1.1 },
      { x: 3.4, y: 1.1 },
      { x: -1.5, y: 2.8 },
      { x: 1.5, y: 2.8 },
    ],
    breakMaterial: 'emberDust',
    breakMaterialAmount: [2, 3],
  },
};

export const EXPLORATION = {
  shrineHealPct: 0.3,
  shrineCooldown: 30,
  springHealPct: 0.25,
  springCooldown: 18,
  cursedHpCostPct: 0.1,
  cursedMinHpPct: 0.2,
  cursedGold: [40, 70] as [number, number],
  cursedEmberDust: 3,
  cursedShard: 1,
  cursedLegendaryChance: 0.18,
  cursedSetChance: 0.25,
  breakGold: [8, 18] as [number, number],
  breakReach: 1.75,
} as const;

export function explorationForZone(zoneId: string | null | undefined): ExplorationZoneDef | null {
  if (!zoneId) return null;
  return (EXPLORATION_ZONES as Record<string, ExplorationZoneDef | undefined>)[zoneId] ?? null;
}
