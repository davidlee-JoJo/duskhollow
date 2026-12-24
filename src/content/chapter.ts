import type { LocaleKey } from './locales';
import type { Vec2 } from '../game/sim/math';
import type { BossAttackKind, BossHazardKind, BossId, EnemyKind } from '../game/sim/types';

// ---------------------------------------------------------------------------
// D-5 / D-7 / D-8 / D-9 — Campaign chapters (data only):
//   Chapter 1: Weeping Pines → Sunken Bell Chapel → The Bellwarden
//   Chapter 2: Misttide Marsh → The Drowned Archive → The Tidebound Curator
//   Chapter 3: Cindervein Mines → Undermount Forge → The Molten Regent
//   Chapter 4: Silent Causeway → Hollow Cathedral → The Hollow Sovereign (three endings)
// Zones, encounters, boss tuning and clear rewards are all defined here so the
// simulation / UI stay data-driven.
// ---------------------------------------------------------------------------

export const CHAPTER_IDS = ['ch1', 'ch2', 'ch3', 'ch4'] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

export const CHAPTER_ZONE_IDS = [
  'ch1-a',
  'ch1-b',
  'ch1-boss',
  'ch2-a',
  'ch2-b',
  'ch2-boss',
  'ch3-a',
  'ch3-b',
  'ch3-boss',
  'ch4-a',
  'ch4-b',
  'ch4-boss',
] as const;
export type ChapterZoneId = (typeof CHAPTER_ZONE_IDS)[number];

