import { z } from 'zod';
import type { LocaleKey } from './locales';
import {
  LOADOUT_SLOTS,
  MAX_SKILL_LEVEL,
  type LoadoutSlot,
  type Loadout as GenericLoadout,
  type VariantTier,
} from './classes/types';

export { LOADOUT_SLOTS, MAX_SKILL_LEVEL };
export type { LoadoutSlot, VariantTier };

export type IronboundSkillId =
  | 'rivingArc'
  | 'bulwarkAdvance'
  | 'oathfireBrand'
  | 'cinderSweep'
  | 'unbroken'
  | 'gravebreaker';

/** Backwards-compatible alias: the original Ironbound skill id union. */
export type ActiveSkillId = IronboundSkillId;

export type SkillIconId = 'arc' | 'bulwark' | 'gravebreaker' | 'brand' | 'sweep' | 'unbroken' | 'locked';

/** Loadout with Ironbound skill ids (the generic kit loadout is Record<LoadoutSlot, string>). */
export type Loadout = GenericLoadout;

export const SKILL_IDS: readonly IronboundSkillId[] = [
  'rivingArc',
  'bulwarkAdvance',
  'oathfireBrand',
  'cinderSweep',
  'unbroken',
  'gravebreaker',
];

/**
 * Ironbound active kit. Numbers live here (single source of truth) so the HUD,
 * simulation, variant effects and tests all describe the same skills.
 */
export const SKILL_DEFS = {
  rivingArc: {
    id: 'rivingArc' as const,
    icon: 'arc' as const,
    nameKey: 'skill.rivingArc.name' as const,
    descKey: 'skill.rivingArc.desc' as const,
    cooldown: 2.2,
    cost: 0,
    damage: 36,
    range: 2.9,
    arcDeg: 120,
    hitAt: 0.16,
    endAt: 0.5,
    oathGainPerHit: 8,
    burnDamage: 7,
    burnDuration: 2.4,
    burnRadius: 1.7,
    burnCenterOffset: 1.4,
    burnTickInterval: 0.45,
  },
  bulwarkAdvance: {
    id: 'bulwarkAdvance' as const,
    icon: 'bulwark' as const,
    nameKey: 'skill.bulwarkAdvance.name' as const,
    descKey: 'skill.bulwarkAdvance.desc' as const,
    cooldown: 6,
    cost: 20,
    damage: 26,
    distance: 3.8,
    dashDuration: 0.22,
    recoverDuration: 0.16,
    hitRadius: 0.95,
    knockback: 1.05,
    stun: 0.8,
    guardDuration: 1.5,
    guardReduction: 0.5,
  },
  oathfireBrand: {
    id: 'oathfireBrand' as const,
    icon: 'brand' as const,
    nameKey: 'skill.oathfireBrand.name' as const,
    descKey: 'skill.oathfireBrand.desc' as const,
    cooldown: 5,
    cost: 0,
    damage: 10,
    range: 3.4,
    arcDeg: 80,
    hitAt: 0.14,
    endAt: 0.42,
    brandDuration: 6,
    /** Extra damage when a branded enemy is hit by an Oathfire-spending skill. */
    detonateDamage: 45,
    detonateRadius: 1.8,
    detonateSplashRatio: 0.5,
  },
  cinderSweep: {
    id: 'cinderSweep' as const,
    icon: 'sweep' as const,
    nameKey: 'skill.cinderSweep.name' as const,
    descKey: 'skill.cinderSweep.desc' as const,
    cooldown: 5,
    cost: 25,
    damage: 34,
    radius: 2.6,
    hitAt: 0.14,
    endAt: 0.46,
    knockback: 0.45,
    burnExtendBase: 1.6,
    burnExtendMax: 3.2,
    burnPatchRadius: 1.9,
    burnPatchDuration: 1.8,
    burnPatchDamage: 7,
    burnPatchTickInterval: 0.45,
  },
  unbroken: {
    id: 'unbroken' as const,
    icon: 'unbroken' as const,
    nameKey: 'skill.unbroken.name' as const,
    descKey: 'skill.unbroken.desc' as const,
    cooldown: 12,
    cost: 15,
    castDuration: 0.28,
    duration: 3,
    reduction: 0.45,
    tauntRadius: 4.5,
    tauntDuration: 2.2,
    tauntSpeedMult: 1.2,
    counterRadius: 2.6,
    counterDamage: 20,
    counterKnockback: 0.5,
  },
  gravebreaker: {
    id: 'gravebreaker' as const,
    icon: 'gravebreaker' as const,
    nameKey: 'skill.gravebreaker.name' as const,
    descKey: 'skill.gravebreaker.desc' as const,
    cooldown: 8,
    cost: 35,
    damage: 64,
    minRange: 1.0,
    maxRange: 4.0,
    jumpDuration: 0.34,
    recoverDuration: 0.24,
    radius: 2.6,
    knockback: 1.5,
    stun: 1.3,
  },
} as const;

