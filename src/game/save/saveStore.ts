import { normalizeBuild, type BuildState } from '../../content/build';
import { isClassId, type ClassId } from '../../content/classes';
import { DIFFICULTY_IDS, isDifficultyId, type DifficultyId } from '../../content/difficulty';
import { normalizeProfile, type ProfileState } from '../sim/inventory';
import { completedQuestCount, createInitialQuestState, normalizeQuests, type QuestState } from '../sim/quests';
import { normalizeHubState, normalizeZoneId, type HubState, type ZoneId } from '../sim/hub';
import { normalizeChapterState, type ChapterState } from '../sim/chapter';

/**
 * Versioned save data.
 *  v0: legacy P2A/P2B localStorage blobs ({ build, profile, bestWave }, no version field)
 *  v1: first unified save shape (build + profile + bestWave)
 *  v2: adds quest state (and level/XP/attribute fields inside build)
 *  v3: multi-class builds (classId can be ironbound / gloamhunter / cinderweaver) + character meta (name, difficulty)
 *  v4: adds the Cinderhold hub (zoneId + hub state: stash, codex, shop, respec count, bounty)
 *      + D-5 additive field `chapter` (Chapter 1 clear progress) and chapter zone ids; still v4-compatible.
 */
export const SAVE_VERSION = 4;
export const SAVE_SLOTS = ['slot1', 'slot2', 'slot3'] as const;
export type SaveSlotId = (typeof SAVE_SLOTS)[number];
export const AUTOSAVE_SLOT: SaveSlotId = 'slot1';

export { DIFFICULTY_IDS };
export type { DifficultyId };

export interface CharacterMeta {
  /** Empty string means "use the localized default name". */
  name: string;
  difficulty: DifficultyId;
  createdAt: number;
}

export const MAX_NAME_LENGTH = 16;

export function defaultCharacterMeta(createdAt = 0): CharacterMeta {
  return { name: '', difficulty: 'wayfarer', createdAt };
}

export function normalizeCharacterMeta(raw: unknown, fallbackCreatedAt = 0): CharacterMeta {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaultCharacterMeta(fallbackCreatedAt);
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, MAX_NAME_LENGTH) : '';
  const difficulty: DifficultyId = isDifficultyId(obj.difficulty) ? obj.difficulty : 'wayfarer';
  const createdAt =
    typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) && obj.createdAt > 0
      ? obj.createdAt
      : fallbackCreatedAt;
  return { name, difficulty, createdAt };
}

export interface SaveData {
  version: number;
  savedAt: number;
  build: BuildState;
  profile: ProfileState;
  bestWave: number;
  quests: QuestState;
  character: CharacterMeta;
  /** Active zone: Cinderhold hub, the Ashen Proving Ground, or a Chapter 1 zone (ch1-a / ch1-b / ch1-boss). */
  zoneId: ZoneId;
  /** Hub-only persistent state (stash, codex, shop shelf, respec counter, bounty). */
  hub: HubState;
  /** D-5: Chapter 1 clear progress (additive inside v4; older saves default to uncleared). */
  chapter: ChapterState;
}

export interface SaveSummary {
  slot: SaveSlotId;
  classId: ClassId;
  name: string;
  difficulty: DifficultyId;
  level: number;
  gold: number;
  bestWave: number;
  savedAt: number;
  completedQuests: number;
  itemCount: number;
}

export interface SaveParts {
  build: BuildState;
  profile: ProfileState;
  bestWave: number;
  quests: QuestState;
  character: CharacterMeta;
  zoneId: ZoneId;
  hub: HubState;
  chapter: ChapterState;
}

export function makeSaveData(parts: Partial<SaveParts> = {}, savedAt = Date.now()): SaveData {
  return {
    version: SAVE_VERSION,
    savedAt,
    build: normalizeBuild(parts.build ?? {}),
    profile: normalizeProfile(parts.profile ?? null),
    bestWave: Math.max(0, Math.floor(parts.bestWave ?? 0)),
    quests: normalizeQuests(parts.quests ?? createInitialQuestState()),
    character: normalizeCharacterMeta(parts.character, savedAt),
    zoneId: normalizeZoneId(parts.zoneId),
    hub: normalizeHubState(parts.hub),
    chapter: normalizeChapterState(parts.chapter),
  };
}

