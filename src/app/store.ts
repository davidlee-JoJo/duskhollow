import { useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { z } from 'zod';
import { PLAYER } from '../content/combat';
import type { LoadoutSlot, VariantTier } from '../content/skills';
import { classKit, type ClassId } from '../content/classes';
import {
  chooseVariant,
  computeBuildMods,
  createDefaultBuild,
  learnTalent,
  normalizeBuild,
  setLoadoutSlot,
  spendAttribute,
  upgradeSkill,
  type BuildState,
} from '../content/build';
import type { GearStats } from '../content/build';
import type { EquipSlot, MaterialId } from '../content/items';
import { translate, type Locale, type LocaleKey } from '../content/locales';
import { applyXpGainWithParagon, LEVEL_REWARDS, type AttrId } from '../content/progression';
import type { QuestDef, QuestEventKind } from '../content/quests';
import { equipmentToGear, equippedSetCounts, type ItemInstance } from '../game/sim/items';
import {
  ACHIEVEMENT_IDS,
  achievementById,
  eliteKillAchievementsFor,
  provingWaveAchievementsFor,
  type AchievementId,
} from '../content/achievements';
import {
  addGold,
  addLootItem,
  addMaterial,
  createDefaultProfile,
  equipFromInventory,
  moveItem,
  normalizeProfile,
  salvageAllJunk,
  salvageItem,
  sellItem,
  unequipSlot,
  type ProfileState,
} from '../game/sim/inventory';
import { applyQuestEvent, createInitialQuestState, type QuestState } from '../game/sim/quests';
import {
  acceptBounty,
  applyBountyEvent,
  buyShopOffer,
  claimBounty,
  createDefaultHubState,
  depositToStash,
  discoverCodex,
  gloamAscendAffix,
  gloamExchange,
  gloamRerollItem,
  gloamRerollSingleItem,
  refineItem,
  respecAtElowen,
  restockShop,
  rollShopStock,
  withdrawFromStash,
  type HubFailReason,
  type HubState,
  type ZoneId,
} from '../game/sim/hub';
import type { BountyEventKind, CodexCategory } from '../content/hub';
import type { ProvingTrialId } from '../content/proving';
import {
  AUTOSAVE_SLOT,
  MAX_NAME_LENGTH,
  SAVE_SLOTS,
  defaultCharacterMeta,
  makeSaveData,
  parseImport,
  saveBackend,
  serializeSave,
  summarizeSave,
  type CharacterMeta,
  type DifficultyId,
  type ImportError,
  type SaveData,
  type SaveSlotId,
  type SaveSummary,
} from '../game/save/saveStore';
import type { BossId, BossPhase } from '../game/sim/types';
import {
  canReoath,
  chapterClearCount,
  createDefaultChapterState,
  grantChapterClear,
  isChapterCleared,
  normalizeChapterState,
  recordEnding,
  reoathChapter,
  type ChapterReward,
  type ChapterState,
} from '../game/sim/chapter';
import type { EndingId } from '../content/endings';
import { CHAPTER_DEFS, type ChapterId } from '../content/chapter';
import { cycleDef, difficultyDef } from '../content/difficulty';
import { clampRiftTier, type RiftAffixId, type RiftOathStoneId, type RiftRun } from '../content/rift';
import {
  grantRiftClear,
  isRiftTierUnlocked,
  rollRiftRun,
  type RiftReward,
} from '../game/sim/rift';
import {
  advanceWeeklyState,
  claimWeeklyState,
  normalizeWeeklyState,
  rollWeeklyContracts,
  weeklyKeyFor,
  type WeeklyEventKind,
  type WeeklyState,
} from '../content/weekly';

export interface Settings {
  locale: Locale;
  screenShake: boolean;
  damageNumbers: boolean;
  sound: boolean;
  /** D-6 / D-26: volume tracks (0–100, persisted in localStorage). */
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  /** D-26: ambience loop volume (separate from music). */
  ambientVolume: number;
  /** D-26: voice-over volume (multiplied with master). */
  voiceVolume: number;
  /** D-26: show voice / boss subtitles above the HUD and in the ending result. */
  subtitles: boolean;
  /** D-21: mobile mode — show the on-screen twin virtual joysticks + touch skill buttons. */
  touchControls: boolean;
}

/** D-5: DOM subtitle shown above the HUD for boss telegraphs (event-driven, never per frame). */
export interface SubtitleState {
  id: number;
  key: LocaleKey;
  vars?: Record<string, string | number>;
  /** D-26: optional display duration in ms (default 2600). */
  durationMs?: number;
}

/** D-5 / D-7: chapter clear settlement summary shown in the ChapterClearDialog. */
export interface ChapterClearSummary {
  id: number;
  chapterId: ChapterId;
  firstClear: boolean;
  clears: number;
  level: number;
  reward: ChapterReward;
  /** D-25 (D): paragon levels gained / current paragon after the settlement. */
  paragonGained: number;
  paragon: number;
}

/** D-10: Gloam Rift clear settlement summary shown in the RiftClearDialog. */
export interface RiftClearSummary {
  id: number;
  tier: number;
  bossId: BossId;
  arenaId: string;
  affixes: RiftAffixId[];
  /** True when this clear set a new best tier (the guaranteed item is rare). */
  firstClear: boolean;
  bestTier: number;
  clears: number;
  level: number;
  reward: RiftReward;
  /** D-25 (D): depth stacks reached and whether the run was banked (extracted) instead of boss-cleared. */
  depth: number;
  extracted: boolean;
  oathStone: RiftOathStoneId | null;
  paragonGained: number;
  paragon: number;
}

/** D-25 (D): Rift 2.0 stability/deepen choice dialog payload. */
export interface RiftChoiceState {
  wave: number;
  total: number;
  depth: number;
  tier: number;
  arenaId: string;
}

/** D-25 (D): one-shot decision handed from the dialog to GameScene → GameSim.resolveRiftChoice. */
export interface RiftChoiceDecision {
  id: number;
  choice: 'deepen' | 'bank';
}

export interface SkillHudState {
  id: string;
  cooldown: number;
  cooldownTotal: number;
  cost: number;
  affordable: boolean;
}

export interface HudState {
  hp: number;
  maxHp: number;
  /** Current class resource (Oathfire / Focus / Ember). */
  resource: number;
  maxResource: number;
  potions: number;
  potionCooldown: number;
  potionCooldownTotal: number;
  dodgeCharges: number;
  dodgeMaxCharges: number;
  dodgeRecharge: number;
  dodgeRechargeTotal: number;
  wave: number;
  waveState: 'intermission' | 'active';
  waveTimer: number;
  enemiesRemaining: number;
  kills: number;
  bestWave: number;
  guardTimer: number;
  unbrokenTimer: number;
  dead: boolean;
  skills: Record<string, SkillHudState>;
  /** D-5: active chapter zone id (null in hub / proving ground). */
  chapterZone: string | null;
  chapterWave: number;
  chapterWavesTotal: number;
  chapterCleared: boolean;
  /** D-5 / D-7: live boss state for the DOM boss bar (null outside boss fights). */
  boss: { id: BossId; phase: BossPhase; hp: number; maxHp: number } | null;
  /** D-19: active proving-ground trial mutators collapsed into ordered stacks (empty elsewhere). */
  provingTrials: { id: ProvingTrialId; stacks: number }[];
  /** D-19: next wave that grants a proving-ground milestone cache (null outside the proving ground). */
  provingMilestone: number | null;
  /** D-22 (A3): Ember Streak chain count and remaining chain window (seconds). */
  emberStreak: number;
  emberStreakTimer: number;
  /** D-25 (D): current Rift 2.0 depth stacks (0 outside rifts). */
  riftDepth: number;
}

/** D-23 (B): persistent per-browser achievements & selected title. */
export interface AchievementState {
  unlocked: string[];
  titleId: string | null;
  eliteKills: number;
}

export const ACHIEVEMENTS_STORAGE_KEY = 'duskhollow.d23.achievements';

function loadAchievements(): AchievementState {
  try {
    if (typeof localStorage === 'undefined') return { unlocked: [], titleId: null, eliteKills: 0 };
    const raw = JSON.parse(localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY) ?? 'null') as
      | { unlocked?: unknown; titleId?: unknown; eliteKills?: unknown }
      | null;
    const known = new Set<string>(ACHIEVEMENT_IDS);
    const unlocked = Array.isArray(raw?.unlocked)
      ? raw!.unlocked.filter((id): id is string => typeof id === 'string' && known.has(id))
      : [];
    const titleId =
      typeof raw?.titleId === 'string' && unlocked.includes(raw.titleId) && achievementById(raw.titleId)
        ? raw.titleId
        : null;
    const eliteKills =
      typeof raw?.eliteKills === 'number' && Number.isFinite(raw.eliteKills)
        ? Math.max(0, Math.floor(raw.eliteKills))
        : 0;
    return { unlocked: [...new Set(unlocked)], titleId, eliteKills };
  } catch {
    return { unlocked: [], titleId: null, eliteKills: 0 };
  }
}