export type SkillDef = (typeof SKILL_DEFS)[ActiveSkillId];

export function skillDef(id: ActiveSkillId): SkillDef {
  return SKILL_DEFS[id];
}

/** P1-compatible default: RMB Riving Arc, Q Bulwark, E Gravebreaker, R Oathfire Brand. */
export const DEFAULT_LOADOUT: Loadout = {
  RMB: 'rivingArc',
  Q: 'bulwarkAdvance',
  E: 'gravebreaker',
  R: 'oathfireBrand',
};

export const LoadoutSchema = z.object({
  RMB: z.enum(['rivingArc', 'bulwarkAdvance', 'oathfireBrand', 'cinderSweep', 'unbroken', 'gravebreaker']),
  Q: z.enum(['rivingArc', 'bulwarkAdvance', 'oathfireBrand', 'cinderSweep', 'unbroken', 'gravebreaker']),
  E: z.enum(['rivingArc', 'bulwarkAdvance', 'oathfireBrand', 'cinderSweep', 'unbroken', 'gravebreaker']),
  R: z.enum(['rivingArc', 'bulwarkAdvance', 'oathfireBrand', 'cinderSweep', 'unbroken', 'gravebreaker']),
});

/** Loadout slots that are actually reachable (all four are unlocked in P2). */
export function loadoutEntries(loadout: Loadout): { slot: LoadoutSlot; skillId: string }[] {
  return LOADOUT_SLOTS.map((slot) => ({ slot, skillId: loadout[slot] }));
}

/** Skills not currently bound to any slot. */
export function benchedSkills(loadout: Loadout, skillIds: readonly string[] = SKILL_IDS): string[] {
  const bound = new Set<string>(LOADOUT_SLOTS.map((slot) => loadout[slot]));
  return skillIds.filter((id) => !bound.has(id));
}

// ---------------------------------------------------------------------------
// Oath variants (二選一 at skill level 3 and 5)
// ---------------------------------------------------------------------------

export interface VariantFx {
  // rivingArc
  arcRangeBonus?: number;
  arcDegBonus?: number;
  arcOathBonus?: number;
  arcCooldownBonus?: number;
  burnDurationBonus?: number;
  burnRadiusBonus?: number;
  burnDamageBonus?: number;
  burnSlowMult?: number;
  // bulwarkAdvance
  guardDurationBonus?: number;
  guardReductionBonus?: number;
  bulwarkDamageMult?: number;
  bulwarkKnockBonus?: number;
  bulwarkStunBonus?: number;
  bulwarkCooldownBonus?: number;
  bulwarkCostBonus?: number;
  bulwarkBurnTrail?: boolean;
  // oathfireBrand
  brandRangeBonus?: number;
  brandArcBonus?: number;
  brandDetonateMult?: number;
  brandDetonateRadiusBonus?: number;
  brandSplashBonus?: number;
  brandDurationBonus?: number;
  brandCooldownBonus?: number;
  // cinderSweep
  sweepRadiusBonus?: number;
  sweepDamageMult?: number;
  sweepBurnExtendBonus?: number;
  sweepOathRefundPerHit?: number;
  sweepOathRefundCap?: number;
  sweepBurnPatch?: boolean;
  // unbroken
  unbrokenDurationBonus?: number;
  unbrokenCounterMult?: number;
  unbrokenCounterRadiusBonus?: number;
  unbrokenTauntRadiusBonus?: number;
  unbrokenReductionBonus?: number;
  unbrokenCostBonus?: number;
  unbrokenTauntVulnerability?: number;
  // gravebreaker
  gravebreakerDamageMult?: number;
  gravebreakerStunBonus?: number;
  gravebreakerCooldownBonus?: number;
  gravebreakerCostBonus?: number;
  gravebreakerRing?: boolean;
  gravebreakerCrater?: boolean;
}

export interface VariantDef {
  id: string;
  skillId: ActiveSkillId;
  tier: VariantTier;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  fx: VariantFx;
}