export function serializeSave(save: SaveData): string {
  return JSON.stringify(save, null, 2);
}

export function summarizeSave(slot: SaveSlotId, save: SaveData): SaveSummary {
  const classId: ClassId = isClassId(save.build.classId) ? save.build.classId : 'ironbound';
  return {
    slot,
    classId,
    name: save.character.name,
    difficulty: save.character.difficulty,
    level: save.build.level,
    gold: save.profile.gold,
    bestWave: save.bestWave,
    savedAt: save.savedAt,
    completedQuests: completedQuestCount(save.quests),
    itemCount: save.profile.inventory.items.length,
  };
}

/**
 * Migrate any older save shape to the current version.
 * Returns null when the payload is unrecognizable or comes from a newer version.
 */
export function migrateSave(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const outer = raw as Record<string, unknown>;
  // Accept both bare saves and wrapper records ({ slot, ...save } or { data: {...} }).
  const src = (
    outer.data && typeof outer.data === 'object' && !Array.isArray(outer.data) ? outer.data : outer
  ) as Record<string, unknown>;

  const version = typeof src.version === 'number' && Number.isFinite(src.version) ? Math.floor(src.version) : 0;
  if (version > SAVE_VERSION) return null;
  const looksLikeSave = 'build' in src || 'profile' in src || 'quests' in src || 'version' in src;
  if (!looksLikeSave) return null;
  if (!src.build && !src.profile && !src.quests) return null;

  // Each step upgrades the shape; normalizeBuild/normalizeProfile/normalizeQuests fill new defaults,
  // so old v0/v1/v2 payloads migrate cleanly through the same pipeline.
  let buildSrc = src.build;
  let profileSrc = src.profile;
  let questsSrc = src.quests;
  let bestWave = typeof src.bestWave === 'number' && Number.isFinite(src.bestWave) ? Math.max(0, Math.floor(src.bestWave)) : 0;
  let savedAt = typeof src.savedAt === 'number' && Number.isFinite(src.savedAt) ? src.savedAt : Date.now();

  if (version < 2) {
    // v0/v1 → v2+: add quest state + level/XP/attribute defaults (handled inside normalize*).
    questsSrc = questsSrc ?? createInitialQuestState();
    buildSrc = buildSrc ?? undefined;
    profileSrc = profileSrc ?? null;
    bestWave = Math.max(0, bestWave);
    savedAt = savedAt || Date.now();
  }
  if (version < 3) {
    // v2 → v3: multi-class builds (missing classId ⇒ ironbound) + character meta defaults.
    buildSrc = buildSrc ?? undefined;
  }
  if (version < 4) {
    // v3 → v4: Cinderhold hub state. Old saves start in the hub with an empty stash/codex/bounty.
    // normalizeZoneId / normalizeHubState fill the defaults below.
  }

  const build = normalizeBuild(buildSrc);
  const profile = normalizeProfile(profileSrc);
  const quests = normalizeQuests(questsSrc);
  const character = normalizeCharacterMeta(src.character, savedAt);
  const zoneId = normalizeZoneId(src.zoneId);
  const hub = normalizeHubState(src.hub);
  // v4 additive (D-5): chapter progress is filled with defaults for older v0–v4 saves.
  const chapter = normalizeChapterState(src.chapter);
  return { version: SAVE_VERSION, savedAt, build, profile, bestWave, quests, character, zoneId, hub, chapter };
}

export type ImportError = 'invalidJson' | 'invalidData' | 'newerVersion';

