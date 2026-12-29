import type { LocaleKey } from './locales';

/**
 * D-25 (D) — Weekly contracts (每週契約).
 * Three deterministic contracts are rolled from a pool for each ISO week (UTC) and stored per browser
 * profile (localStorage), independent of save slots. Progress advances from existing gameplay events.
 */
export type WeeklyEventKind =
  | 'kill'
  | 'elite'
  | 'wave'
  | 'chest'
  | 'bossKill'
  | 'shrine'
  | 'spring'
  | 'cursedChest'
  | 'breakable'
  | 'riftClear';

export interface WeeklyReward {
  gold?: number;
  xp?: number;
  emberDust?: number;
  shard?: number;
  gloamResidue?: number;
}

export interface WeeklyPoolDef {
  poolId: string;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  event: WeeklyEventKind;
  target: number;
  reward: WeeklyReward;
}

export const WEEKLY_POOL: readonly WeeklyPoolDef[] = [
  {
    poolId: 'slay',
    nameKey: 'weekly.slay.name',
    descKey: 'weekly.slay.desc',
    event: 'kill',
    target: 40,
    reward: { gold: 120, xp: 150 },
  },
  {
    poolId: 'waves',
    nameKey: 'weekly.waves.name',
    descKey: 'weekly.waves.desc',
    event: 'wave',
    target: 15,
    reward: { gold: 100, xp: 140 },
  },
  {
    poolId: 'elites',
    nameKey: 'weekly.elites.name',
    descKey: 'weekly.elites.desc',
    event: 'elite',
    target: 3,
    reward: { gold: 140, xp: 160, emberDust: 2 },
  },
  {
    poolId: 'chests',
    nameKey: 'weekly.chests.name',
    descKey: 'weekly.chests.desc',
    event: 'chest',
    target: 3,
    reward: { gold: 90, xp: 120, shard: 1 },
  },
  {
    poolId: 'bosses',
    nameKey: 'weekly.bosses.name',
    descKey: 'weekly.bosses.desc',
    event: 'bossKill',
    target: 1,
    reward: { gold: 150, xp: 200, shard: 1 },
  },
  {
    poolId: 'shrines',
    nameKey: 'weekly.shrines.name',
    descKey: 'weekly.shrines.desc',
    event: 'shrine',
    target: 2,
    reward: { gold: 100, xp: 120, emberDust: 2 },
  },
  {
    poolId: 'cursed',
    nameKey: 'weekly.cursed.name',
    descKey: 'weekly.cursed.desc',
    event: 'cursedChest',
    target: 1,
    reward: { gold: 130, xp: 150, shard: 1 },
  },
  {
    poolId: 'ruins',
    nameKey: 'weekly.ruins.name',
    descKey: 'weekly.ruins.desc',
    event: 'breakable',
    target: 6,
    reward: { gold: 90, xp: 110, emberDust: 2 },
  },
  {
    poolId: 'rifts',
    nameKey: 'weekly.rifts.name',
    descKey: 'weekly.rifts.desc',
    event: 'riftClear',
    target: 1,
    reward: { gold: 160, xp: 220, gloamResidue: 2 },
  },
  {
    poolId: 'springs',
    nameKey: 'weekly.springs.name',
    descKey: 'weekly.springs.desc',
    event: 'spring',
    target: 2,
    reward: { gold: 100, xp: 120, emberDust: 2 },
  },
];

export interface WeeklyContract extends WeeklyPoolDef {
  /** Pool id (unique within a week; state resets when the week rolls over). */
  id: string;
}

export interface WeeklyState {
  week: string;
  /** poolId → progress (clamped to the contract target). */
  progress: Record<string, number>;
  /** poolIds already claimed this week. */
  claimed: string[];
}

export const WEEKLY_CONTRACT_COUNT = 3;

/** ISO week key in UTC, e.g. 2026-W53. */
export function weeklyKeyFor(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministically pick this week's three contracts (same week → same contracts). */
export function rollWeeklyContracts(weekKey: string): WeeklyContract[] {
  const picked: WeeklyPoolDef[] = [];
  const seen = new Set<string>();
  for (let i = 0; picked.length < WEEKLY_CONTRACT_COUNT && i < WEEKLY_POOL.length * 4; i += 1) {
    const idx = hashString(`${weekKey}:pick:${i}`) % WEEKLY_POOL.length;
    const def = WEEKLY_POOL[idx];
    if (!def || seen.has(def.poolId)) continue;
    seen.add(def.poolId);
    picked.push(def);
  }
  for (const def of WEEKLY_POOL) {
    if (picked.length >= WEEKLY_CONTRACT_COUNT) break;
    if (!seen.has(def.poolId)) {
      seen.add(def.poolId);
      picked.push(def);
    }
  }
  return picked.map((def) => ({
    ...def,
    id: def.poolId,
    reward: { ...def.reward },
  }));
}

export function createWeeklyState(week: string): WeeklyState {
  return { week, progress: {}, claimed: [] };
}

/** Validate a persisted weekly state; rolls over to a fresh state when the stored week differs. */
export function normalizeWeeklyState(raw: unknown, week: string): WeeklyState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return createWeeklyState(week);
  const obj = raw as Record<string, unknown>;
  if (obj.week !== week) return createWeeklyState(week);
  const contracts = rollWeeklyContracts(week);
  const ids = new Set(contracts.map((c) => c.id));
  const progress: Record<string, number> = {};
  const rawProgress =
    obj.progress && typeof obj.progress === 'object' && !Array.isArray(obj.progress)
      ? (obj.progress as Record<string, unknown>)
      : {};
  for (const c of contracts) {
    const n = rawProgress[c.id];
    if (typeof n === 'number' && Number.isFinite(n) && n > 0) {
      progress[c.id] = Math.min(c.target, Math.floor(n));
    }
  }
  const rawClaimed = Array.isArray(obj.claimed) ? obj.claimed : [];
  const claimed = [...new Set(rawClaimed.filter((id): id is string => typeof id === 'string' && ids.has(id)))];
  return { week, progress, claimed };
}

export function isWeeklyComplete(state: WeeklyState, contract: WeeklyContract): boolean {
  return (state.progress[contract.id] ?? 0) >= contract.target;
}

/** Advance every contract matching `event` by `amount` (clamped at the target). */
export function advanceWeeklyState(
  state: WeeklyState,
  contracts: readonly WeeklyContract[],
  event: WeeklyEventKind,
  amount = 1,
): WeeklyState {
  let changed = false;
  const progress = { ...state.progress };
  for (const contract of contracts) {
    if (contract.event !== event) continue;
    const current = progress[contract.id] ?? 0;
    const next = Math.min(contract.target, current + Math.max(0, Math.floor(amount)));
    if (next !== current) {
      progress[contract.id] = next;
      changed = true;
    }
  }
  return changed ? { ...state, progress } : state;
}

export interface WeeklyClaimResult {
  ok: boolean;
  contract?: WeeklyContract;
  state: WeeklyState;
}

export function claimWeeklyState(
  state: WeeklyState,
  contracts: readonly WeeklyContract[],
  contractId: string,
): WeeklyClaimResult {
  const contract = contracts.find((c) => c.id === contractId);
  if (!contract) return { ok: false, state };
  if (state.claimed.includes(contract.id)) return { ok: false, state };
  if (!isWeeklyComplete(state, contract)) return { ok: false, state };
  return {
    ok: true,
    contract,
    state: { ...state, claimed: [...state.claimed, contract.id] },
  };
}