export const VARIANTS: readonly VariantDef[] = [
  // --- Riving Arc ---
  {
    id: 'scorchedEarth',
    skillId: 'rivingArc',
    tier: 3,
    nameKey: 'variant.rivingArc.scorchedEarth.name',
    descKey: 'variant.rivingArc.scorchedEarth.desc',
    fx: { burnDurationBonus: 1.4, burnRadiusBonus: 0.4, burnDamageBonus: 2 },
  },
  {
    id: 'wideArc',
    skillId: 'rivingArc',
    tier: 3,
    nameKey: 'variant.rivingArc.wideArc.name',
    descKey: 'variant.rivingArc.wideArc.desc',
    fx: { arcRangeBonus: 0.6, arcDegBonus: 36, arcOathBonus: 4 },
  },
  {
    id: 'emberSurge',
    skillId: 'rivingArc',
    tier: 5,
    nameKey: 'variant.rivingArc.emberSurge.name',
    descKey: 'variant.rivingArc.emberSurge.desc',
    fx: { arcOathBonus: 6, arcCooldownBonus: -0.5 },
  },
  {
    id: 'searingTrail',
    skillId: 'rivingArc',
    tier: 5,
    nameKey: 'variant.rivingArc.searingTrail.name',
    descKey: 'variant.rivingArc.searingTrail.desc',
    fx: { burnSlowMult: 0.65, burnRadiusBonus: 0.2 },
  },
  // --- Bulwark Advance ---
  {
    id: 'rampart',
    skillId: 'bulwarkAdvance',
    tier: 3,
    nameKey: 'variant.bulwarkAdvance.rampart.name',
    descKey: 'variant.bulwarkAdvance.rampart.desc',
    fx: { guardDurationBonus: 1.2, guardReductionBonus: 0.1 },
  },
  {
    id: 'batteringRam',
    skillId: 'bulwarkAdvance',
    tier: 3,
    nameKey: 'variant.bulwarkAdvance.batteringRam.name',
    descKey: 'variant.bulwarkAdvance.batteringRam.desc',
    fx: { bulwarkDamageMult: 0.5, bulwarkKnockBonus: 0.5, bulwarkStunBonus: 0.3 },
  },
  {
    id: 'unbowed',
    skillId: 'bulwarkAdvance',
    tier: 5,
    nameKey: 'variant.bulwarkAdvance.unbowed.name',
    descKey: 'variant.bulwarkAdvance.unbowed.desc',
    fx: { bulwarkCooldownBonus: -2, bulwarkCostBonus: -8 },
  },
  {
    id: 'oathTrail',
    skillId: 'bulwarkAdvance',
    tier: 5,
    nameKey: 'variant.bulwarkAdvance.oathTrail.name',
    descKey: 'variant.bulwarkAdvance.oathTrail.desc',
    fx: { bulwarkBurnTrail: true },
  },
  // --- Oathfire Brand ---
  {
    id: 'deepBrand',
    skillId: 'oathfireBrand',
    tier: 3,
    nameKey: 'variant.oathfireBrand.deepBrand.name',
    descKey: 'variant.oathfireBrand.deepBrand.desc',
    fx: { brandDetonateMult: 0.5 },
  },
  {
    id: 'wideBrand',
    skillId: 'oathfireBrand',
    tier: 3,
    nameKey: 'variant.oathfireBrand.wideBrand.name',
    descKey: 'variant.oathfireBrand.wideBrand.desc',
    fx: { brandRangeBonus: 1.2, brandArcBonus: 40 },
  },
  {
    id: 'chainReaction',
    skillId: 'oathfireBrand',
    tier: 5,
    nameKey: 'variant.oathfireBrand.chainReaction.name',
    descKey: 'variant.oathfireBrand.chainReaction.desc',
    fx: { brandSplashBonus: 0.2, brandDetonateRadiusBonus: 1.0 },
  },
  {
    id: 'brandMastery',
    skillId: 'oathfireBrand',
    tier: 5,
    nameKey: 'variant.oathfireBrand.brandMastery.name',
    descKey: 'variant.oathfireBrand.brandMastery.desc',
    fx: { brandDurationBonus: 4, brandCooldownBonus: -1.5 },
  },
  // --- Cinder Sweep ---
  {
    id: 'wildfire',
    skillId: 'cinderSweep',
    tier: 3,
    nameKey: 'variant.cinderSweep.wildfire.name',
    descKey: 'variant.cinderSweep.wildfire.desc',
    fx: { sweepBurnExtendBonus: 1.2 },
  },
  {
    id: 'whirlwind',
    skillId: 'cinderSweep',
    tier: 3,
    nameKey: 'variant.cinderSweep.whirlwind.name',
    descKey: 'variant.cinderSweep.whirlwind.desc',
    fx: { sweepRadiusBonus: 0.8, sweepDamageMult: 0.3 },
  },
  {
    id: 'ashRebate',
    skillId: 'cinderSweep',
    tier: 5,
    nameKey: 'variant.cinderSweep.ashRebate.name',
    descKey: 'variant.cinderSweep.ashRebate.desc',
    fx: { sweepOathRefundPerHit: 10, sweepOathRefundCap: 30 },
  },
  {
    id: 'immolation',
    skillId: 'cinderSweep',
    tier: 5,
    nameKey: 'variant.cinderSweep.immolation.name',
    descKey: 'variant.cinderSweep.immolation.desc',
    fx: { sweepBurnPatch: true, sweepBurnExtendBonus: 0.6 },
  },
  // --- Unbroken ---
  {
    id: 'eternalWall',
    skillId: 'unbroken',
    tier: 3,
    nameKey: 'variant.unbroken.eternalWall.name',
    descKey: 'variant.unbroken.eternalWall.desc',
    fx: { unbrokenDurationBonus: 1.5 },
  },
  {
    id: 'retribution',
    skillId: 'unbroken',
    tier: 3,
    nameKey: 'variant.unbroken.retribution.name',
    descKey: 'variant.unbroken.retribution.desc',
    fx: { unbrokenCounterMult: 0.5, unbrokenCounterRadiusBonus: 0.6 },
  },
  {
    id: 'warRoar',
    skillId: 'unbroken',
    tier: 5,
    nameKey: 'variant.unbroken.warRoar.name',
    descKey: 'variant.unbroken.warRoar.desc',
    fx: { unbrokenTauntRadiusBonus: 1.5, unbrokenTauntVulnerability: 0.15 },
  },
  {
    id: 'emberAegis',
    skillId: 'unbroken',
    tier: 5,
    nameKey: 'variant.unbroken.emberAegis.name',
    descKey: 'variant.unbroken.emberAegis.desc',
    fx: { unbrokenReductionBonus: 0.15, unbrokenCostBonus: -5 },
  },
  // --- Gravebreaker ---
  {
    id: 'aftershockRing',
    skillId: 'gravebreaker',
    tier: 3,
    nameKey: 'variant.gravebreaker.aftershockRing.name',
    descKey: 'variant.gravebreaker.aftershockRing.desc',
    fx: { gravebreakerRing: true },
  },
  {
    id: 'titanFall',
    skillId: 'gravebreaker',
    tier: 3,
    nameKey: 'variant.gravebreaker.titanFall.name',
    descKey: 'variant.gravebreaker.titanFall.desc',
    fx: { gravebreakerDamageMult: 0.3, gravebreakerStunBonus: 0.5 },
  },
  {
    id: 'meteorOath',
    skillId: 'gravebreaker',
    tier: 5,
    nameKey: 'variant.gravebreaker.meteorOath.name',
    descKey: 'variant.gravebreaker.meteorOath.desc',
    fx: { gravebreakerCooldownBonus: -1.5, gravebreakerCostBonus: -10 },
  },
  {
    id: 'crater',
    skillId: 'gravebreaker',
    tier: 5,
    nameKey: 'variant.gravebreaker.crater.name',
    descKey: 'variant.gravebreaker.crater.desc',
    fx: { gravebreakerCrater: true },
  },
];