function persistAchievements(next: AchievementState): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

/** D-25 (D): persistent per-browser weekly contracts (localStorage; resets when the ISO week rolls over). */
export const WEEKLY_STORAGE_KEY = 'duskhollow.d25.weekly';

function currentWeekKey(): string {
  return weeklyKeyFor(new Date());
}

function persistWeekly(next: WeeklyState): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(WEEKLY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

function loadWeekly(): WeeklyState {
  const week = currentWeekKey();
  try {
    if (typeof localStorage === 'undefined') return normalizeWeeklyState(null, week);
    const raw = JSON.parse(localStorage.getItem(WEEKLY_STORAGE_KEY) ?? 'null') as unknown;
    const normalized = normalizeWeeklyState(raw, week);
    if (!raw || (raw as { week?: unknown }).week !== week) persistWeekly(normalized);
    return normalized;
  } catch {
    return normalizeWeeklyState(null, week);
  }
}

function advanceWeekly(weekly: WeeklyState, event: WeeklyEventKind, amount = 1): WeeklyState {
  const week = currentWeekKey();
  let next = weekly.week === week ? weekly : normalizeWeeklyState(null, week);
  const contracts = rollWeeklyContracts(week);
  next = advanceWeeklyState(next, contracts, event, amount);
  if (next === weekly) return weekly;
  persistWeekly(next);
  return next;
}

function weeklyEventForQuest(event: QuestEventKind): WeeklyEventKind | null {
  switch (event) {
    case 'kill':
    case 'wave':
    case 'chest':
    case 'bossKill':
    case 'shrine':
    case 'spring':
    case 'cursedChest':
    case 'breakable':
      return event;
    default:
      return null;
  }
}

/** D-22 (A2): transient boss intro / phase / defeat cinematic card. */
export interface BossCardState {
  id: number;
  kind: 'intro' | 'phase' | 'death';
  boss: BossId;
  phase?: BossPhase;
}

export interface ToastState {
  id: number;
  key: LocaleKey;
  vars?: Record<string, string | number>;
  tone?: 'info' | 'loot' | 'warn';
}

export interface BannerState {
  id: number;
  key: LocaleKey;
  vars?: Record<string, string | number>;
}

export interface UiState {
  phase: 'intro' | 'playing';
  pauseOpen: boolean;
  buildOpen: boolean;
  inventoryOpen: boolean;
  dead: boolean;
  hud: HudState;
  settings: Settings;
  build: BuildState;
  profile: ProfileState;
  quests: QuestState;
  character: CharacterMeta;
  /** Active scene: Cinderhold hub (DOM) or the Ashen Proving Ground (Phaser combat). */
  zoneId: ZoneId;
  /** Persistent hub state (stash, codex, shop shelf, respec counter, bounty). */
  hub: HubState;
  /** D-5 / D-7: campaign chapter progress (persisted additively in SaveData v4). */
  chapter: ChapterState;
  /** D-22 (A2): boss intro / phase / defeat cinematic card (transient). */
  bossCard: BossCardState | null;
  /** D-23 (B): achievements + selected title (localStorage). */
  achievements: AchievementState;
  /** D-25 (D): weekly contracts progress/claims (localStorage). */
  weekly: WeeklyState;
  /** D-5 / D-7: open settlement summary after defeating a chapter boss (transient). */
  chapterClear: ChapterClearSummary | null;
  /** D-9: three-ending choice dialog open after the Chapter 4 settlement (transient). */
  endingOpen: boolean;
  /** D-9: ending confirmed in the current dialog visit (null while still choosing). */
  endingChosen: EndingId | null;
  /** D-10: active Gloam Rift run (transient; reloading a rift returns to Cinderhold). */
  riftRun: RiftRun | null;
  /** D-10: open rift settlement summary after defeating the echo boss (transient). */
  riftClear: RiftClearSummary | null;
  /** D-25 (D): open Rift 2.0 stability/deepen choice dialog (transient). */
  riftChoice: RiftChoiceState | null;
  /** D-25 (D): decision waiting to be applied to the live simulation (transient). */
  riftChoiceDecision: RiftChoiceDecision | null;
  /** D-5: boss telegraph subtitle (transient, event-driven). */
  subtitle: SubtitleState | null;
  save: {
    hydrated: boolean;
    lastSavedAt: number | null;
    backend: 'indexeddb' | 'memory';
  };
  toast: ToastState | null;
  banner: BannerState | null;
  hurtTick: number;
}

const SETTINGS_KEY = 'duskhollow.p1.settings';
const BEST_WAVE_KEY = 'duskhollow.p1.bestWave';
/** D-19: best proving-ground wave per class (localStorage only; `bestWave` in saves stays the overall best). */
const BEST_WAVE_BY_CLASS_KEY = 'duskhollow.d19.bestWaveByClass';
const BUILD_KEY = 'duskhollow.p2.build';
const PROFILE_KEY = 'duskhollow.p2.profile';

const volumeSchema = z.number().int().min(0).max(100).catch(100).default(100);

/** D-21 / D-27: touch-first devices (phones / tablets, incl. the Android WebView shell) start with virtual joysticks. */
function prefersCoarsePointer(): boolean {
  try {
    if (Capacitor.isNativePlatform()) return true;
  } catch {
    // Fall through to media-query detection on the web build.
  }
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

export const SettingsSchema = z.object({
  // D-13: classic click-to-move was removed; legacy blobs with `controlScheme` still parse
  // (Zod strips the unknown key) and always run with modern WASD + mouse-aim controls.
  locale: z.enum(['zh-TW', 'en']),
  screenShake: z.boolean(),
  damageNumbers: z.boolean(),
  sound: z.boolean(),
  // D-6: old localStorage blobs without these fields migrate to full volume (100).
  masterVolume: volumeSchema,
  sfxVolume: volumeSchema,
  musicVolume: volumeSchema,
  // D-26: ambience / voice volumes and subtitles migrate to full volume / enabled.
  ambientVolume: volumeSchema,
  voiceVolume: volumeSchema,
  subtitles: z.boolean().default(true),
  // D-21: old blobs without this field follow the device's primary pointer (coarse = touch).
  touchControls: z.boolean().default(prefersCoarsePointer()),
});

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function defaultSettings(): Settings {
  return {
    locale: 'zh-TW',
    screenShake: !prefersReducedMotion(),
    damageNumbers: true,
    sound: true,
    masterVolume: 100,
    sfxVolume: 100,
    musicVolume: 100,
    ambientVolume: 100,
    voiceVolume: 100,
    subtitles: true,
    touchControls: prefersCoarsePointer(),
  };
}

/** Migrate any stored settings blob (including pre-D-6 blobs without volume fields). */
export function migrateSettings(raw: unknown): Settings {
  const fallback = defaultSettings();
  const parsed = SettingsSchema.safeParse(raw);
  if (!parsed.success) return fallback;
  return { ...fallback, ...parsed.data };
}

function loadSettings(): Settings {
  if (typeof window === 'undefined') return defaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    return migrateSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

function persistSettings(settings: Settings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be blocked (private mode); settings remain in memory.
  }
}

function loadBestWave(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(BEST_WAVE_KEY);
    const n = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function persistBestWave(wave: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BEST_WAVE_KEY, String(wave));
  } catch {
    // Ignore storage failures.
  }
}

function loadBestWaveByClass(): Partial<Record<ClassId, number>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(BEST_WAVE_BY_CLASS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<Record<ClassId, number>> = {};
    for (const cls of ['ironbound', 'gloamhunter', 'cinderweaver'] as const) {
      const n = parsed[cls];
      if (typeof n === 'number' && Number.isFinite(n) && n > 0) out[cls] = Math.floor(n);
    }
    return out;
  } catch {
    return {};
  }
}