export interface ChapterZoneDef {
  id: ChapterZoneId;
  chapter: ChapterId;
  /** Short zone title shown in the HUD and settlement dialog. */
  nameKey: LocaleKey;
  subKey: LocaleKey;
  /** Objective line under the zone title. */
  objectiveKey: LocaleKey;
  /** Backdrop plate id (`mapArtUrl(id)`) or null for the procedural arena plate. */
  mapId: string | null;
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
    chapter: 'ch1',
    nameKey: 'zone.ch1-a.name',
    subKey: 'zone.ch1-a.sub',
    objectiveKey: 'zone.ch1-a.objective',
    mapId: 'ch1-a',
    shade: 0.34,
    tint: null,
  },
  'ch1-b': {
    id: 'ch1-b',
    chapter: 'ch1',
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
    chapter: 'ch1',
    nameKey: 'zone.ch1-boss.name',
    subKey: 'zone.ch1-boss.sub',
    objectiveKey: 'zone.ch1-boss.objective',
    mapId: 'ch1-boss',
    shade: 0.3,
    tint: null,
  },
  'ch2-a': {
    id: 'ch2-a',
    chapter: 'ch2',
    nameKey: 'zone.ch2-a.name',
    subKey: 'zone.ch2-a.sub',
    objectiveKey: 'zone.ch2-a.objective',
    mapId: 'ch2-a',
    shade: 0.34,
    tint: null,
  },
  'ch2-b': {
    id: 'ch2-b',
    chapter: 'ch2',
    nameKey: 'zone.ch2-b.name',
    subKey: 'zone.ch2-b.sub',
    objectiveKey: 'zone.ch2-b.objective',
    // MAP_CH2_B (WARN): pure-black corners and a central hall cut by four water basins, so it is
    // used as a mood backdrop under a heavy deep-teal shade instead of a readable floor.
    mapId: 'ch2-b',
    shade: 0.46,
    tint: 0x071820,
    shadeColor: 0x06141c,
  },
  'ch2-boss': {
    id: 'ch2-boss',
    chapter: 'ch2',
    nameKey: 'zone.ch2-boss.name',
    subKey: 'zone.ch2-boss.sub',
    objectiveKey: 'zone.ch2-boss.objective',
    mapId: 'ch2-boss',
    shade: 0.28,
    tint: null,
  },
  'ch3-a': {
    id: 'ch3-a',
    chapter: 'ch3',
    nameKey: 'zone.ch3-a.name',
    subKey: 'zone.ch3-a.sub',
    objectiveKey: 'zone.ch3-a.objective',
    // MAP_CH3_A PASS: dark mine galleries with a rail track crossing the centre; light shade keeps it readable.
    mapId: 'ch3-a',
    shade: 0.32,
    tint: null,
  },
  'ch3-b': {
    id: 'ch3-b',
    chapter: 'ch3',
    nameKey: 'zone.ch3-b.name',
    subKey: 'zone.ch3-b.sub',
    objectiveKey: 'zone.ch3-b.objective',
    // MAP_CH3_B PASS: the most readable symmetric forge plate; a gentle warm shade preserves the lava rim.
    mapId: 'ch3-b',
    shade: 0.3,
    tint: null,
  },
  'ch3-boss': {
    id: 'ch3-boss',
    chapter: 'ch3',
    nameKey: 'zone.ch3-boss.name',
    subKey: 'zone.ch3-boss.sub',
    objectiveKey: 'zone.ch3-boss.objective',
    // MAP_CH3_BOSS PASS: round throne dais with the Heartforge boiler at the upper right; slightly warm dark shade.
    mapId: 'ch3-boss',
    shade: 0.3,
    tint: null,
    shadeColor: 0x120a08,
  },
  // D-9 Chapter 4: 無光王座 The Sunless Throne (midnight indigo / eclipse black / dry gold palette).
  'ch4-a': {
    id: 'ch4-a',
    chapter: 'ch4',
    nameKey: 'zone.ch4-a.name',
    subKey: 'zone.ch4-a.sub',
    objectiveKey: 'zone.ch4-a.objective',
    // MAP_CH4_A WARN (diagonal causeway band, cloud/bridge-arch corners): heavy midnight-indigo shade as mood backdrop.
    mapId: 'ch4-a',
    shade: 0.42,
    tint: 0x0d1226,
    shadeColor: 0x0a0e1e,
  },
  'ch4-b': {
    id: 'ch4-b',
    chapter: 'ch4',
    nameKey: 'zone.ch4-b.name',
    subKey: 'zone.ch4-b.sub',
    objectiveKey: 'zone.ch4-b.objective',
    // MAP_CH4_B PASS: flat cathedral nave with a 2:1 star axis; light indigo shade keeps the floor readable.
    mapId: 'ch4-b',
    shade: 0.3,
    tint: null,
    shadeColor: 0x0d1024,
  },
  'ch4-boss': {
    id: 'ch4-boss',
    chapter: 'ch4',
    nameKey: 'zone.ch4-boss.name',
    subKey: 'zone.ch4-boss.sub',
    objectiveKey: 'zone.ch4-boss.objective',
    // MAP_CH4_BOSS WARN (painted cracks + pseudo rune ring): heavy eclipse-black shade hides the baked FX.
    mapId: 'ch4-boss',
    shade: 0.42,
    tint: null,
    shadeColor: 0x0b0a12,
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
  // Boss zones spawn their chapter boss instead of a wave roster.
  'ch1-boss': [{ enemies: [{ kind: 'bellwarden', count: 1 }] }],
  'ch2-a': [
    { enemies: [{ kind: 'drowned', count: 3 }, { kind: 'briarhound', count: 2 }] },
    { enemies: [{ kind: 'drowned', count: 3 }, { kind: 'shrike', count: 2 }, { kind: 'archivist', count: 1 }] },
    { enemies: [{ kind: 'drowned', count: 4 }, { kind: 'archivist', count: 2 }, { kind: 'shrike', count: 2 }] },
  ],
  'ch2-b': [
    { enemies: [{ kind: 'shrike', count: 3 }, { kind: 'drowned', count: 3 }] },
    { enemies: [{ kind: 'archivist', count: 2 }, { kind: 'drowned', count: 4 }] },
    { enemies: [{ kind: 'archivist', count: 2 }, { kind: 'drowned', count: 4 }, { kind: 'shrike', count: 2 }] },
  ],
  'ch2-boss': [{ enemies: [{ kind: 'curator', count: 1 }] }],
  // D-8 Chapter 3: Cindervein Mines → Undermount Forge → Heartforge Throne
  'ch3-a': [
    { enemies: [{ kind: 'slaghusk', count: 4 }, { kind: 'shrike', count: 2 }] },
    { enemies: [{ kind: 'slaghusk', count: 3 }, { kind: 'briarhound', count: 3 }, { kind: 'furnaceKnight', count: 1 }] },
    { enemies: [{ kind: 'slaghusk', count: 4 }, { kind: 'furnaceKnight', count: 2 }, { kind: 'shrike', count: 2 }] },
  ],
  'ch3-b': [
    { enemies: [{ kind: 'furnaceKnight', count: 1 }, { kind: 'slaghusk', count: 4 }] },
    { enemies: [{ kind: 'furnaceKnight', count: 2 }, { kind: 'slaghusk', count: 4 }, { kind: 'shrike', count: 2 }] },
    { enemies: [{ kind: 'furnaceKnight', count: 3 }, { kind: 'slaghusk', count: 4 }, { kind: 'briarhound', count: 2 }] },
  ],
  'ch3-boss': [{ enemies: [{ kind: 'regent', count: 1 }] }],
  // D-9 Chapter 4: Silent Causeway → Hollow Cathedral → Ashen Throne
  'ch4-a': [
    { enemies: [{ kind: 'hollowSentinel', count: 3 }, { kind: 'shrike', count: 2 }] },
    { enemies: [{ kind: 'hollowSentinel', count: 3 }, { kind: 'eclipseAcolyte', count: 2 }, { kind: 'briarhound', count: 2 }] },
    { enemies: [{ kind: 'hollowSentinel', count: 4 }, { kind: 'eclipseAcolyte', count: 2 }, { kind: 'shrike', count: 2 }] },
  ],
  'ch4-b': [
    { enemies: [{ kind: 'eclipseAcolyte', count: 2 }, { kind: 'hollowSentinel', count: 3 }] },
    { enemies: [{ kind: 'eclipseAcolyte', count: 2 }, { kind: 'hollowSentinel', count: 4 }, { kind: 'shrike', count: 2 }] },
    { enemies: [{ kind: 'eclipseAcolyte', count: 3 }, { kind: 'hollowSentinel', count: 4 }, { kind: 'briarhound', count: 2 }] },
  ],
  'ch4-boss': [{ enemies: [{ kind: 'sovereign', count: 1 }] }],
};

