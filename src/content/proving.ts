import type { LocaleKey } from './locales';

/**
 * D-16: dedicated map plate for the Ashen Proving Grounds (灰燼試煉場).
 * The plate is an original ComfyUI Z-Image-Turbo painting (`map-proving.jpg`); the hub reuses the
 * proving simulation behind its DOM overlay, so this plate is also the dormant backdrop in the hub.
 */
export interface ProvingArenaPlate {
  /** Passed to `mapArtUrl()` → `art/maps/map-proving.jpg`. */
  mapId: string;
  /** Darkening overlay alpha placed over the plate for actor readability. */
  shade: number;
  /** Shade overlay colour (warm ember-black). */
  shadeColor: number;
}

export const PROVING_ARENA_PLATE: ProvingArenaPlate = {
  mapId: 'proving',
  shade: 0.28,
  shadeColor: 0x0b0a10,
};

// ---------------------------------------------------------------------------
// D-19 — Proving Grounds 2.0: trial mutators every 5 waves + milestone rewards every 10 waves
// ---------------------------------------------------------------------------

export type ProvingTrialId =
  | 'frenzied'
  | 'stonehide'
  | 'gloamTide'
  | 'bloodlust'
  // D-25 (D): Proving Grounds 3.0 rare trials
  | 'gildedNight'
  | 'ashenFury';

/** Common trial pool (rolled every 5th wave). */
export const PROVING_TRIAL_IDS: readonly ProvingTrialId[] = [
  'frenzied',
  'stonehide',
  'gloamTide',
  'bloodlust',
];

/** D-25 (D): rare trial pool — higher risk, much higher loot/gold upside. */
export const PROVING_RARE_TRIAL_IDS: readonly ProvingTrialId[] = ['gildedNight', 'ashenFury'];

export interface ProvingTrialDef {
  id: ProvingTrialId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  /** Multipliers applied to every enemy spawned in the proving ground; omitted = 1. */
  enemyHpMult?: number;
  enemyDmgMult?: number;
  enemySpeedMult?: number;
  /** Multipliers applied to proving-ground loot (drop chance / gold dropped). */
  itemChanceMult?: number;
  goldMult?: number;
}

/**
 * Four stacking trial mutators. They are drawn deterministically from the sim RNG after every
 * 5th cleared wave and stack multiplicatively when rolled again (each grants a small reward upside).
 */
export const PROVING_TRIALS: Record<ProvingTrialId, ProvingTrialDef> = {
  frenzied: {
    id: 'frenzied',
    nameKey: 'proving.trial.frenzied.name',
    descKey: 'proving.trial.frenzied.desc',
    enemySpeedMult: 1.12,
    enemyDmgMult: 1.08,
  },
  stonehide: {
    id: 'stonehide',
    nameKey: 'proving.trial.stonehide.name',
    descKey: 'proving.trial.stonehide.desc',
    enemyHpMult: 1.18,
  },
  gloamTide: {
    id: 'gloamTide',
    nameKey: 'proving.trial.gloamTide.name',
    descKey: 'proving.trial.gloamTide.desc',
    enemyHpMult: 1.1,
    enemyDmgMult: 1.1,
    itemChanceMult: 1.25,
    goldMult: 1.25,
  },
  bloodlust: {
    id: 'bloodlust',
    nameKey: 'proving.trial.bloodlust.name',
    descKey: 'proving.trial.bloodlust.desc',
    enemySpeedMult: 1.08,
    enemyDmgMult: 1.12,
    goldMult: 1.35,
  },
  gildedNight: {
    id: 'gildedNight',
    nameKey: 'proving.trial.gildedNight.name',
    descKey: 'proving.trial.gildedNight.desc',
    enemyHpMult: 1.3,
    enemyDmgMult: 1.15,
    itemChanceMult: 1.75,
    goldMult: 1.75,
  },
  ashenFury: {
    id: 'ashenFury',
    nameKey: 'proving.trial.ashenFury.name',
    descKey: 'proving.trial.ashenFury.desc',
    enemySpeedMult: 1.2,
    enemyDmgMult: 1.2,
    itemChanceMult: 1.4,
    goldMult: 1.5,
  },
};

/** A new trial mutator is drawn after every 5th cleared wave. */
export const PROVING_TRIAL_EVERY = 5;
/** Every 10th cleared wave drops a milestone cache (every 20th guarantees a legendary). */
export const PROVING_MILESTONE_EVERY = 10;
/** D-25 (D): Proving Grounds 3.0 — each common trial's modifiers cap at this many stacks. */
export const PROVING_TRIAL_STACK_CAP = 6;
/** D-25 (D): every 25th cleared wave guarantees a rare trial + greater milestone cache. */
export const PROVING_RARE_TRIAL_EVERY = 25;
/** D-25 (D): chance for a rare trial to replace a common roll at wave 10+. */
export const PROVING_RARE_TRIAL_CHANCE = 0.22;

export function isRareProvingTrial(id: ProvingTrialId): boolean {
  return (PROVING_RARE_TRIAL_IDS as readonly string[]).includes(id);
}

export interface ProvingTrialMods {
  enemyHpMult: number;
  enemyDmgMult: number;
  enemySpeedMult: number;
  itemChanceMult: number;
  goldMult: number;
}

export function emptyProvingTrialMods(): ProvingTrialMods {
  return { enemyHpMult: 1, enemyDmgMult: 1, enemySpeedMult: 1, itemChanceMult: 1, goldMult: 1 };
}

/**
 * Aggregate all active trial mutators (multiplicatively).
 * D-25 (D): each trial's modifiers stop stacking beyond PROVING_TRIAL_STACK_CAP.
 */
export function provingTrialMods(trials: readonly ProvingTrialId[]): ProvingTrialMods {
  const mods = emptyProvingTrialMods();
  const counts = new Map<ProvingTrialId, number>();
  for (const id of trials) {
    const def = PROVING_TRIALS[id];
    if (!def) continue;
    const used = counts.get(id) ?? 0;
    counts.set(id, used + 1);
    if (used >= PROVING_TRIAL_STACK_CAP) continue;
    mods.enemyHpMult *= def.enemyHpMult ?? 1;
    mods.enemyDmgMult *= def.enemyDmgMult ?? 1;
    mods.enemySpeedMult *= def.enemySpeedMult ?? 1;
    mods.itemChanceMult *= def.itemChanceMult ?? 1;
    mods.goldMult *= def.goldMult ?? 1;
  }
  return mods;
}

/** Collapse the trial list into ordered stacks (first-seen order) for HUD badges. */
export function provingTrialStacks(
  trials: readonly ProvingTrialId[],
): Array<{ id: ProvingTrialId; stacks: number }> {
  const out: Array<{ id: ProvingTrialId; stacks: number }> = [];
  for (const id of trials) {
    if (!PROVING_TRIALS[id]) continue;
    const found = out.find((entry) => entry.id === id);
    if (found) found.stacks += 1;
    else out.push({ id, stacks: 1 });
  }
  return out;
}