function persistBestWaveByClass(map: Partial<Record<ClassId, number>>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BEST_WAVE_BY_CLASS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage failures.
  }
}

/** D-19: best proving wave for a class; falls back to the legacy overall best when no class record exists. */
export function bestWaveForClass(classId: ClassId, fallbackOverall = 0): number {
  const map = loadBestWaveByClass();
  const own = map[classId];
  if (typeof own === 'number') return own;
  return Math.max(0, Math.floor(fallbackOverall));
}

/** D-19: seed the current class's record from a legacy save that only had the single overall best wave. */
function seedBestWaveForClass(classId: ClassId, overallBest: number): void {
  const value = Math.max(0, Math.floor(overallBest));
  if (value <= 0) return;
  const map = loadBestWaveByClass();
  if (map[classId] !== undefined) return;
  map[classId] = value;
  persistBestWaveByClass(map);
}

function loadBuild(): BuildState {
  if (typeof window === 'undefined') return createDefaultBuild();
  try {
    const raw = window.localStorage.getItem(BUILD_KEY);
    if (!raw) return createDefaultBuild();
    return normalizeBuild(JSON.parse(raw));
  } catch {
    return createDefaultBuild();
  }
}

function persistBuild(build: BuildState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BUILD_KEY, JSON.stringify(build));
  } catch {
    // Ignore storage failures.
  }
}

function loadProfile(): ProfileState {
  if (typeof window === 'undefined') return createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    return normalizeProfile(JSON.parse(raw));
  } catch {
    return createDefaultProfile();
  }
}

function persistProfile(profile: ProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage failures.
  }
}

function applyDocumentLang(locale: Locale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}

function defaultSkillHud(build: BuildState): Record<string, SkillHudState> {
  const kit = classKit(build.classId);
  const mods = computeBuildMods(build);
  const startingResource = Math.min(kit.resource.max + mods.maxResourceBonus, kit.resource.starting);
  const out: Record<string, SkillHudState> = {};
  for (const id of kit.skillIds) {
    const def = kit.skills[id];
    if (!def) continue;
    out[id] = {
      id,
      cooldown: 0,
      cooldownTotal: def.cooldown,
      cost: def.cost,
      affordable: startingResource >= def.cost,
    };
  }
  return out;
}

export function makeInitialHud(
  bestWave: number,
  build: BuildState = createDefaultBuild(),
  profile?: ProfileState,
): HudState {
  const kit = classKit(build.classId);
  const gear = profile ? equipmentToGear(profile.equipment) : undefined;
  const mods = computeBuildMods(build, gear);
  const maxHp = Math.round(PLAYER.maxHp * mods.maxHpMult + mods.maxHpFlat);
  const maxResource = kit.resource.max + mods.maxResourceBonus;
  return {
    hp: maxHp,
    maxHp,
    resource: Math.min(maxResource, kit.resource.starting),
    maxResource,
    potions: PLAYER.potion.charges,
    potionCooldown: 0,
    potionCooldownTotal: PLAYER.potion.cooldown,
    dodgeCharges: PLAYER.dodge.charges,
    dodgeMaxCharges: PLAYER.dodge.charges,
    dodgeRecharge: 0,
    dodgeRechargeTotal: PLAYER.dodge.recharge,
    wave: 1,
    waveState: 'intermission',
    waveTimer: 0,
    enemiesRemaining: 0,
    kills: 0,
    bestWave,
    guardTimer: 0,
    unbrokenTimer: 0,
    dead: false,
    skills: defaultSkillHud(build),
    chapterZone: null,
    chapterWave: 0,
    chapterWavesTotal: 0,
    chapterCleared: false,
    boss: null,
    provingTrials: [],
    provingMilestone: null,
    emberStreak: 0,
    emberStreakTimer: 0,
    riftDepth: 0,
  };
}

function markHubArrival(hub: HubState): HubState {
  return discoverCodex(discoverCodex(hub, 'story', 'oath'), 'story', 'cinderhold');
}

function createInitialState(): UiState {
  const settings = loadSettings();
  applyDocumentLang(settings.locale);
  const build = loadBuild();
  // D-19: show the current class's own proving best (legacy single best wave as fallback).
  const bestWave = bestWaveForClass(build.classId, loadBestWave());
  const profile = loadProfile();
  return {
    phase: 'intro',
    pauseOpen: false,
    buildOpen: false,
    inventoryOpen: false,
    dead: false,
    hud: makeInitialHud(bestWave, build, profile),
    settings,
    build,
    profile,
    quests: createInitialQuestState(),
    character: defaultCharacterMeta(),
    zoneId: 'hub',
    hub: createDefaultHubState(),
    chapter: createDefaultChapterState(),
    chapterClear: null,
    endingOpen: false,
    endingChosen: null,
    riftRun: null,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
    bossCard: null,
    achievements: loadAchievements(),
    weekly: loadWeekly(),
    subtitle: null,
    save: { hydrated: false, lastSavedAt: null, backend: saveBackend.kind },
    toast: null,
    banner: null,
    hurtTick: 0,
  };
}

let state: UiState = createInitialState();
let toastCounter = 0;
let bannerCounter = 0;
const listeners = new Set<() => void>();