/** How long to wait between waves inside a chapter zone. */
export const CHAPTER_INTERMISSION = 2.2;

// ---------------------------------------------------------------------------
// Boss definitions (3 phases, data-driven attack tables consumed by GameSim)
// ---------------------------------------------------------------------------

export interface BossAttackDef {
  kind: BossAttackKind;
  /** Distance at which this attack may be chosen (slam / volley); nova uses its radius. */
  triggerRange: number;
  radius: number;
  windup: number;
  damage: number;
  recover: number;
  knockback: number;
  /** Volley only: number of circles and ground-unit spacing perpendicular to the boss→hero line. */
  count?: number;
  spread?: number;
}

export interface BossHazardDef {
  /** Zone kind emitted for the fixed-point arena hazard (`toll` = bell sigils, `tide` = tide pools, `forge` = forge vents, `eclipse` = eclipse marks). */
  kind: BossHazardKind;
  radius: number;
  damage: number;
  warn: number;
  /** Seconds between hazards per phase (phase 1 = 0 means no hazards yet). */
  interval: readonly [number, number, number];
  /** Fixed hazard spawn points; phase 2 cycles the first two, phase 3 cycles all of them. */
  points: readonly Vec2[];
}

export interface BossSubtitleKeys {
  slam: LocaleKey;
  volley: LocaleKey;
  nova: LocaleKey;
  hazard: LocaleKey;
  phase2: LocaleKey;
  phase3: LocaleKey;
}