export const VARIANT_NUMERIC_KEYS = [
  'arcRangeBonus',
  'arcDegBonus',
  'arcOathBonus',
  'arcCooldownBonus',
  'burnDurationBonus',
  'burnRadiusBonus',
  'burnDamageBonus',
  'burnSlowMult',
  'guardDurationBonus',
  'guardReductionBonus',
  'bulwarkDamageMult',
  'bulwarkKnockBonus',
  'bulwarkStunBonus',
  'bulwarkCooldownBonus',
  'bulwarkCostBonus',
  'brandRangeBonus',
  'brandArcBonus',
  'brandDetonateMult',
  'brandDetonateRadiusBonus',
  'brandSplashBonus',
  'brandDurationBonus',
  'brandCooldownBonus',
  'sweepRadiusBonus',
  'sweepDamageMult',
  'sweepBurnExtendBonus',
  'sweepOathRefundPerHit',
  'sweepOathRefundCap',
  'unbrokenDurationBonus',
  'unbrokenCounterMult',
  'unbrokenCounterRadiusBonus',
  'unbrokenTauntRadiusBonus',
  'unbrokenReductionBonus',
  'unbrokenCostBonus',
  'unbrokenTauntVulnerability',
  'gravebreakerDamageMult',
  'gravebreakerStunBonus',
  'gravebreakerCooldownBonus',
  'gravebreakerCostBonus',
] as const;

export const VARIANT_BOOLEAN_KEYS = [
  'bulwarkBurnTrail',
  'sweepBurnPatch',
  'gravebreakerRing',
  'gravebreakerCrater',
] as const;