function setState(next: UiState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

export function getUiState(): UiState {
  return state;
}

export function subscribeUi(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUi<T>(selector: (s: UiState) => T): T {
  return useSyncExternalStore(
    subscribeUi,
    () => selector(state),
    () => selector(state),
  );
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export function setPhase(phase: UiState['phase']): void {
  if (state.phase === phase) return;
  setState({ ...state, phase });
}

export function setPauseOpen(pauseOpen: boolean): void {
  if (state.pauseOpen === pauseOpen) return;
  setState({ ...state, pauseOpen });
}

export function setBuildOpen(buildOpen: boolean): void {
  if (state.buildOpen === buildOpen) return;
  setState({ ...state, buildOpen, inventoryOpen: buildOpen ? false : state.inventoryOpen });
}

export function setInventoryOpen(inventoryOpen: boolean): void {
  if (state.inventoryOpen === inventoryOpen) return;
  setState({ ...state, inventoryOpen, buildOpen: inventoryOpen ? false : state.buildOpen });
}

export function setDead(dead: boolean): void {
  if (state.dead === dead) return;
  setState({
    ...state,
    dead,
    pauseOpen: dead ? false : state.pauseOpen,
    buildOpen: dead ? false : state.buildOpen,
    inventoryOpen: dead ? false : state.inventoryOpen,
  });
}

export function setHud(hud: HudState): void {
  setState({ ...state, hud });
}

export function updateSettings(patch: Partial<Settings>): void {
  const settings: Settings = { ...state.settings, ...patch };
  persistSettings(settings);
  applyDocumentLang(settings.locale);
  setState({ ...state, settings });
}

export function pushToast(key: LocaleKey, vars?: Record<string, string | number>, tone: ToastState['tone'] = 'info'): void {
  toastCounter += 1;
  setState({ ...state, toast: { id: toastCounter, key, vars, tone } });
}

export function clearToast(id: number): void {
  if (state.toast?.id === id) {
    setState({ ...state, toast: null });
  }
}

export function pushBanner(key: LocaleKey, vars?: Record<string, string | number>): void {
  bannerCounter += 1;
  setState({ ...state, banner: { id: bannerCounter, key, vars } });
}

export function clearBanner(id: number): void {
  if (state.banner?.id === id) {
    setState({ ...state, banner: null });
  }
}

export function pulseHurt(): void {
  setState({ ...state, hurtTick: state.hurtTick + 1 });
}

export function recordBestWave(wave: number, classId: ClassId = state.build.classId): void {
  // D-19: track each class's proving best separately (the save's `bestWave` stays the overall best).
  const map = loadBestWaveByClass();
  const prev = map[classId] ?? 0;
  if (wave > prev) {
    map[classId] = wave;
    persistBestWaveByClass(map);
  }
  if (wave > loadBestWave()) persistBestWave(wave);
  // D-25 (D): Proving Grounds 3.0 exclusive titles at wave 30 / 50.
  for (const id of provingWaveAchievementsFor(wave)) unlockAchievementAction(id);
  if (classId !== state.build.classId || wave <= state.hud.bestWave) return;
  setState({ ...state, hud: { ...state.hud, bestWave: wave } });
  scheduleSave();
}

export function resetUiForNewRun(): void {
  setState({
    ...state,
    phase: 'playing',
    pauseOpen: false,
    buildOpen: false,
    inventoryOpen: false,
    dead: false,
    toast: null,
    banner: null,
    chapterClear: null,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
    bossCard: null,
    subtitle: null,
    hud: makeInitialHud(state.hud.bestWave, state.build, state.profile),
  });
}

let subtitleCounter = 0;
let bossCardCounter = 0;
let chapterClearCounter = 0;

/** D-22 (A2): show the boss intro / phase / defeat card (call on SimEvent only). */
export function pushBossCardAction(kind: BossCardState['kind'], boss: BossId, phase?: BossPhase): void {
  bossCardCounter += 1;
  setState({ ...state, bossCard: { id: bossCardCounter, kind, boss, phase } });
}

export function clearBossCardAction(id: number): void {
  if (state.bossCard?.id === id) setState({ ...state, bossCard: null });
}

/** D-23 (B): unlock an achievement (idempotent) and show a loot toast. */
export function unlockAchievementAction(id: AchievementId): boolean {
  const def = achievementById(id);
  if (!def || state.achievements.unlocked.includes(id)) return false;
  const next: AchievementState = {
    ...state.achievements,
    unlocked: [...state.achievements.unlocked, id],
  };
  persistAchievements(next);
  setState({ ...state, achievements: next });
  pushToast('banner.achievement', { name: translate(state.settings.locale, def.nameKey) }, 'loot');
  return true;
}

/** D-23 (B): count an elite kill and unlock elite-kill achievements at 1 / 10. */
export function recordEliteKillAction(): void {
  const next: AchievementState = { ...state.achievements, eliteKills: state.achievements.eliteKills + 1 };
  persistAchievements(next);
  const weekly = advanceWeekly(state.weekly, 'elite', 1);
  setState({ ...state, achievements: next, weekly });
  for (const id of eliteKillAchievementsFor(next.eliteKills)) unlockAchievementAction(id);
}

export function selectTitleAction(titleId: string | null): void {
  if (titleId && (!state.achievements.unlocked.includes(titleId) || !achievementById(titleId))) return;
  const next: AchievementState = { ...state.achievements, titleId };
  persistAchievements(next);
  setState({ ...state, achievements: next });
}

export function checkGearAchievementsAction(): void {
  const eq = state.profile.equipment;
  if (Object.values(eq).some((item) => item?.rarity === 'legendary')) unlockAchievementAction('legendKeeper');
  if (equippedSetCounts(eq).some((entry) => entry.pieces >= 4)) unlockAchievementAction('setCollector');
}

export function checkChapterAchievementsAction(): void {
  const c = state.chapter;
  if (c.ch1Cleared && c.ch2Cleared && c.ch3Cleared && c.ch4Cleared) unlockAchievementAction('worldWalker');
}

export function checkRiftAchievementAction(tier: number): void {
  if (tier >= 5) unlockAchievementAction('riftVeteran');
}

/** D-5: show a boss telegraph subtitle (call on SimEvent only, never per frame). */
export function pushSubtitleAction(key: LocaleKey, vars?: Record<string, string | number>, durationMs?: number): void {
  subtitleCounter += 1;
  setState({ ...state, subtitle: { id: subtitleCounter, key, vars, ...(durationMs ? { durationMs } : {}) } });
}

export function clearSubtitleAction(id: number): void {
  if (state.subtitle?.id === id) setState({ ...state, subtitle: null });
}

/**
 * D-5 / D-7: settle a chapter after its boss falls (defaults to Chapter 1). Grants gold / XP /
 * materials / a guaranteed item once per defeat (guarded by `chapterClear`), records the clear,
 * unlocks that chapter's codex stories and opens the settlement dialog.
 */
export function completeChapterAction(chapterId: ChapterId = 'ch1'): ChapterClearSummary | null {
  if (state.chapterClear) return state.chapterClear;
  const firstClear = !isChapterCleared(state.chapter, chapterId);
  const res = grantChapterClear(
    state.build,
    state.profile,
    state.chapter,
    state.character.createdAt,
    difficultyDef(state.character.difficulty).rewardMult * cycleDef(state.chapter.cycle).rewardMult,
    chapterId,
  );
  persistBuild(res.build);
  persistProfile(res.profile);
  chapterClearCounter += 1;
  const summary: ChapterClearSummary = {
    id: chapterClearCounter,
    chapterId,
    firstClear,
    clears: chapterClearCount(res.chapter, chapterId),
    level: res.build.level,
    reward: res.reward,
    paragonGained: res.reward.paragonGained,
    paragon: res.build.paragon ?? 0,
  };
  let hub = state.hub;
  for (const storyId of CHAPTER_DEFS[chapterId].codexStory) hub = discoverCodex(hub, 'story', storyId);
  setState({
    ...state,
    build: res.build,
    profile: res.profile,
    chapter: res.chapter,
    hub,
    chapterClear: summary,
  });
  checkChapterAchievementsAction();
  void requestSaveNow();
  return summary;
}

/**
 * D-5 / D-7 / D-9: close the settlement dialog. Chapters 1–3 return straight to Cinderhold;
 * Chapter 4 opens the three-ending choice at the Ashen Throne first.
 */
export function leaveChapterClearAction(): void {
  const cleared = state.chapterClear;
  if (cleared?.chapterId === 'ch4') {
    setState({ ...state, chapterClear: null, subtitle: null, endingOpen: true, endingChosen: null });
    return;
  }
  setState({ ...state, chapterClear: null, subtitle: null });
  setZoneAction('hub');
}

/** D-9: confirm an ending at the Ashen Throne (records the latest ending + collection and saves). */
export function chooseEndingAction(ending: EndingId): void {
  const nextChapter = recordEnding(state.chapter, ending);
  setState({ ...state, chapter: nextChapter, endingOpen: true, endingChosen: ending });
  void requestSaveNow();
}

/** D-9: leave the ending dialog (after confirming or skipping) and return to Cinderhold. */
export function leaveEndingAction(): void {
  setState({ ...state, endingOpen: false, endingChosen: null });
  setZoneAction('hub');
}

// ---------------------------------------------------------------------------
// D-10 — Gloam Rifts & re-oath cycles
// ---------------------------------------------------------------------------

let riftClearCounter = 0;

/** Start a Gloam Rift run at the chosen tier (must be unlocked; rolls a deterministic run). */
export function startRiftAction(tier: number, oathStone: RiftOathStoneId | null = null): boolean {
  const t = clampRiftTier(tier);
  if (!isRiftTierUnlocked(state.chapter, t)) return false;
  const run = rollRiftRun({
    characterSeed: state.character.createdAt,
    attempt: state.chapter.riftClears,
    tier: t,
    oathStone,
  });
  setState({
    ...state,
    zoneId: 'rift',
    riftRun: run,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
    pauseOpen: false,
    buildOpen: false,
    inventoryOpen: false,
    toast: null,
    banner: null,
    bossCard: null,
    subtitle: null,
    chapterClear: null,
    endingOpen: false,
    endingChosen: null,
  });
  void requestSaveNow();
  return true;
}

/**
 * Settle the active rift run when the echo boss falls (grants rewards, records best tier + clears).
 * D-25 (D): also settles a banked / extracted run (`extracted: true`) with the depth stacks reached.
 */
export function completeRiftAction(opts: { extracted?: boolean; depth?: number } = {}): RiftClearSummary | null {
  if (state.riftClear) return state.riftClear;
  const run = state.riftRun;
  if (!run || state.zoneId !== 'rift') return null;
  const cycle = cycleDef(state.chapter.cycle);
  const res = grantRiftClear(
    state.build,
    state.profile,
    state.chapter,
    run,
    difficultyDef(state.character.difficulty).rewardMult * cycle.rewardMult,
    cycle.lootIlvlBonus,
    opts,
  );
  persistBuild(res.build);
  persistProfile(res.profile);
  riftClearCounter += 1;
  const summary: RiftClearSummary = {
    id: riftClearCounter,
    tier: run.tier,
    bossId: run.bossId,
    arenaId: run.arenaId,
    affixes: [...run.affixes],
    firstClear: res.firstClear,
    bestTier: res.bestTier,
    clears: res.chapter.riftClears,
    level: res.build.level,
    reward: res.reward,
    depth: res.reward.depth,
    extracted: res.reward.extracted,
    oathStone: res.reward.oathStone,
    paragonGained: res.reward.paragonGained,
    paragon: res.reward.paragon,
  };
  const weekly = res.reward.extracted ? state.weekly : advanceWeekly(state.weekly, 'riftClear', 1);
  setState({
    ...state,
    build: res.build,
    profile: res.profile,
    chapter: res.chapter,
    riftClear: summary,
    riftChoice: null,
    riftChoiceDecision: null,
    weekly,
  });
  if (!summary.extracted) checkRiftAchievementAction(summary.tier);
  void requestSaveNow();
  return summary;
}

/** Close the rift settlement dialog and return to Cinderhold (also clears the active run). */
export function leaveRiftClearAction(): void {
  if (!state.riftClear) return;
  setState({ ...state, riftClear: null, riftChoice: null, riftChoiceDecision: null, subtitle: null });
  setZoneAction('hub');
}

// ---- D-25 (D) Rift 2.0 stability / deepen choice actions ----

let riftChoiceDecisionCounter = 0;

/** Open the post-wave stability / deepen choice (called from GameScene on `rift-choice`). */
export function presentRiftChoiceAction(payload: { wave: number; total: number; depth: number }): void {
  const run = state.riftRun;
  if (!run || state.zoneId !== 'rift' || state.riftClear) return;
  setState({
    ...state,
    riftChoice: {
      wave: payload.wave,
      total: payload.total,
      depth: payload.depth,
      tier: run.tier,
      arenaId: run.arenaId,
    },
    riftChoiceDecision: null,
  });
}

/** Resolve the stability / deepen dialog: `deepen` continues, `bank` extracts with current rewards. */
export function decideRiftChoiceAction(choice: 'deepen' | 'bank'): void {
  if (!state.riftChoice) return;
  riftChoiceDecisionCounter += 1;
  setState({
    ...state,
    riftChoice: null,
    riftChoiceDecision: { id: riftChoiceDecisionCounter, choice },
  });
}

/** Acknowledge a decision once GameScene has forwarded it to the live simulation. */
export function ackRiftChoiceDecisionAction(id: number): void {
  if (state.riftChoiceDecision?.id !== id) return;
  setState({ ...state, riftChoiceDecision: null });
}

// ---- D-25 (D) weekly contracts claim ----

/** Claim a completed weekly contract and apply its rewards (gold / XP incl. paragon / materials). */
export function claimWeeklyAction(
  contractId: string,
): { ok: boolean; contractId?: string; levelsGained?: number; paragonGained?: number } {
  const week = currentWeekKey();
  const base = state.weekly.week === week ? state.weekly : normalizeWeeklyState(null, week);
  const contracts = rollWeeklyContracts(week);
  const res = claimWeeklyState(base, contracts, contractId);
  if (!res.ok || !res.contract) {
    if (base !== state.weekly) {
      persistWeekly(base);
      setState({ ...state, weekly: base });
    }
    return { ok: false };
  }
  const contract = res.contract;
  let build = state.build;
  let profile = state.profile;
  let levels = 0;
  let paragonGained = 0;
  if (contract.reward.xp) {
    const gained = grantXpToBuild(build, contract.reward.xp);
    build = gained.build;
    levels = gained.levelsGained;
    paragonGained = gained.paragonGained;
  }
  if (contract.reward.gold) profile = addGold(profile, contract.reward.gold);
  if (contract.reward.emberDust) profile = addMaterial(profile, 'emberDust', contract.reward.emberDust);
  if (contract.reward.shard) profile = addMaterial(profile, 'shard', contract.reward.shard);
  if (contract.reward.gloamResidue) profile = addMaterial(profile, 'gloamResidue', contract.reward.gloamResidue);
  if (build !== state.build) persistBuild(build);
  if (profile !== state.profile) persistProfile(profile);
  persistWeekly(res.state);
  setState({ ...state, build, profile, weekly: res.state });
  scheduleSave();
  return { ok: true, contractId: contract.id, levelsGained: levels, paragonGained };
}

/** D-10: begin the next re-oath cycle (New Game+); keeps hero/gear/stash/endings/rift progress. */
export function reoathAction(): boolean {
  if (!canReoath(state.chapter)) return false;
  const next = reoathChapter(state.chapter);
  if (!next) return false;
  setState({
    ...state,
    chapter: next,
    zoneId: 'hub',
    riftRun: null,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
    chapterClear: null,
    endingOpen: false,
    endingChosen: null,
    bossCard: null,
    subtitle: null,
  });
  pushBanner('banner.reoath', { cycle: next.cycle });
  void requestSaveNow();
  return true;
}

// ---------------------------------------------------------------------------
// Profile (gold, materials, inventory, equipment) — persisted to localStorage
// during P2B; P2C moves this into the versioned IndexedDB save.
// ---------------------------------------------------------------------------

function updateProfile(next: ProfileState): void {
  if (next === state.profile) return;
  persistProfile(next);
  setState({ ...state, profile: next });
  scheduleSave();
}

export function getGearStats(): GearStats {
  return equipmentToGear(state.profile.equipment);
}

export function addGoldAction(amount: number): void {
  updateProfile(addGold(state.profile, amount));
}

export function addMaterialAction(material: MaterialId, amount: number): void {
  updateProfile(addMaterial(state.profile, material, amount));
}

export function pickupItemAction(item: ItemInstance): boolean {
  const res = addLootItem(state.profile, item);
  if (!res.added) return false;
  updateProfile(res.profile);
  checkGearAchievementsAction();
  return true;
}

export function equipItemAction(uid: string): { ok: boolean; reason?: string; slot?: EquipSlot } {
  const res = equipFromInventory(state.profile, uid);
  if (!res.ok) return { ok: false, reason: res.reason };
  updateProfile(res.profile);
  questEventAction('equip');
  checkGearAchievementsAction();
  return { ok: true, slot: res.slot };
}

export function unequipSlotAction(slot: EquipSlot): boolean {
  const res = unequipSlot(state.profile, slot);
  if (!res.ok) return false;
  updateProfile(res.profile);
  return true;
}

export function moveItemAction(uid: string, x: number, y: number): boolean {
  const next = moveItem(state.profile.inventory, uid, x, y);
  if (!next) return false;
  if (next !== state.profile.inventory) updateProfile({ ...state.profile, inventory: next });
  return true;
}

export function salvageItemAction(uid: string): boolean {
  const res = salvageItem(state.profile, uid);
  if (!res) return false;
  updateProfile(res.profile);
  return true;
}

export function sellItemAction(uid: string): boolean {
  const res = sellItem(state.profile, uid);
  if (!res) return false;
  updateProfile(res.profile);
  return true;
}

export function salvageJunkAction(): number {
  const res = salvageAllJunk(state.profile);
  if (res.count > 0) updateProfile(res.profile);
  return res.count;
}

// ---------------------------------------------------------------------------
// Build (skills, oath variants, talents, loadout) — persisted to localStorage
// during P2A/P2B; P2C moves this into the IndexedDB profile save.
// ---------------------------------------------------------------------------

export function updateBuild(next: BuildState): void {
  if (next === state.build) return;
  persistBuild(next);
  setState({ ...state, build: next });
  scheduleSave();
}

export function setLoadoutSlotAction(slot: LoadoutSlot, skillId: string): void {
  updateBuild(setLoadoutSlot(state.build, slot, skillId));
}

export function upgradeSkillAction(skillId: string): void {
  updateBuild(upgradeSkill(state.build, skillId));
}

export function chooseVariantAction(skillId: string, tier: VariantTier, variantId: string | null): void {
  updateBuild(chooseVariant(state.build, skillId, tier, variantId));
}

export function learnTalentAction(nodeId: string): void {
  updateBuild(learnTalent(state.build, nodeId));
}

// D-4: respec now lives with Sister Elowen in Cinderhold (respecAtElowenAction).

// ---------------------------------------------------------------------------
// P2C — Level / XP / attributes / quests
// ---------------------------------------------------------------------------

function grantXpToBuild(
  build: BuildState,
  amount: number,
): { build: BuildState; levelsGained: number; paragonGained: number } {
  if (amount <= 0) return { build, levelsGained: 0, paragonGained: 0 };
  // D-25 (D): XP at Lv 30 rolls over into paragon levels.
  const res = applyXpGainWithParagon(
    build.level,
    build.xp,
    build.paragon ?? 0,
    build.paragonXp ?? 0,
    amount,
  );
  const lv = res.levelsGained;
  const unchanged =
    res.level === build.level &&
    res.xp === build.xp &&
    res.paragon === (build.paragon ?? 0) &&
    res.paragonXp === (build.paragonXp ?? 0);
  return {
    build: unchanged
      ? build
      : {
          ...build,
          level: res.level,
          xp: res.xp,
          paragon: res.paragon,
          paragonXp: res.paragonXp,
          skillPoints: build.skillPoints + lv * LEVEL_REWARDS.skillPoints,
          talentPoints: build.talentPoints + lv * LEVEL_REWARDS.talentPoints,
          attributePoints: build.attributePoints + lv * LEVEL_REWARDS.attributePoints,
        },
    levelsGained: lv,
    paragonGained: res.paragonGained,
  };
}

/** Grant combat XP; returns the number of levels gained (0 when no level-up). */
export function gainXpAction(amount: number): number {
  const res = grantXpToBuild(state.build, amount);
  if (res.build === state.build) return 0;
  updateBuild(res.build);
  return res.levelsGained;
}

export function spendAttributeAction(attr: AttrId): void {
  updateBuild(spendAttribute(state.build, attr));
}

/**
 * Advance the quest state machine, grant rewards and announce completed quests.
 * `detail` filters quests with a `match` field (enemy kind / zone id / NPC id).
 */
export function questEventAction(event: QuestEventKind, detail?: string): QuestDef[] {
  const res = applyQuestEvent(state.quests, event, detail);
  // D-24 (C): bounties now also listen to exploration events (shrine / spring / cursedChest / breakable).
  const bountyHub = applyBountyEvent(state.hub, event as BountyEventKind);
  // D-25 (D): weekly contracts piggyback on the same gameplay events.
  const weeklyEvent = weeklyEventForQuest(event);
  const weekly = weeklyEvent ? advanceWeekly(state.weekly, weeklyEvent, 1) : state.weekly;
  if (res.quests === state.quests) {
    if (bountyHub !== state.hub || weekly !== state.weekly) {
      setState({ ...state, hub: bountyHub, weekly });
      scheduleSave();
    }
    return [];
  }
  let build = state.build;
  let profile = state.profile;
  for (const quest of res.completed) {
    if (quest.reward.xp) {
      const gained = grantXpToBuild(build, quest.reward.xp);
      build = gained.build;
    }
    if (quest.reward.gold) profile = addGold(profile, quest.reward.gold);
    if (quest.reward.emberDust) profile = addMaterial(profile, 'emberDust', quest.reward.emberDust);
    if (quest.reward.shard) profile = addMaterial(profile, 'shard', quest.reward.shard);
  }
  if (build !== state.build) persistBuild(build);
  if (profile !== state.profile) persistProfile(profile);
  const completed = res.completed;
  const last = completed[completed.length - 1];
  bannerCounter += 1;
  setState({
    ...state,
    build,
    profile,
    quests: res.quests,
    hub: bountyHub,
    weekly,
    banner: last
      ? { id: bannerCounter, key: 'banner.questComplete', vars: { name: translate(state.settings.locale, last.nameKey) } }
      : state.banner,
  });
  scheduleSave();
  return completed;
}

// ---------------------------------------------------------------------------
// D-4 — Cinderhold hub: zones, codex, bounties, shop, refine, stash, respec
// ---------------------------------------------------------------------------

/**
 * Travel between the hub, the proving ground and the Chapter 1 zones (ch1-a → ch1-b → ch1-boss).
 * Entering or leaving the hub autosaves; chapter progress is autosaved as well.
 */
export function setZoneAction(zone: ZoneId): void {
  // D-10: rifts are entered via startRiftAction (which rolls a run first); plain zone travel never enters them.
  if (zone === 'rift') return;
  if (state.zoneId === zone) return;
  const hub = zone === 'hub' ? markHubArrival(state.hub) : state.hub;
  setState({
    ...state,
    zoneId: zone,
    hub,
    pauseOpen: false,
    buildOpen: false,
    inventoryOpen: false,
    toast: null,
    banner: null,
    bossCard: null,
    subtitle: null,
    chapterClear: null,
    endingOpen: false,
    endingChosen: null,
    riftRun: null,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
  });
  void requestSaveNow();
}

export function codexDiscoverAction(category: CodexCategory, id: string): void {
  const next = discoverCodex(state.hub, category, id);
  if (next === state.hub) return;
  setState({ ...state, hub: next });
  scheduleSave();
}

export function acceptBountyAction(): { ok: boolean; reason?: HubFailReason; bountyId?: string } {
  const res = acceptBounty(state.hub);
  if (!res.ok) return { ok: false, reason: res.reason };
  setState({ ...state, hub: res.hub });
  scheduleSave();
  return { ok: true, bountyId: res.bounty.id };
}

export function claimBountyAction(): { ok: boolean; reason?: HubFailReason; bountyId?: string; levelsGained?: number } {
  const res = claimBounty(state.hub);
  if (!res.ok) return { ok: false, reason: res.reason };
  let build = state.build;
  let profile = state.profile;
  let levels = 0;
  if (res.reward.xp) {
    const gained = grantXpToBuild(build, res.reward.xp);
    build = gained.build;
    levels = gained.levelsGained;
  }
  if (res.reward.gold) profile = addGold(profile, res.reward.gold);
  if (res.reward.emberDust) profile = addMaterial(profile, 'emberDust', res.reward.emberDust);
  if (res.reward.shard) profile = addMaterial(profile, 'shard', res.reward.shard);
  if (build !== state.build) persistBuild(build);
  if (profile !== state.profile) persistProfile(profile);
  const hub = discoverCodex(res.hub, 'story', 'bell');
  setState({ ...state, build, profile, hub });
  scheduleSave();
  return { ok: true, bountyId: res.bounty.id, levelsGained: levels };
}

export function buyShopOfferAction(offerId: string): { ok: boolean; reason?: HubFailReason } {
  const stock = rollShopStock(state.character.createdAt, state.hub.shopRestock);
  const offer = stock.find((o) => o.id === offerId);
  if (!offer) return { ok: false, reason: 'notFound' };
  const res = buyShopOffer(state.profile, state.hub, offer);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true };
}

export function restockShopAction(): { ok: boolean; reason?: HubFailReason } {
  const res = restockShop(state.profile, state.hub);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true };
}

export function refineItemAction(uid: string): { ok: boolean; reason?: HubFailReason; level?: number } {
  const res = refineItem(state.profile, uid);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile });
  scheduleSave();
  return { ok: true, level: res.level };
}