export interface BossDef {
  id: BossId;
  /** Enemy kind spawned for this boss (`ENEMIES[kind]` supplies HP / radius / spawn delay). */
  kind: EnemyKind;
  chapterId: ChapterId;
  nameKey: LocaleKey;
  titleKey: LocaleKey;
  /** Relative spawn position inside the boss arena. */
  spawnPos: Vec2;
  /** HP fraction thresholds: above 0.66 = phase 1, above 0.33 = phase 2, else phase 3. */
  phaseThresholds: readonly [number, number];
  speed: readonly [number, number, number];
  attackCooldown: readonly [number, number, number];
  /** Pause after a phase transition where the boss reels and cannot start a new attack. */
  phaseShift: number;
  slam: BossAttackDef;
  volley: BossAttackDef;
  nova: BossAttackDef;
  /** Arena interference from phase 2 onwards. */
  hazards: BossHazardDef;
  /** Phase 3 reinforcement wave (spawned once when the final phase begins). */
  p3Adds: readonly WaveEntry[];
  subtitleKeys: BossSubtitleKeys;
}

/** Chapter 1 boss: the Bellwarden of the Sunken Bell Chapel. */
export const BELLWARDEN: BossDef = {
  id: 'bellwarden',
  kind: 'bellwarden',
  chapterId: 'ch1',
  nameKey: 'boss.bellwarden.name',
  titleKey: 'boss.bellwarden.title',
  spawnPos: { x: 16, y: 8.6 },
  phaseThresholds: [0.66, 0.33],
  speed: [1.8, 2.15, 2.65],
  attackCooldown: [2.3, 1.8, 1.4],
  phaseShift: 1.05,
  slam: { kind: 'slam', triggerRange: 7.5, radius: 2.3, windup: 1.0, damage: 24, recover: 0.72, knockback: 1.3 },
  volley: {
    kind: 'volley',
    triggerRange: 8.4,
    radius: 1.9,
    count: 3,
    spread: 1.9,
    windup: 1.05,
    damage: 20,
    recover: 0.82,
    knockback: 0.9,
  },
  nova: { kind: 'nova', triggerRange: 4.15, radius: 4.15, windup: 1.3, damage: 28, recover: 0.95, knockback: 1.7 },
  hazards: {
    kind: 'toll',
    radius: 1.6,
    damage: 12,
    warn: 0.9,
    interval: [0, 5.6, 4.1],
    points: [
      { x: 9.2, y: 10.2 },
      { x: 22.8, y: 10.2 },
      { x: 16, y: 15.6 },
    ],
  },
  p3Adds: [{ kind: 'shrike', count: 2 }],
  subtitleKeys: {
    slam: 'subtitle.boss.slam',
    volley: 'subtitle.boss.volley',
    nova: 'subtitle.boss.nova',
    hazard: 'subtitle.boss.toll',
    phase2: 'subtitle.boss.phase2',
    phase3: 'subtitle.boss.phase3',
  },
};

/** Chapter 2 boss: the Tidebound Curator of the Drowned Archive. */
export const CURATOR: BossDef = {
  id: 'curator',
  kind: 'curator',
  chapterId: 'ch2',
  nameKey: 'boss.curator.name',
  titleKey: 'boss.curator.title',
  spawnPos: { x: 16, y: 8.4 },
  phaseThresholds: [0.66, 0.33],
  speed: [1.7, 2.05, 2.5],
  attackCooldown: [2.4, 1.85, 1.45],
  phaseShift: 1.1,
  slam: { kind: 'slam', triggerRange: 7.5, radius: 2.4, windup: 1.0, damage: 26, recover: 0.72, knockback: 1.2 },
  volley: {
    kind: 'volley',
    triggerRange: 8.4,
    radius: 1.85,
    count: 4,
    spread: 1.75,
    windup: 1.05,
    damage: 19,
    recover: 0.8,
    knockback: 0.85,
  },
  nova: { kind: 'nova', triggerRange: 4.0, radius: 4.0, windup: 1.25, damage: 27, recover: 0.9, knockback: 1.5 },
  hazards: {
    kind: 'tide',
    radius: 1.7,
    damage: 13,
    warn: 0.95,
    interval: [0, 5.2, 3.9],
    points: [
      { x: 9.4, y: 10.6 },
      { x: 22.6, y: 10.6 },
      { x: 10.8, y: 18.0 },
      { x: 21.2, y: 18.0 },
    ],
  },
  p3Adds: [{ kind: 'drowned', count: 2 }],
  subtitleKeys: {
    slam: 'subtitle.curator.slam',
    volley: 'subtitle.curator.volley',
    nova: 'subtitle.curator.nova',
    hazard: 'subtitle.curator.tide',
    phase2: 'subtitle.curator.phase2',
    phase3: 'subtitle.curator.phase3',
  },
};

