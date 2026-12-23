import type { LocaleKey } from '../locales';

/** Playable classes. Every class owns a self-contained ClassKit (see classes/index.ts). */
export type ClassId = 'ironbound' | 'gloamhunter' | 'cinderweaver';

export const CLASS_IDS: readonly ClassId[] = ['ironbound', 'gloamhunter', 'cinderweaver'];

export type ResourceId = 'oathfire' | 'focus' | 'ember';

/**
 * Class resource behaviour. The simulation keeps a single generic resource pool
 * (`PlayerState.resource` / `maxResource`); this definition drives how it starts,
 * regenerates, decays and reacts to taking damage.
 */
export interface ResourceDef {
  id: ResourceId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  max: number;
  starting: number;
  /** Regeneration per second at all times. */
  regenPerSec: number;
  /** Extra regeneration per second once `regenDelay` seconds pass without combat. */
  regenOutOfCombatPerSec: number;
  regenDelay: number;
  /** Out-of-combat decay per second (Ironbound Oathfire burns away). */
  decayPerSec: number;
  decayDelay: number;
  /** Resource granted when the hero is struck. */
  hurtGain: number;
  /** Starting resource can never exceed this fraction of max (for rebuilds). */
  startCapRatio?: number;
}

export interface BasicAttackDef {
  kind: 'melee' | 'projectile';
  nameKey: LocaleKey;
  descKey: LocaleKey;
  /** Optional skill icon id under `public/assets/art/skills/<icon>.jpg` (e.g. Cinderweaver's Ember Bolt). */
  icon?: string;
  damage: number;
  /** Melee reach, or projectile max travel distance. */
  range: number;
  /** Melee cone only. */
  arcDeg: number;
  /** Projectile only. */
  projectileSpeed: number;
  projectileRadius: number;
  /** Extra enemies a projectile can pass through after the first hit. */
  projectilePierce: number;
  /** Seconds into the cast when the hit/projectile fires. */
  hitAt: number;
  endAt: number;
  resourceGainPerHit: number;
  knockback: number;
}

export type LoadoutSlot = 'RMB' | 'Q' | 'E' | 'R';
/** The four key-bound loadout slots (RMB / Q / E / R). LMB stays the basic attack. */
export type Loadout = Record<LoadoutSlot, string>;
export const LOADOUT_SLOTS: readonly LoadoutSlot[] = ['RMB', 'Q', 'E', 'R'];
export const MAX_SKILL_LEVEL = 5;
export type VariantTier = 3 | 5;

/** Minimal skill shape consumed by generic UI (HUD, build panel, loadout picker). */
export interface SkillDefBase {
  id: string;
  icon: string;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  cooldown: number;
  cost: number;
}

export interface VariantDef {
  id: string;
  skillId: string;
  tier: VariantTier;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  fx: Record<string, number | boolean>;
}

export interface TalentEffect {
  stat: string;
  perRank: number;
}

export interface TalentNodeDef {
  id: string;
  branch: string;
  /** 0..5; spending in tier T requires T * 2 points already spent in the branch. */
  tier: number;
  /** 0 or 1 — left/right column inside the branch. */
  col: 0 | 1;
  maxRank: number;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  effects: TalentEffect[];
}

export interface TalentBranchDef {
  id: string;
  nameKey: LocaleKey;
  descKey: LocaleKey;
}

export interface ClassBudget {
  level: number;
  skillPoints: number;
  talentPoints: number;
}

/** Default prototype budget shared by every fresh character (P2D keeps the P2A pool). */
export const STARTING_BUDGET: ClassBudget = { level: 1, skillPoints: 6, talentPoints: 12 };

export interface ClassKit {
  id: ClassId;
  nameKey: LocaleKey;
  /** Latin class title (IRONBOUND / GLOAMHUNTER / CINDERWEAVER). */
  titleKey: LocaleKey;
  roleKey: LocaleKey;
  descKey: LocaleKey;
  /** Short blurb describing the core mechanic shown in character creation. */
  mechanicKey: LocaleKey;
  /** Accent colour used by class-specific UI flourishes. */
  color: string;
  /** Portrait under `public/assets/` (e.g. `art/key-class-gloamhunter.jpg`). */
  portrait: string;
  resource: ResourceDef;
  basic: BasicAttackDef;
  skillIds: readonly string[];
  skills: Record<string, SkillDefBase>;
  variants: readonly VariantDef[];
  talentBranches: readonly TalentBranchDef[];
  talents: readonly TalentNodeDef[];
  defaultLoadout: Loadout;
  budget: ClassBudget;
}

/** Points that must already be spent in a branch before a node of `tier` can be learned. */
export function tierGate(tier: number): number {
  return tier * 2;
}