export function gloamRerollAction(
  uid: string,
  lockedIndex: number | null | readonly number[] = null,
): { ok: boolean; reason?: HubFailReason; item?: ItemInstance } {
  const res = gloamRerollItem(state.profile, state.hub, uid, state.character.createdAt, lockedIndex);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true, item: res.item };
}

/** D-19: reroll exactly one chosen affix (targeted Gloam reroll). */
export function gloamTargetRerollAction(
  uid: string,
  affixIndex: number,
): { ok: boolean; reason?: HubFailReason; item?: ItemInstance; affixIndex?: number } {
  const res = gloamRerollSingleItem(state.profile, state.hub, uid, affixIndex, state.character.createdAt);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true, item: res.item, affixIndex: res.affixIndex };
}

export function gloamExchangeAction(packId: string): {
  ok: boolean;
  reason?: HubFailReason;
  packId?: string;
  item?: ItemInstance;
} {
  const res = gloamExchange(state.profile, state.hub, packId, state.character.createdAt);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true, packId: res.pack.id, item: res.item };
}

export function gloamAscendAction(
  uid: string,
  affixIndex: number,
): { ok: boolean; reason?: HubFailReason; item?: ItemInstance; affixId?: string; tier?: number; value?: number } {
  const res = gloamAscendAffix(state.profile, state.hub, uid, affixIndex, state.character.createdAt);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true, item: res.item, affixId: res.affixId, tier: res.tier, value: res.value };
}