/** Chapter 3 boss: the Molten Regent of the Heartforge Throne. */
export const REGENT: BossDef = {
  id: 'regent',
  kind: 'regent',
  chapterId: 'ch3',
  nameKey: 'boss.regent.name',
  titleKey: 'boss.regent.title',
  spawnPos: { x: 16, y: 8.6 },
  phaseThresholds: [0.66, 0.33],
  speed: [1.65, 2.0, 2.45],
  attackCooldown: [2.35, 1.8, 1.4],
  phaseShift: 1.1,
  slam: { kind: 'slam', triggerRange: 7.6, radius: 2.5, windup: 1.0, damage: 28, recover: 0.72, knockback: 1.3 },
  volley: {
    kind: 'volley',
    triggerRange: 8.6,
    radius: 1.95,
    count: 5,
    spread: 1.7,
    windup: 1.08,
    damage: 21,
    recover: 0.82,
    knockback: 0.9,
  },
  nova: { kind: 'nova', triggerRange: 4.3, radius: 4.3, windup: 1.3, damage: 30, recover: 0.95, knockback: 1.65 },
  hazards: {
    kind: 'forge',
    radius: 1.75,
    damage: 14,
    warn: 0.95,
    interval: [0, 5.0, 3.8],
    points: [
      { x: 9.4, y: 10.6 },
      { x: 22.6, y: 10.6 },
      { x: 16.0, y: 15.4 },
      { x: 10.6, y: 19.0 },
      { x: 21.4, y: 19.0 },
    ],
  },
  p3Adds: [{ kind: 'slaghusk', count: 2 }],
  subtitleKeys: {
    slam: 'subtitle.regent.slam',
    volley: 'subtitle.regent.volley',
    nova: 'subtitle.regent.nova',
    hazard: 'subtitle.regent.forge',
    phase2: 'subtitle.regent.phase2',
    phase3: 'subtitle.regent.phase3',
  },
};

/** Chapter 4 boss: the Hollow Sovereign of the Ashen Throne (final boss; 6-circle volley, eclipse hazard). */
export const HOLLOW_SOVEREIGN: BossDef = {
  id: 'sovereign',
  kind: 'sovereign',
  chapterId: 'ch4',
  nameKey: 'boss.sovereign.name',
  titleKey: 'boss.sovereign.title',
  spawnPos: { x: 16, y: 8.4 },
  phaseThresholds: [0.66, 0.33],
  speed: [1.6, 1.95, 2.4],
  attackCooldown: [2.3, 1.75, 1.35],
  phaseShift: 1.15,
  slam: { kind: 'slam', triggerRange: 7.8, radius: 2.6, windup: 1.0, damage: 31, recover: 0.72, knockback: 1.35 },
  volley: {
    kind: 'volley',
    triggerRange: 8.8,
    radius: 2.0,
    count: 6,
    spread: 1.6,
    windup: 1.1,
    damage: 23,
    recover: 0.84,
    knockback: 0.9,
  },
  nova: { kind: 'nova', triggerRange: 4.5, radius: 4.5, windup: 1.35, damage: 34, recover: 0.95, knockback: 1.75 },
  hazards: {
    kind: 'eclipse',
    radius: 1.8,
    damage: 16,
    warn: 1.0,
    interval: [0, 4.8, 3.6],
    points: [
      { x: 9.4, y: 10.6 },
      { x: 22.6, y: 10.6 },
      { x: 16.0, y: 15.4 },
      { x: 10.6, y: 19.0 },
      { x: 21.4, y: 19.0 },
    ],
  },
  p3Adds: [{ kind: 'hollowSentinel', count: 2 }],
  subtitleKeys: {
    slam: 'subtitle.sovereign.slam',
    volley: 'subtitle.sovereign.volley',
    nova: 'subtitle.sovereign.nova',
    hazard: 'subtitle.sovereign.eclipse',
    phase2: 'subtitle.sovereign.phase2',
    phase3: 'subtitle.sovereign.phase3',
  },
};

