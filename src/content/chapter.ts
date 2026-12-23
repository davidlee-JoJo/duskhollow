import type { LocaleKey } from './locales';
import type { EnemyKind } from '../game/sim/types';

// ---------------------------------------------------------------------------
// D-5 — Chapter 1: Weeping Pines → Sunken Bell Chapel → The Bellwarden
// Data-only definitions (zones, encounters, boss tuning, clear rewards).
// ---------------------------------------------------------------------------

export const CHAPTER_ZONE_IDS = ['ch1-a', 'ch1-b', 'ch1-boss'] as const;
export type ChapterZoneId = (typeof CHAPTER_ZONE_IDS)[number];

export interface ChapterZoneDef {
  id: ChapterZoneId;
  /** Short zone title shown in the HUD and settlement dialog. */
  nameKey: LocaleKey;
  subKey: LocaleKey;
  /** Objective line under the zone title. */
  objectiveKey: LocaleKey;
  /** Backdrop plate id (`mapArtUrl(id)`) or null for the procedural arena plate. */
  mapId: 'ch1-a' | 'ch1-b' | 'ch1-boss' | null;
  /** Shade colour; when set it also overrides the dark overlay colour (e.g. cold chapel blue). */
  shadeColor?: number;
  /** Darkening overlay alpha placed over the backdrop plate for actor readability. */
  shade: number;
  /** Shade colour used over the procedural arena plate when `mapId` is null. */
  tint: number | null;
}

export const CHAPTER_ZONES: Record<ChapterZoneId, ChapterZoneDef> = {
  'ch1-a': {
    id: 'ch1-a',
    nameKey: 'zone.ch1-a.name',
    subKey: 'zone.ch1-a.sub',
    objectiveKey: 'zone.ch1-a.objective',
    mapId: 'ch1-a',
    shade: 0.34,
    tint: null,
  },
  'ch1-b': {
    id: 'ch1-b',
    nameKey: 'zone.ch1-b.name',
    subKey: 'zone.ch1-b.sub',
    objectiveKey: 'zone.ch1-b.objective',
    // MAP_CH1_B failed QA for direct play (black corners, divided by pillars/benches), so it is
    // only used as a heavily shaded mood backdrop (cold blue-black) instead of a readable floor.
    mapId: 'ch1-b',
    shade: 0.44,
    tint: 0x0b1220,
    shadeColor: 0x0a1220,
  },
  'ch1-boss': {
    id: 'ch1-boss',
    nameKey: 'zone.ch1-boss.name',
    subKey: 'zone.ch1-boss.sub',
    objectiveKey: 'zone.ch1-boss.objective',
    mapId: 'ch1-boss',
    shade: 0.3,
    tint: null,
  },
};

export const CHAPTER_ZONE_ORDER: readonly ChapterZoneId[] = CHAPTER_ZONE_IDS;

export function isChapterZoneId(zone: string): zone is ChapterZoneId {
  return (CHAPTER_ZONE_IDS as readonly string[]).includes(zone);
}

// ---------------------------------------------------------------------------
// Encounters (per-zone wave tables; the proving ground keeps its endless waves)
// ---------------------------------------------------------------------------

export interface WaveEntry {
  kind: EnemyKind;
  count: number;
}

export interface EncounterWave {
  enemies: WaveEntry[];
}

export const CHAPTER_ENCOUNTERS: Record<ChapterZoneId, readonly EncounterWave[]> = {
  'ch1-a': [
    { enemies: [{ kind: 'thrall', count: 4 }, { kind: 'briarhound', count: 2 }] },
    { enemies: [{ kind: 'thrall', count: 3 }, { kind: 'briarhound', count: 3 }, { kind: 'shrike', count: 2 }] },
    {
      enemies: [
        { kind: 'thrall', count: 4 },
        { kind: 'briarhound', count: 3 },
        { kind: 'shrike', count: 3 },
        { kind: 'knight', count: 1 },
      ],
    },
  ],
  'ch1-b': [
    { enemies: [{ kind: 'shrike', count: 4 }, { kind: 'briarhound', count: 2 }] },
    { enemies: [{ kind: 'thrall', count: 4 }, { kind: 'knight', count: 2 }] },
    { enemies: [{ kind: 'shrike', count: 4 }, { kind: 'briarhound', count: 3 }, { kind: 'knight', count: 2 }] },
  ],
  // The boss zone spawns the Bellwarden instead of a wave roster.
  'ch1-boss': [{ enemies: [{ kind: 'bellwarden', count: 1 }] }],
};

/** How long to wait between waves inside a chapter zone. */
export const CHAPTER_INTERMISSION = 2.2;

// ---------------------------------------------------------------------------
// The Bellwarden (3 phases)
// ---------------------------------------------------------------------------

export const BELLWARDEN = {
  nameKey: 'boss.bellwarden.name' as LocaleKey,
  titleKey: 'boss.bellwarden.title' as LocaleKey,
  /** Relative spawn position inside the boss arena. */
  spawnPos: { x: 16, y: 8.6 },
  /** HP fraction thresholds: above 0.66 = phase 1, above 0.33 = phase 2, else phase 3. */
  phaseThresholds: [0.66, 0.33] as const,
  speed: [1.8, 2.15, 2.65] as const,
  attackCooldown: [2.3, 1.8, 1.4] as const,
  /** Pause after a phase transition where the boss reels and cannot start a new attack. */
  phaseShift: 1.05,
  phaseHpPct: [1, 0.66, 0.33] as const,
  slam: { radius: 2.3, windup: 1.0, damage: 24, recover: 0.72, knockback: 1.3 },
  volley: { radius: 1.9, count: 3, spread: 1.9, windup: 1.05, damage: 20, recover: 0.82, knockback: 0.9 },
  nova: { radius: 4.15, windup: 1.3, damage: 28, recover: 0.95, knockback: 1.7 },
  /** Arena bell interference: from phase 2 the chapel bells toll at fixed points. */
  hazards: {
    radius: 1.6,
    damage: 12,
    warn: 0.9,
    interval: [0, 5.6, 4.1] as const,
    points: [
      { x: 9.2, y: 10.2 },
      { x: 22.8, y: 10.2 },
      { x: 16, y: 15.6 },
    ],
  },
  /** Phase 3 reinforcement wave (spawned once when the final phase begins). */
  p3Adds: [{ kind: 'shrike' as EnemyKind, count: 2 }],
} as const;

/** Chapter clear settlement rewards (granted once per clear by the store). */
export const CHAPTER_CLEAR_REWARD = {
  gold: 150,
  xp: 260,
  emberDust: 6,
  shard: 2,
  /** Item level of the guaranteed clear reward (rare on first clear, magic on replays). */
  itemIlvl: 8,
} as const;

export const CHAPTER_IDS = ['ch1'] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];