export function parseImport(json: string): { ok: true; save: SaveData } | { ok: false; error: ImportError } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'invalidJson' };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'invalidData' };
  const obj = raw as Record<string, unknown>;
  const inner = obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : obj;
  if (typeof inner.version === 'number' && inner.version > SAVE_VERSION) return { ok: false, error: 'newerVersion' };
  const save = migrateSave(raw);
  if (!save) return { ok: false, error: 'invalidData' };
  return { ok: true, save };
}

// ---------------------------------------------------------------------------
// Storage backends
// ---------------------------------------------------------------------------

export interface SaveBackend {
  readonly kind: 'indexeddb' | 'memory';
  load(slot: SaveSlotId): Promise<SaveData | null>;
  save(slot: SaveSlotId, data: SaveData): Promise<void>;
  delete(slot: SaveSlotId): Promise<void>;
  list(): Promise<Partial<Record<SaveSlotId, SaveData>>>;
}

export interface MemoryBackend extends SaveBackend {
  dump(): Record<string, SaveData | undefined>;
}

export function createMemoryBackend(): MemoryBackend {
  const store = new Map<string, SaveData>();
  return {
    kind: 'memory',
    dump: () => Object.fromEntries(store.entries()),
    async load(slot) {
      const raw = store.get(slot);
      if (!raw) return null;
      return migrateSave(raw);
    },
    async save(slot, data) {
      store.set(slot, JSON.parse(JSON.stringify(data)) as SaveData);
    },
    async delete(slot) {
      store.delete(slot);
    },
    async list() {
      const out: Partial<Record<SaveSlotId, SaveData>> = {};
      for (const slot of SAVE_SLOTS) {
        const raw = store.get(slot);
        if (raw) out[slot] = migrateSave(raw) ?? undefined;
      }
      return out;
    },
  };
}

const DB_NAME = 'duskhollow-saves';
const DB_VERSION = 1;
const STORE_NAME = 'saves';

function openDb(idb: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = idb.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'slot' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
    req.onblocked = () => reject(new Error('IndexedDB open blocked'));
  });
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

export function createIndexedDbBackend(idb: IDBFactory = globalThis.indexedDB): SaveBackend {
  async function withStore<T>(
    mode: IDBTransactionMode,
    run: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const db = await openDb(idb);
    try {
      const tx = db.transaction(STORE_NAME, mode);
      const result = await requestToPromise(run(tx.objectStore(STORE_NAME)));
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
      });
      return result;
    } finally {
      db.close();
    }
  }

  return {
    kind: 'indexeddb',
    async load(slot) {
      const record = await withStore('readonly', (store) => store.get(slot) as IDBRequest<unknown>);
      return record ? migrateSave(record) : null;
    },
    async save(slot, data) {
      await withStore('readwrite', (store) => store.put({ slot, ...data }) as IDBRequest<IDBValidKey>);
    },
    async delete(slot) {
      await withStore('readwrite', (store) => store.delete(slot) as IDBRequest<undefined>);
    },
    async list() {
      const all = await withStore('readonly', (store) => store.getAll() as IDBRequest<unknown[]>);
      const out: Partial<Record<SaveSlotId, SaveData>> = {};
      for (const record of all) {
        const slot = (record as { slot?: string }).slot;
        if (!slot || !(SAVE_SLOTS as readonly string[]).includes(slot)) continue;
        const save = migrateSave(record);
        if (save) out[slot as SaveSlotId] = save;
      }
      return out;
    },
  };
}

/** Default browser backend (falls back to memory when IndexedDB is unavailable). */
export function createDefaultBackend(): SaveBackend {
  if (typeof indexedDB !== 'undefined') {
    try {
      return createIndexedDbBackend(indexedDB);
    } catch {
      return createMemoryBackend();
    }
  }
  return createMemoryBackend();
}

export const saveBackend: SaveBackend = createDefaultBackend();

/** Human-readable timestamp for the save panel summary. */
export function formatSavedAt(timestamp: number, locale: 'zh-TW' | 'en'): string {
  if (!timestamp) return locale === 'zh-TW' ? '尚未存檔' : 'Not saved yet';
  const d = new Date(timestamp);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
