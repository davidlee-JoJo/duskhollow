import { z } from 'zod';
import { tierGate, type TalentEffect as GenericTalentEffect, type TalentNodeDef as GenericTalentNodeDef } from './classes/types';

export { tierGate };

export type TalentBranchId = 'ironWall' | 'cinderVerdict';

export const TALENT_BRANCHES: readonly TalentBranchId[] = ['ironWall', 'cinderVerdict'];

export type TalentStat =
  // Iron Wall — defense, resource economy, counter-play
  | 'maxHpPct'
  | 'resourceGainPct'
  | 'guardedBasicDamagePct'
  | 'thornsDamage'
  | 'damageReductionPct'
  | 'dodgeRechargePct'
  | 'potionHealPct'
  | 'bulwarkEcho'
  | 'lastStand'
  | 'unbrokenCapstone'
  // Cinder Verdict — offense, burn, brand, crit
  | 'damagePct'
  | 'burnDamagePct'
  | 'critChance'
  | 'maxResource'
  | 'cooldownRatePct'
  | 'brandOathRefund'
  | 'burnSpread'
  | 'brandSplashPct'
  | 'executePct'
  | 'emberAvatar';

export interface TalentEffect extends GenericTalentEffect {
  stat: TalentStat;
}

export interface TalentNodeDef extends GenericTalentNodeDef {
  branch: TalentBranchId;
  effects: TalentEffect[];
}

/**
 * Ironbound talent trees: 2 branches × 10 nodes (tier 5 holds one capstone).
 * Every node maps to a modifier consumed by the simulation (see content/build.ts).
 */
export const TALENTS: readonly TalentNodeDef[] = [
  // ------------------------------------------------------------------ Iron Wall
  {
    id: 'iw.steadfast',
    branch: 'ironWall',
    tier: 0,
    col: 0,
    maxRank: 3,
    nameKey: 'talent.iw.steadfast.name',
    descKey: 'talent.iw.steadfast.desc',
    effects: [{ stat: 'maxHpPct', perRank: 0.06 }],
  },
  {
    id: 'iw.oathflow',
    branch: 'ironWall',
    tier: 0,
    col: 1,
    maxRank: 3,
    nameKey: 'talent.iw.oathflow.name',
    descKey: 'talent.iw.oathflow.desc',
    effects: [{ stat: 'resourceGainPct', perRank: 0.12 }],
  },
  {
    id: 'iw.guardedStrike',
    branch: 'ironWall',
    tier: 1,
    col: 0,
    maxRank: 1,
    nameKey: 'talent.iw.guardedStrike.name',
    descKey: 'talent.iw.guardedStrike.desc',
    effects: [{ stat: 'guardedBasicDamagePct', perRank: 0.3 }],
  },
  {
    id: 'iw.thorns',
    branch: 'ironWall',
    tier: 1,
    col: 1,
    maxRank: 3,
    nameKey: 'talent.iw.thorns.name',
    descKey: 'talent.iw.thorns.desc',
    effects: [{ stat: 'thornsDamage', perRank: 6 }],
  },
  {
    id: 'iw.ironSkin',
    branch: 'ironWall',
    tier: 2,
    col: 0,
    maxRank: 3,
    nameKey: 'talent.iw.ironSkin.name',
    descKey: 'talent.iw.ironSkin.desc',
    effects: [{ stat: 'damageReductionPct', perRank: 0.04 }],
  },
  {
    id: 'iw.swiftStep',
    branch: 'ironWall',
    tier: 2,
    col: 1,
    maxRank: 2,
    nameKey: 'talent.iw.swiftStep.name',
    descKey: 'talent.iw.swiftStep.desc',
    effects: [{ stat: 'dodgeRechargePct', perRank: 0.15 }],
  },
  {
    id: 'iw.potionBrew',
    branch: 'ironWall',
    tier: 3,
    col: 0,
    maxRank: 2,
    nameKey: 'talent.iw.potionBrew.name',
    descKey: 'talent.iw.potionBrew.desc',
    effects: [{ stat: 'potionHealPct', perRank: 0.15 }],
  },
  {
    id: 'iw.bulwarkEcho',
    branch: 'ironWall',
    tier: 3,
    col: 1,
    maxRank: 1,
    nameKey: 'talent.iw.bulwarkEcho.name',
    descKey: 'talent.iw.bulwarkEcho.desc',
    effects: [{ stat: 'bulwarkEcho', perRank: 1 }],
  },
  {
    id: 'iw.lastStand',
    branch: 'ironWall',
    tier: 4,
    col: 0,
    maxRank: 1,
    nameKey: 'talent.iw.lastStand.name',
    descKey: 'talent.iw.lastStand.desc',
    effects: [{ stat: 'lastStand', perRank: 1 }],
  },
  {
    id: 'iw.unbrokenOath',
    branch: 'ironWall',
    tier: 5,
    col: 0,
    maxRank: 1,
    nameKey: 'talent.iw.unbrokenOath.name',
    descKey: 'talent.iw.unbrokenOath.desc',
    effects: [{ stat: 'unbrokenCapstone', perRank: 1 }],
  },

  // -------------------------------------------------------------- Cinder Verdict
  {
    id: 'cv.edge',
    branch: 'cinderVerdict',
    tier: 0,
    col: 0,
    maxRank: 3,
    nameKey: 'talent.cv.edge.name',
    descKey: 'talent.cv.edge.desc',
    effects: [{ stat: 'damagePct', perRank: 0.05 }],
  },
  {
    id: 'cv.kindled',
    branch: 'cinderVerdict',
    tier: 0,
    col: 1,
    maxRank: 3,
    nameKey: 'talent.cv.kindled.name',
    descKey: 'talent.cv.kindled.desc',
    effects: [{ stat: 'burnDamagePct', perRank: 0.12 }],
  },
  {
    id: 'cv.crit',
    branch: 'cinderVerdict',
    tier: 1,
    col: 0,
    maxRank: 3,
    nameKey: 'talent.cv.crit.name',
    descKey: 'talent.cv.crit.desc',
    effects: [{ stat: 'critChance', perRank: 0.06 }],
  },
  {
    id: 'cv.oathVigor',
    branch: 'cinderVerdict',
    tier: 1,
    col: 1,
    maxRank: 2,
    nameKey: 'talent.cv.oathVigor.name',
    descKey: 'talent.cv.oathVigor.desc',
    effects: [{ stat: 'maxResource', perRank: 15 }],
  },
  {
    id: 'cv.swift',
    branch: 'cinderVerdict',
    tier: 2,
    col: 0,
    maxRank: 2,
    nameKey: 'talent.cv.swift.name',
    descKey: 'talent.cv.swift.desc',
    effects: [{ stat: 'cooldownRatePct', perRank: 0.1 }],
  },
  {
    id: 'cv.brandHunger',
    branch: 'cinderVerdict',
    tier: 2,
    col: 1,
    maxRank: 1,
    nameKey: 'talent.cv.brandHunger.name',
    descKey: 'talent.cv.brandHunger.desc',
    effects: [{ stat: 'brandOathRefund', perRank: 12 }],
  },
  {
    id: 'cv.burnSpread',
    branch: 'cinderVerdict',
    tier: 3,
    col: 0,
    maxRank: 1,
    nameKey: 'talent.cv.burnSpread.name',
    descKey: 'talent.cv.burnSpread.desc',
    effects: [{ stat: 'burnSpread', perRank: 1 }],
  },
  {
    id: 'cv.chainBrand',
    branch: 'cinderVerdict',
    tier: 3,
    col: 1,
    maxRank: 1,
    nameKey: 'talent.cv.chainBrand.name',
    descKey: 'talent.cv.chainBrand.desc',
    effects: [{ stat: 'brandSplashPct', perRank: 0.5 }],
  },
  {
    id: 'cv.executioner',
    branch: 'cinderVerdict',
    tier: 4,
    col: 0,
    maxRank: 1,
    nameKey: 'talent.cv.executioner.name',
    descKey: 'talent.cv.executioner.desc',
    effects: [{ stat: 'executePct', perRank: 0.25 }],
  },
  {
    id: 'cv.emberAvatar',
    branch: 'cinderVerdict',
    tier: 5,
    col: 0,
    maxRank: 1,
    nameKey: 'talent.cv.emberAvatar.name',
    descKey: 'talent.cv.emberAvatar.desc',
    effects: [{ stat: 'emberAvatar', perRank: 1 }],
  },
];