export const BOSSES: Record<BossId, BossDef> = {
  bellwarden: BELLWARDEN,
  curator: CURATOR,
  regent: REGENT,
  sovereign: HOLLOW_SOVEREIGN,
};

/** True for enemy kinds that run the scripted boss state machine. */
export function isBossEnemyKind(kind: string): kind is EnemyKind {
  return kind === 'bellwarden' || kind === 'curator' || kind === 'regent' || kind === 'sovereign';
}

/** True for the boss arena zones (they spawn their chapter boss instead of a wave table). */
export function isBossZone(zone: string): zone is 'ch1-boss' | 'ch2-boss' | 'ch3-boss' | 'ch4-boss' {
  return zone === 'ch1-boss' || zone === 'ch2-boss' || zone === 'ch3-boss' || zone === 'ch4-boss';
}

/** Chapter that owns a zone (null for hub / proving ground / unknown ids). */
export function chapterIdOfZone(zone: string): ChapterId | null {
  return isChapterZoneId(zone) ? CHAPTER_ZONES[zone].chapter : null;
}

/** Boss definition for a boss zone (null outside boss arenas). */
export function bossDefForZone(zone: string): BossDef | null {
  if (zone === 'ch1-boss') return BELLWARDEN;
  if (zone === 'ch2-boss') return CURATOR;
  if (zone === 'ch3-boss') return REGENT;
  if (zone === 'ch4-boss') return HOLLOW_SOVEREIGN;
  return null;
}

/** Boss definition for a boss enemy kind (null for regular enemies). */
export function bossDefForEnemyKind(kind: string): BossDef | null {
  if (kind === 'bellwarden') return BELLWARDEN;
  if (kind === 'curator') return CURATOR;
  if (kind === 'regent') return REGENT;
  if (kind === 'sovereign') return HOLLOW_SOVEREIGN;
  return null;
}

// ---------------------------------------------------------------------------
// Chapter clear settlement rewards
// ---------------------------------------------------------------------------

export interface ChapterRewardDef {
  gold: number;
  xp: number;
  emberDust: number;
  shard: number;
  /** Item level of the guaranteed clear reward (rare on first clear, magic on replays). */
  itemIlvl: number;
  /** Extra gold granted when the bag was full and the reward item could not be delivered. */
  convertedGold: number;
}

export const CHAPTER_REWARDS: Record<ChapterId, ChapterRewardDef> = {
  ch1: { gold: 150, xp: 260, emberDust: 6, shard: 2, itemIlvl: 8, convertedGold: 100 },
  ch2: { gold: 240, xp: 420, emberDust: 9, shard: 4, itemIlvl: 12, convertedGold: 160 },
  ch3: { gold: 360, xp: 640, emberDust: 12, shard: 6, itemIlvl: 16, convertedGold: 220 },
  ch4: { gold: 520, xp: 920, emberDust: 16, shard: 9, itemIlvl: 22, convertedGold: 300 },
};

/** Chapter 1 clear settlement rewards (kept as a named export for D-5 callers/tests). */
export const CHAPTER_CLEAR_REWARD = CHAPTER_REWARDS.ch1;

