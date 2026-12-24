import { z } from 'zod';
import type { ChapterId } from '../../content/chapter';
import { QUESTS, isChapterQuest, questChapterId, type QuestDef, type QuestEventKind } from '../../content/quests';

export interface QuestProgress {
  progress: number;
  completed: boolean;
}

export type QuestState = Record<string, QuestProgress>;

export function createInitialQuestState(): QuestState {
  const out: QuestState = {};
  for (const quest of QUESTS) out[quest.id] = { progress: 0, completed: false };
  return out;
}

export function isQuestActive(quest: QuestDef, state: QuestState): boolean {
  const progress = state[quest.id];
  if (!progress || progress.completed) return false;
  return !quest.prereq || Boolean(state[quest.prereq]?.completed);
}

/** Quests currently tracked on the HUD (active, not yet completed). */
export function activeQuests(state: QuestState): QuestDef[] {
  return QUESTS.filter((quest) => isQuestActive(quest, state));
}

export function completedQuestCount(state: QuestState): number {
  return QUESTS.filter((quest) => state[quest.id]?.completed).length;
}

export function questProgress(state: QuestState, id: string): QuestProgress {
  return state[id] ?? { progress: 0, completed: false };
}

/**
 * Quests currently tracked for the given zone context:
 *  - `'ch1'` / `'ch2'`: only that chapter's main-chain quests (`q.ch1.*` / `q.ch2.*`);
 *  - `true`: every chapter quest (any chapter);
 *  - `false` / `null`: only proving-ground quests (hub & proving ground).
 */
export function activeQuestsForContext(state: QuestState, chapter: boolean | ChapterId | null): QuestDef[] {
  if (chapter === true) return activeQuests(state).filter((quest) => isChapterQuest(quest));
  if (chapter === false || chapter === null) return activeQuests(state).filter((quest) => !isChapterQuest(quest));
  return activeQuests(state).filter((quest) => questChapterId(quest) === chapter);
}

/**
 * Pure quest state machine: feed gameplay events, receive the next state and
 * the quests that completed on this event (so the caller can grant rewards).
 * `detail` (optional) is matched against `quest.match` for filtered quests.
 */
export function applyQuestEvent(
  state: QuestState,
  event: QuestEventKind,
  detail?: string,
): { quests: QuestState; completed: QuestDef[] } {
  // Only quests that were already active before this event can progress on it.
  const eligible = QUESTS.filter(
    (quest) =>
      quest.event === event &&
      isQuestActive(quest, state) &&
      (!quest.match || quest.match === detail),
  );
  if (eligible.length === 0) return { quests: state, completed: [] };

  let next: QuestState = { ...state };
  const completed: QuestDef[] = [];
  for (const quest of eligible) {
    const current = questProgress(state, quest.id);
    const progress = Math.min(quest.target, current.progress + 1);
    const done = progress >= quest.target;
    next = { ...next, [quest.id]: { progress, completed: done } };
    if (done) completed.push(quest);
  }
  return { quests: next, completed };
}

const questStateSchema = z.record(
  z.string(),
  z.object({
    progress: z.number().finite(),
    completed: z.boolean(),
  }),
);

/** Validate persisted quest data against the current quest definitions. */
export function normalizeQuests(raw: unknown): QuestState {
  const base = createInitialQuestState();
  const parsed = questStateSchema.safeParse(raw);
  if (!parsed.success) return base;
  for (const quest of QUESTS) {
    const entry = parsed.data[quest.id];
    if (!entry) continue;
    const progress = Math.max(0, Math.min(quest.target, Math.floor(entry.progress)));
    base[quest.id] = { progress, completed: entry.completed || progress >= quest.target };
  }
  return base;
}