const TALENT_STATS: readonly TalentStat[] = [
  'maxHpPct',
  'resourceGainPct',
  'guardedBasicDamagePct',
  'thornsDamage',
  'damageReductionPct',
  'dodgeRechargePct',
  'potionHealPct',
  'bulwarkEcho',
  'lastStand',
  'unbrokenCapstone',
  'damagePct',
  'burnDamagePct',
  'critChance',
  'maxResource',
  'cooldownRatePct',
  'brandOathRefund',
  'burnSpread',
  'brandSplashPct',
  'executePct',
  'emberAvatar',
];

const talentNodeSchema = z.object({
  id: z.string().min(1),
  branch: z.enum(['ironWall', 'cinderVerdict']),
  tier: z.number().int().min(0).max(5),
  col: z.union([z.literal(0), z.literal(1)]),
  maxRank: z.number().int().min(1).max(5),
  nameKey: z.string().min(1),
  descKey: z.string().min(1),
  effects: z.array(
    z.object({
      stat: z.enum(TALENT_STATS as [TalentStat, ...TalentStat[]]),
      perRank: z.number(),
    }),
  ),
});

const talentTreeSchema = z
  .array(talentNodeSchema)
  .length(20)
  .refine((nodes) => new Set(nodes.map((n) => n.id)).size === nodes.length, 'duplicate talent ids')
  .refine(
    (nodes) => TALENT_BRANCHES.every((b) => nodes.filter((n) => n.branch === b).length === 10),
    'each branch must have exactly 10 nodes',
  );

talentTreeSchema.parse(TALENTS);

export function talentById(id: string): TalentNodeDef | undefined {
  return TALENTS.find((n) => n.id === id);
}

export function talentsByBranch(branch: TalentBranchId): TalentNodeDef[] {
  return TALENTS.filter((n) => n.branch === branch);
}