export function depositStashAction(uid: string): { ok: boolean; reason?: HubFailReason } {
  const res = depositToStash(state.profile, state.hub, uid);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true };
}

export function withdrawStashAction(uid: string): { ok: boolean; reason?: HubFailReason } {
  const res = withdrawFromStash(state.profile, state.hub, uid);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistProfile(res.profile);
  setState({ ...state, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true };
}

export function respecAtElowenAction(): { ok: boolean; reason?: HubFailReason; cost?: number; free?: boolean } {
  const res = respecAtElowen(state.build, state.profile, state.hub);
  if (!res.ok) return { ok: false, reason: res.reason };
  persistBuild(res.build);
  if (res.profile !== state.profile) persistProfile(res.profile);
  setState({ ...state, build: res.build, profile: res.profile, hub: res.hub });
  scheduleSave();
  return { ok: true, cost: res.cost, free: res.free };
}

// ---------------------------------------------------------------------------
// P2C — Versioned persistence (IndexedDB autosave slot + 2 manual slots,
// export / import, clear with confirmation)
// ---------------------------------------------------------------------------

let saveTimer: number | null = null;
let dirty = false;
let hydrateStarted = false;

function currentSaveData(): SaveData {
  return makeSaveData({
    build: state.build,
    profile: state.profile,
    bestWave: state.hud.bestWave,
    quests: state.quests,
    character: state.character,
    // D-10: an active rift run is transient — reloading in a rift returns to Cinderhold.
    zoneId: state.zoneId === 'rift' ? 'hub' : state.zoneId,
    hub: state.hub,
    chapter: state.chapter,
  });
}

function scheduleSave(): void {
  if (typeof window === 'undefined') return;
  dirty = true;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void autosaveNow();
  }, 900);
}