export interface ChapterClearCopy {
  eyebrowKey: LocaleKey;
  titleKey: LocaleKey;
  subKey: LocaleKey;
  storyKey: LocaleKey;
}

export interface ChapterDef {
  id: ChapterId;
  order: number;
  /** Zones in play order: exploration A → exploration B → boss arena. */
  zones: readonly [ChapterZoneId, ChapterZoneId, ChapterZoneId];
  boss: BossDef;
  reward: ChapterRewardDef;
  clearCopy: ChapterClearCopy;
  /** Banner pushed when this chapter's boss is defeated. */
  bannerKey: LocaleKey;
  /** Codex story ids unlocked when this chapter is cleared. */
  codexStory: readonly string[];
  /** Chapter that must be cleared before this one unlocks (null = open from the start). */
  requires: ChapterId | null;
  /** Hub gate copy (bottom travel bar). */
  gateKeys: { label: LocaleKey; sub: LocaleKey };
}

export const CHAPTER_DEFS: Record<ChapterId, ChapterDef> = {
  ch1: {
    id: 'ch1',
    order: 0,
    zones: ['ch1-a', 'ch1-b', 'ch1-boss'],
    boss: BELLWARDEN,
    reward: CHAPTER_REWARDS.ch1,
    clearCopy: {
      eyebrowKey: 'chapter.clear.eyebrow',
      titleKey: 'chapter.clear.title',
      subKey: 'chapter.clear.sub',
      storyKey: 'chapter.clear.story',
    },
    bannerKey: 'banner.chapterComplete',
    codexStory: ['bell', 'cinderhold'],
    requires: null,
    gateKeys: { label: 'hub.gate.chapter', sub: 'hub.gate.chapterSub' },
  },
  ch2: {
    id: 'ch2',
    order: 1,
    zones: ['ch2-a', 'ch2-b', 'ch2-boss'],
    boss: CURATOR,
    reward: CHAPTER_REWARDS.ch2,
    clearCopy: {
      eyebrowKey: 'chapter.ch2.clear.eyebrow',
      titleKey: 'chapter.ch2.clear.title',
      subKey: 'chapter.ch2.clear.sub',
      storyKey: 'chapter.ch2.clear.story',
    },
    bannerKey: 'banner.ch2Complete',
    codexStory: ['saltmere', 'tideindex'],
    requires: 'ch1',
    gateKeys: { label: 'hub.gate.ch2', sub: 'hub.gate.ch2Sub' },
  },
  ch3: {
    id: 'ch3',
    order: 2,
    zones: ['ch3-a', 'ch3-b', 'ch3-boss'],
    boss: REGENT,
    reward: CHAPTER_REWARDS.ch3,
    clearCopy: {
      eyebrowKey: 'chapter.ch3.clear.eyebrow',
      titleKey: 'chapter.ch3.clear.title',
      subKey: 'chapter.ch3.clear.sub',
      storyKey: 'chapter.ch3.clear.story',
    },
    bannerKey: 'banner.ch3Complete',
    codexStory: ['embergate', 'heartforge'],
    requires: 'ch2',
    gateKeys: { label: 'hub.gate.ch3', sub: 'hub.gate.ch3Sub' },
  },
  ch4: {
    id: 'ch4',
    order: 3,
    zones: ['ch4-a', 'ch4-b', 'ch4-boss'],
    boss: HOLLOW_SOVEREIGN,
    reward: CHAPTER_REWARDS.ch4,
    clearCopy: {
      eyebrowKey: 'chapter.ch4.clear.eyebrow',
      titleKey: 'chapter.ch4.clear.title',
      subKey: 'chapter.ch4.clear.sub',
      storyKey: 'chapter.ch4.clear.story',
    },
    bannerKey: 'banner.ch4Complete',
    codexStory: ['lastbastion', 'firstflame'],
    requires: 'ch3',
    gateKeys: { label: 'hub.gate.ch4', sub: 'hub.gate.ch4Sub' },
  },
};
