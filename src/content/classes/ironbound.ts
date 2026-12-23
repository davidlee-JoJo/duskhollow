import { SKILL_DEFS, SKILL_IDS, DEFAULT_LOADOUT, VARIANTS, type ActiveSkillId } from '../skills';
import { TALENTS, type TalentBranchId } from '../talents';
import {
  STARTING_BUDGET,
  type BasicAttackDef,
  type ClassKit,
  type ResourceDef,
  type SkillDefBase,
  type TalentBranchDef,
  type VariantDef,
} from './types';

export const IRONBOUND_RESOURCE: ResourceDef = {
  id: 'oathfire',
  nameKey: 'resource.oathfire.name',
  descKey: 'resource.oathfire.desc',
  max: 100,
  starting: 40,
  regenPerSec: 0,
  regenOutOfCombatPerSec: 0,
  regenDelay: 0,
  decayPerSec: 2,
  decayDelay: 4.0,
  hurtGain: 6,
  startCapRatio: 0.4,
};

export const IRONBOUND_BASIC: BasicAttackDef = {
  kind: 'melee',
  nameKey: 'skill.basic.name',
  descKey: 'skill.basic.desc',
  damage: 18,
  range: 2.05,
  arcDeg: 112,
  projectileSpeed: 0,
  projectileRadius: 0,
  projectilePierce: 0,
  hitAt: 0.12,
  endAt: 0.38,
  resourceGainPerHit: 10,
  knockback: 0.28,
};

/** Ironbound talent branch metadata (nodes live in content/talents.ts). */
export const IRONBOUND_BRANCHES: readonly TalentBranchDef[] = [
  {
    id: 'ironWall',
    nameKey: 'talent.branch.ironWall.name',
    descKey: 'talent.branch.ironWall.desc',
  },
  {
    id: 'cinderVerdict',
    nameKey: 'talent.branch.cinderVerdict.name',
    descKey: 'talent.branch.cinderVerdict.desc',
  },
];

/** Ironbound skill ids with their full definitions, typed for the Ironbound sim code. */
export type IronboundSkillId = ActiveSkillId;
export const IRONBOUND_SKILLS = SKILL_DEFS;

export const IRONBOUND_KIT: ClassKit = {
  id: 'ironbound',
  nameKey: 'class.ironbound.name',
  titleKey: 'class.ironbound.title',
  roleKey: 'class.ironbound.role',
  descKey: 'class.ironbound.desc',
  mechanicKey: 'class.ironbound.mechanic',
  color: '#ffb24a',
  portrait: 'art/key-class-ironbound.jpg',
  resource: IRONBOUND_RESOURCE,
  basic: IRONBOUND_BASIC,
  skillIds: SKILL_IDS,
  skills: SKILL_DEFS as unknown as Record<string, SkillDefBase>,
  variants: VARIANTS as unknown as readonly VariantDef[],
  talentBranches: IRONBOUND_BRANCHES,
  talents: TALENTS,
  defaultLoadout: { ...DEFAULT_LOADOUT },
  budget: { ...STARTING_BUDGET },
};

export type { TalentBranchId };