/** Flush pending changes into the autosave slot (slot1). */
export async function autosaveNow(): Promise<boolean> {
  if (!dirty) return false;
  dirty = false;
  const data = currentSaveData();
  try {
    await saveBackend.save(AUTOSAVE_SLOT, data);
    setState({ ...state, save: { ...state.save, lastSavedAt: data.savedAt, hydrated: true } });
    return true;
  } catch {
    dirty = true;
    return false;
  }
}

/** Force an immediate autosave regardless of the dirty flag. */
export async function requestSaveNow(): Promise<boolean> {
  dirty = true;
  return autosaveNow();
}

function applySaveData(save: SaveData): void {
  persistBuild(save.build);
  persistProfile(save.profile);
  persistBestWave(Math.max(loadBestWave(), save.bestWave));
  // D-19: per-class proving best (legacy saves without a class record seed the class from the overall best wave).
  seedBestWaveForClass(save.build.classId, save.bestWave);
  const baseHud = makeInitialHud(bestWaveForClass(save.build.classId, save.bestWave), save.build, save.profile);
  const hub = save.zoneId === 'hub' ? markHubArrival(save.hub) : save.hub;
  setState({
    ...state,
    build: save.build,
    profile: save.profile,
    quests: save.quests,
    character: save.character,
    zoneId: save.zoneId === 'rift' ? 'hub' : save.zoneId,
    hub,
    chapter: normalizeChapterState(save.chapter),
    chapterClear: null,
    endingOpen: false,
    endingChosen: null,
    riftRun: null,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
    bossCard: null,
    subtitle: null,
    dead: false,
    pauseOpen: false,
    buildOpen: false,
    inventoryOpen: false,
    toast: null,
    banner: null,
    hud: baseHud,
    save: { ...state.save, hydrated: true, lastSavedAt: save.savedAt },
  });
}