type NumericFxKey = {
  [K in keyof VariantFx]-?: NonNullable<VariantFx[K]> extends number ? K : never;
}[keyof VariantFx];
type BooleanFxKey = {
  [K in keyof VariantFx]-?: NonNullable<VariantFx[K]> extends boolean ? K : never;
}[keyof VariantFx];

// Compile-time completeness checks: every VariantFx key must be listed above.
const _numericKeysComplete: Exclude<NumericFxKey, (typeof VARIANT_NUMERIC_KEYS)[number]> extends never ? true : never = true;
const _booleanKeysComplete: Exclude<BooleanFxKey, (typeof VARIANT_BOOLEAN_KEYS)[number]> extends never ? true : never = true;
void _numericKeysComplete;
void _booleanKeysComplete;

export type ResolvedVariantFx = Record<(typeof VARIANT_NUMERIC_KEYS)[number], number> &
  Record<(typeof VARIANT_BOOLEAN_KEYS)[number], boolean>;

export function emptyResolvedFx(): ResolvedVariantFx {
  const out: Record<string, number | boolean> = {};
  for (const key of VARIANT_NUMERIC_KEYS) out[key] = 0;
  for (const key of VARIANT_BOOLEAN_KEYS) out[key] = false;
  return out as ResolvedVariantFx;
}

/** Runtime validation so malformed variant content fails loudly in tests/build. */
const variantFxSchema = z.object({
  arcRangeBonus: z.number().optional(),
  arcDegBonus: z.number().optional(),
  arcOathBonus: z.number().optional(),
  arcCooldownBonus: z.number().optional(),
  burnDurationBonus: z.number().optional(),
  burnRadiusBonus: z.number().optional(),
  burnDamageBonus: z.number().optional(),
  burnSlowMult: z.number().min(0.1).max(1).optional(),
  guardDurationBonus: z.number().optional(),
  guardReductionBonus: z.number().optional(),
  bulwarkDamageMult: z.number().optional(),
  bulwarkKnockBonus: z.number().optional(),
  bulwarkStunBonus: z.number().optional(),
  bulwarkCooldownBonus: z.number().optional(),
  bulwarkCostBonus: z.number().optional(),
  bulwarkBurnTrail: z.boolean().optional(),
  brandRangeBonus: z.number().optional(),
  brandArcBonus: z.number().optional(),
  brandDetonateMult: z.number().optional(),
  brandDetonateRadiusBonus: z.number().optional(),
  brandSplashBonus: z.number().optional(),
  brandDurationBonus: z.number().optional(),
  brandCooldownBonus: z.number().optional(),
  sweepRadiusBonus: z.number().optional(),
  sweepDamageMult: z.number().optional(),
  sweepBurnExtendBonus: z.number().optional(),
  sweepOathRefundPerHit: z.number().optional(),
  sweepOathRefundCap: z.number().optional(),
  sweepBurnPatch: z.boolean().optional(),
  unbrokenDurationBonus: z.number().optional(),
  unbrokenCounterMult: z.number().optional(),
  unbrokenCounterRadiusBonus: z.number().optional(),
  unbrokenTauntRadiusBonus: z.number().optional(),
  unbrokenReductionBonus: z.number().optional(),
  unbrokenCostBonus: z.number().optional(),
  unbrokenTauntVulnerability: z.number().optional(),
  gravebreakerDamageMult: z.number().optional(),
  gravebreakerStunBonus: z.number().optional(),
  gravebreakerCooldownBonus: z.number().optional(),
  gravebreakerCostBonus: z.number().optional(),
  gravebreakerRing: z.boolean().optional(),
  gravebreakerCrater: z.boolean().optional(),
});

const variantDefSchema = z.object({
  id: z.string().min(1),
  skillId: z.enum(['rivingArc', 'bulwarkAdvance', 'oathfireBrand', 'cinderSweep', 'unbroken', 'gravebreaker']),
  tier: z.union([z.literal(3), z.literal(5)]),
  nameKey: z.string().min(1),
  descKey: z.string().min(1),
  fx: variantFxSchema,
});

z.array(variantDefSchema).parse(VARIANTS);

export function variantsFor(skillId: ActiveSkillId, tier: VariantTier): VariantDef[] {
  return VARIANTS.filter((v) => v.skillId === skillId && v.tier === tier);
}

export function findVariant(skillId: ActiveSkillId, tier: VariantTier, id: string | undefined): VariantDef | undefined {
  if (!id) return undefined;
  return VARIANTS.find((v) => v.skillId === skillId && v.tier === tier && v.id === id);
}