/**
 * Startup hydration: load the IndexedDB autosave; if none exists, migrate the
 * legacy P2A/P2B localStorage blobs (build/profile/bestWave) into a v2 save.
 */
export async function hydrateFromSave(): Promise<void> {
  if (hydrateStarted) return;
  hydrateStarted = true;
  let loaded: SaveData | null = null;
  try {
    loaded = await saveBackend.load(AUTOSAVE_SLOT);
  } catch {
    loaded = null;
  }
  if (!loaded) {
    let hasLegacy = false;
    try {
      hasLegacy =
        typeof window !== 'undefined' &&
        Boolean(window.localStorage.getItem(BUILD_KEY) || window.localStorage.getItem(PROFILE_KEY));
    } catch {
      hasLegacy = false;
    }
    if (hasLegacy) {
      const migrated = makeSaveData({
        build: state.build,
        profile: state.profile,
        bestWave: state.hud.bestWave,
        quests: state.quests,
        character: state.character,
        zoneId: 'hub',
        hub: markHubArrival(state.hub),
      });
      try {
        await saveBackend.save(AUTOSAVE_SLOT, migrated);
        loaded = migrated;
      } catch {
        loaded = null;
      }
    }
  }
  if (loaded) {
    applySaveData(loaded);
  } else {
    setState({ ...state, save: { ...state.save, hydrated: true } });
  }
}

export async function saveSlotAction(slot: SaveSlotId): Promise<boolean> {
  dirty = false;
  const data = currentSaveData();
  try {
    await saveBackend.save(slot, data);
    if (slot === AUTOSAVE_SLOT) {
      setState({ ...state, save: { ...state.save, lastSavedAt: data.savedAt, hydrated: true } });
    }
    return true;
  } catch {
    dirty = true;
    return false;
  }
}

export async function loadSlotAction(slot: SaveSlotId): Promise<boolean> {
  let save: SaveData | null = null;
  try {
    save = await saveBackend.load(slot);
  } catch {
    return false;
  }
  if (!save) return false;
  if (slot !== AUTOSAVE_SLOT) {
    try {
      await saveBackend.save(AUTOSAVE_SLOT, save);
    } catch {
      // Loading still applies in memory even if writing the autosave copy fails.
    }
  }
  applySaveData(save);
  return true;
}

export async function deleteSlotAction(slot: SaveSlotId): Promise<void> {
  try {
    await saveBackend.delete(slot);
  } catch {
    // Ignore storage failures; the UI re-lists afterwards.
  }
  if (slot === AUTOSAVE_SLOT) {
    setState({ ...state, save: { ...state.save, lastSavedAt: null } });
  }
}

export async function listSaveSummaries(): Promise<Partial<Record<SaveSlotId, SaveSummary>>> {
  try {
    const all = await saveBackend.list();
    const out: Partial<Record<SaveSlotId, SaveSummary>> = {};
    for (const [slot, save] of Object.entries(all)) {
      if (save) out[slot as SaveSlotId] = summarizeSave(slot as SaveSlotId, save);
    }
    return out;
  } catch {
    return {};
  }
}

export function exportSaveJson(): string {
  return serializeSave(currentSaveData());
}

export type ImportSaveResult = { ok: true } | { ok: false; error: ImportError | 'storage' };

export async function importSaveJson(json: string): Promise<ImportSaveResult> {
  const parsed = parseImport(json);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  dirty = false;
  applySaveData(parsed.save);
  try {
    await saveBackend.save(AUTOSAVE_SLOT, parsed.save);
  } catch {
    return { ok: false, error: 'storage' };
  }
  return { ok: true };
}

/** Clear the autosave and reset build, profile and quest progress to a fresh character. */
export async function clearCurrentSaveAction(): Promise<void> {
  try {
    await saveBackend.delete(AUTOSAVE_SLOT);
  } catch {
    // Ignore; state is reset in memory regardless.
  }
  dirty = false;
  const build = createDefaultBuild();
  const profile = createDefaultProfile();
  const quests = createInitialQuestState();
  const character = defaultCharacterMeta();
  const hub = markHubArrival(createDefaultHubState());
  persistBuild(build);
  persistProfile(profile);
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(BEST_WAVE_KEY);
  } catch {
    // Ignore storage failures.
  }
  setState({
    ...state,
    build,
    profile,
    quests,
    character,
    zoneId: 'hub',
    hub,
    chapter: createDefaultChapterState(),
    chapterClear: null,
    endingOpen: false,
    endingChosen: null,
    riftRun: null,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
    bossCard: null,
    subtitle: null,
    dead: false,
    pauseOpen: false,
    buildOpen: false,
    inventoryOpen: false,
    hud: makeInitialHud(0, build, profile),
    save: { ...state.save, lastSavedAt: null, hydrated: true },
  });
}

export interface NewCharacterOptions {
  classId: ClassId;
  name: string;
  difficulty: DifficultyId;
}

/**
 * Create a fresh character of the chosen class in a save slot. The autosave
 * slot (slot1) always follows the active character, so creating in slot2/3
 * also writes the same fresh save to slot1.
 */
export async function createCharacterAction(slot: SaveSlotId, opts: NewCharacterOptions): Promise<boolean> {
  dirty = false;
  const now = Date.now();
  const build = createDefaultBuild(opts.classId);
  const profile = createDefaultProfile();
  const quests = createInitialQuestState();
  const character: CharacterMeta = {
    name: opts.name.trim().slice(0, MAX_NAME_LENGTH),
    difficulty: opts.difficulty,
    createdAt: now,
  };
  const hub = markHubArrival(createDefaultHubState());
  const data = makeSaveData({ build, profile, bestWave: 0, quests, character, zoneId: 'hub', hub }, now);
  try {
    await saveBackend.save(slot, data);
  } catch {
    dirty = true;
    return false;
  }
  if (slot !== AUTOSAVE_SLOT) {
    // The autosave slot follows the active character. Before replacing it, park the
    // previous autosave in a free manual slot so the old character is never lost silently.
    try {
      const prevAuto = await saveBackend.load(AUTOSAVE_SLOT);
      if (prevAuto && prevAuto.savedAt !== data.savedAt) {
        for (const alt of SAVE_SLOTS) {
          if (alt === AUTOSAVE_SLOT || alt === slot) continue;
          const existing = await saveBackend.load(alt).catch(() => null);
          if (!existing) {
            await saveBackend.save(alt, prevAuto);
            break;
          }
        }
      }
    } catch {
      // Best-effort backup only.
    }
    try {
      await saveBackend.save(AUTOSAVE_SLOT, data);
    } catch {
      // The manual slot holds the character; autosave will retry on the next change.
    }
  }
  persistBuild(build);
  persistProfile(profile);
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(BEST_WAVE_KEY);
  } catch {
    // Ignore storage failures.
  }
  setState({
    ...state,
    build,
    profile,
    quests,
    character,
    zoneId: 'hub',
    hub,
    chapter: createDefaultChapterState(),
    chapterClear: null,
    endingOpen: false,
    endingChosen: null,
    riftRun: null,
    riftClear: null,
    riftChoice: null,
    riftChoiceDecision: null,
    bossCard: null,
    subtitle: null,
    dead: false,
    pauseOpen: false,
    buildOpen: false,
    inventoryOpen: false,
    hud: makeInitialHud(0, build, profile),
    save: { ...state.save, lastSavedAt: data.savedAt, hydrated: true },
  });
  return true;
}
