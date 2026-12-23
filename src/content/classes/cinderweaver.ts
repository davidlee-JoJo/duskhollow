import { z } from 'zod';
import { STARTING_BUDGET, type BasicAttackDef, type ClassKit, type ResourceDef, type SkillDefBase, type TalentBranchDef, type VariantDef } from './types';
import type { LocaleKey } from '../locales';

export type CinderSkillId = 'kindle' | 'frostveilNova' | 'ashenWard' | 'meteorSigil' | 'gloamRift';

export const CINDER_SKILL_IDS: readonly CinderSkillId[] = ['kindle', 'frostveilNova', 'ashenWard', 'meteorSigil', 'gloamRift'];

/**
 * Cinderweaver resource: Ember recovers slowly on its own and much faster when
 * Kindle detonates statuses or Ember Bolt lands, rewarding a cast loop.
 */
export const CINDER_RESOURCE: ResourceDef = {
  id: 'ember',
  nameKey: 'resource.ember.name',
  descKey: 'resource.ember.desc',
  max: 100,
  starting: 50,
  regenPerSec: 2,
  regenOutOfCombatPerSec: 6,
  regenDelay: 3,
  decayPerSec: 0,
  decayDelay: 0,
  hurtGain: 0,
};

/** Basic attack: Ember Bolt (a projectile that adds one Kindle stack on hit). */
export const CINDER_BASIC: BasicAttackDef = {
  kind: 'projectile',
  icon: 'emberBolt',
  nameKey: 'skill.emberBolt.name',
  descKey: 'skill.emberBolt.desc',
  damage: 15,
  range: 8.2,
  arcDeg: 0,
  projectileSpeed: 16,
  projectileRadius: 0.3,
  projectilePierce: 0,
  hitAt: 0.12,
  endAt: 0.34,
  resourceGainPerHit: 6,
  knockback: 0.1,
};

export const CINDER_KINDLE_STACKS = 5;

export const CINDER_SKILL_DEFS = {
  kindle: {
    id: 'kindle' as const,
    icon: 'kindle',
    nameKey: 'skill.kindle.name' as const,
    descKey: 'skill.kindle.desc' as const,
    cooldown: 3.5,
    cost: 20,
    hitAt: 0.14,
    endAt: 0.4,
    range: 6.5,
    radius: 2.2,
    baseDamage: 24,
    damagePerStack: 14,
    /** Extra damage when the target is chilled or frozen. */
    chillBonus: 0.5,
    refundPerTarget: 6,
    refundCap: 3,
    freezeDuration: 1.5,
    /** Kindle stack duration and the max stack count. */
    stackDuration: 6,
  },
  frostveilNova: {
    id: 'frostveilNova' as const,
    icon: 'frostveilNova',
    nameKey: 'skill.frostveilNova.name' as const,
    descKey: 'skill.frostveilNova.desc' as const,
    cooldown: 8,
    cost: 25,
    hitAt: 0.16,
    endAt: 0.46,
    radius: 3.2,
    damage: 22,
    chillDuration: 5,
    chillSlowMult: 0.55,
    knockback: 0.4,
    /** Chilled enemies caught by the nova are frozen for this long instead. */
    refreeze: 1.2,
  },
  ashenWard: {
    id: 'ashenWard' as const,
    icon: 'ashenWard',
    nameKey: 'skill.ashenWard.name' as const,
    descKey: 'skill.ashenWard.desc' as const,
    cooldown: 12,
    cost: 30,
    hitAt: 0.12,
    endAt: 0.36,
    shield: 45,
    duration: 6,
    auraRadius: 1.8,
    auraTickDamage: 8,
    auraTickInterval: 0.5,
    burstBase: 15,
    burstRadius: 2.4,
    burstAbsorbRatio: 0.5,
  },
  meteorSigil: {
    id: 'meteorSigil' as const,
    icon: 'meteorSigil',
    nameKey: 'skill.meteorSigil.name' as const,
    descKey: 'skill.meteorSigil.desc' as const,
    cooldown: 9,
    cost: 35,
    hitAt: 0.16,
    endAt: 0.46,
    range: 8.0,
    radius: 2.6,
    delay: 0.9,
    damage: 70,
    burningBonus: 0.3,
    stun: 0.6,
    burnRadius: 2.2,
    burnDuration: 3.0,
    burnTickDamage: 8,
    burnTickInterval: 0.45,
    /** 雙隕: second meteor delay & damage ratio. */
    twinDelay: 0.28,
    twinRatio: 0.45,
  },
  gloamRift: {
    id: 'gloamRift' as const,
    icon: 'gloamRift',
    nameKey: 'skill.gloamRift.name' as const,
    descKey: 'skill.gloamRift.desc' as const,
    cooldown: 14,
    cost: 50,
    hitAt: 0.18,
    endAt: 0.5,
    range: 8.0,
    radius: 2.6,
    duration: 4.0,
    tickInterval: 0.5,
    tickDamage: 12,
    pullSpeed: 1.5,
    collapseDamage: 45,
    chillDuration: 1.5,
    chillSlowMult: 0.7,
  },
} as const;

export type CinderSkillDef = (typeof CINDER_SKILL_DEFS)[CinderSkillId];

export const CINDER_DEFAULT_LOADOUT = {
  RMB: 'kindle',
  Q: 'frostveilNova',
  E: 'ashenWard',
  R: 'meteorSigil',
} as const;

// ---------------------------------------------------------------------------
// Variant effects: 5 active skills × 2 oath tiers × 2 choices = 20 variants.
// (Ember Bolt is the basic attack and has no oath variants.)
// ---------------------------------------------------------------------------

export const CINDER_VARIANT_NUMERIC_KEYS = [
  'kindleCostBonus',
  'kindleRadiusBonus',
  'kindleDamageMult',
  'novaChillBonus',
  'novaSlowBonus',
  'novaRadiusBonus',
  'novaDamageMult',
  'novaFrostbite',
  'novaWard',
  'wardShieldMult',
  'wardAuraRadiusBonus',
  'wardAuraMult',
  'wardDurationBonus',
  'wardEmberGain',
  'meteorDelayBonus',
  'meteorCooldownBonus',
  'meteorRadiusBonus',
  'meteorBurnRadiusBonus',
  'riftRadiusBonus',
  'riftDurationBonus',
  'riftCostBonus',
  'riftCooldownBonus',
  'riftCollapseMult',
] as const;

export const CINDER_VARIANT_BOOLEAN_KEYS = [
  'kindleRekindle',
  'kindleChain',
  'kindleBlaze',
  'wardBurst',
  'meteorTwin',
  'meteorCore',
  'riftCollapse',
  'riftChill',
] as const;

export type CinderVariantNumericKey = (typeof CINDER_VARIANT_NUMERIC_KEYS)[number];
export type CinderVariantBooleanKey = (typeof CINDER_VARIANT_BOOLEAN_KEYS)[number];

const CINDER_NUMERIC_SET = new Set<string>(CINDER_VARIANT_NUMERIC_KEYS);
const CINDER_BOOLEAN_SET = new Set<string>(CINDER_VARIANT_BOOLEAN_KEYS);

const CINDER_VARIANTS: readonly VariantDef[] = [
  // --- Kindle ---
  {
    id: 'rekindle',
    skillId: 'kindle',
    tier: 3,
    nameKey: 'variant.kindle.rekindle.name',
    descKey: 'variant.kindle.rekindle.desc',
    fx: { kindleRekindle: true },
  },
  {
    id: 'frugalKindle',
    skillId: 'kindle',
    tier: 3,
    nameKey: 'variant.kindle.frugalKindle.name',
    descKey: 'variant.kindle.frugalKindle.desc',
    fx: { kindleCostBonus: -8, kindleRadiusBonus: 0.4 },
  },
  {
    id: 'chainKindle',
    skillId: 'kindle',
    tier: 5,
    nameKey: 'variant.kindle.chainKindle.name',
    descKey: 'variant.kindle.chainKindle.desc',
    fx: { kindleChain: true },
  },
  {
    id: 'blazingKindle',
    skillId: 'kindle',
    tier: 5,
    nameKey: 'variant.kindle.blazingKindle.name',
    descKey: 'variant.kindle.blazingKindle.desc',
    fx: { kindleBlaze: true, kindleDamageMult: 0.25 },
  },
  // --- Frostveil Nova ---
  {
    id: 'bitterCold',
    skillId: 'frostveilNova',
    tier: 3,
    nameKey: 'variant.frostveilNova.bitterCold.name',
    descKey: 'variant.frostveilNova.bitterCold.desc',
    fx: { novaChillBonus: 1.5, novaSlowBonus: -0.15 },
  },
  {
    id: 'wideRing',
    skillId: 'frostveilNova',
    tier: 3,
    nameKey: 'variant.frostveilNova.wideRing.name',
    descKey: 'variant.frostveilNova.wideRing.desc',
    fx: { novaRadiusBonus: 0.9, novaDamageMult: 0.3 },
  },
  {
    id: 'frostbite',
    skillId: 'frostveilNova',
    tier: 5,
    nameKey: 'variant.frostveilNova.frostbite.name',
    descKey: 'variant.frostveilNova.frostbite.desc',
    fx: { novaFrostbite: 0.25 },
  },
  {
    id: 'rimeWard',
    skillId: 'frostveilNova',
    tier: 5,
    nameKey: 'variant.frostveilNova.rimeWard.name',
    descKey: 'variant.frostveilNova.rimeWard.desc',
    fx: { novaWard: 18 },
  },
  // --- Ashen Ward ---
  {
    id: 'thickWard',
    skillId: 'ashenWard',
    tier: 3,
    nameKey: 'variant.ashenWard.thickWard.name',
    descKey: 'variant.ashenWard.thickWard.desc',
    fx: { wardShieldMult: 0.4 },
  },
  {
    id: 'blazingShroud',
    skillId: 'ashenWard',
    tier: 3,
    nameKey: 'variant.ashenWard.blazingShroud.name',
    descKey: 'variant.ashenWard.blazingShroud.desc',
    fx: { wardAuraRadiusBonus: 0.8, wardAuraMult: 0.5 },
  },
  {
    id: 'wardBurst',
    skillId: 'ashenWard',
    tier: 5,
    nameKey: 'variant.ashenWard.wardBurst.name',
    descKey: 'variant.ashenWard.wardBurst.desc',
    fx: { wardBurst: true },
  },
  {
    id: 'enduringWard',
    skillId: 'ashenWard',
    tier: 5,
    nameKey: 'variant.ashenWard.enduringWard.name',
    descKey: 'variant.ashenWard.enduringWard.desc',
    fx: { wardDurationBonus: 3, wardEmberGain: 1 },
  },
  // --- Meteor Sigil ---
  {
    id: 'swiftMeteor',
    skillId: 'meteorSigil',
    tier: 3,
    nameKey: 'variant.meteorSigil.swiftMeteor.name',
    descKey: 'variant.meteorSigil.swiftMeteor.desc',
    fx: { meteorDelayBonus: -0.35, meteorCooldownBonus: -1.5 },
  },
  {
    id: 'wideMeteor',
    skillId: 'meteorSigil',
    tier: 3,
    nameKey: 'variant.meteorSigil.wideMeteor.name',
    descKey: 'variant.meteorSigil.wideMeteor.desc',
    fx: { meteorRadiusBonus: 0.8, meteorBurnRadiusBonus: 0.5 },
  },
  {
    id: 'twinMeteor',
    skillId: 'meteorSigil',
    tier: 5,
    nameKey: 'variant.meteorSigil.twinMeteor.name',
    descKey: 'variant.meteorSigil.twinMeteor.desc',
    fx: { meteorTwin: true },
  },
  {
    id: 'moltenCore',
    skillId: 'meteorSigil',
    tier: 5,
    nameKey: 'variant.meteorSigil.moltenCore.name',
    descKey: 'variant.meteorSigil.moltenCore.desc',
    fx: { meteorCore: true },
  },
  // --- Gloam Rift ---
  {
    id: 'deepRift',
    skillId: 'gloamRift',
    tier: 3,
    nameKey: 'variant.gloamRift.deepRift.name',
    descKey: 'variant.gloamRift.deepRift.desc',
    fx: { riftRadiusBonus: 0.6, riftDurationBonus: 1.0 },
  },
  {
    id: 'frugalRift',
    skillId: 'gloamRift',
    tier: 3,
    nameKey: 'variant.gloamRift.frugalRift.name',
    descKey: 'variant.gloamRift.frugalRift.desc',
    fx: { riftCostBonus: -15, riftCooldownBonus: -3 },
  },
  {
    id: 'riftCollapse',
    skillId: 'gloamRift',
    tier: 5,
    nameKey: 'variant.gloamRift.riftCollapse.name',
    descKey: 'variant.gloamRift.riftCollapse.desc',
    fx: { riftCollapse: true, riftCollapseMult: 0.5 },
  },
  {
    id: 'frostRift',
    skillId: 'gloamRift',
    tier: 5,
    nameKey: 'variant.gloamRift.frostRift.name',
    descKey: 'variant.gloamRift.frostRift.desc',
    fx: { riftChill: true },
  },
];

/** Every variant-able entry of the Cinderweaver kit (the 5 active skills). */
export const CINDER_VARIANT_SKILL_IDS = CINDER_SKILL_IDS;

const variantSchema = z
  .array(
    z.object({
      id: z.string().min(1),
      skillId: z.enum(CINDER_SKILL_IDS as [CinderSkillId, ...CinderSkillId[]]),
      tier: z.union([z.literal(3), z.literal(5)]),
      nameKey: z.string().min(1),
      descKey: z.string().min(1),
      fx: z.record(z.string(), z.union([z.number(), z.boolean()])),
    }),
  )
  .length(20)
  .refine((list) => new Set(list.map((v) => `${v.skillId}:${v.tier}:${v.id}`)).size === list.length, 'duplicate cinder variant ids')
  .refine((list) => {
    for (const v of list) {
      for (const key of Object.keys(v.fx)) {
        if (!CINDER_NUMERIC_SET.has(key) && !CINDER_BOOLEAN_SET.has(key)) return false;
      }
    }
    return true;
  }, 'unknown cinder variant fx key')
  .refine((list) => {
    for (const skillId of CINDER_VARIANT_SKILL_IDS) {
      for (const tier of [3, 5] as const) {
        if (list.filter((v) => v.skillId === skillId && v.tier === tier).length !== 2) return false;
      }
    }
    return true;
  }, 'each cinder skill needs two variants per tier');

variantSchema.parse(CINDER_VARIANTS);

// ---------------------------------------------------------------------------
// Talents (2 branches × 10 nodes)
// ---------------------------------------------------------------------------

export type CinderTalentBranchId = 'emberheart' | 'frostveil';

export const CINDER_TALENT_BRANCHES: readonly TalentBranchDef[] = [
  { id: 'emberheart', nameKey: 'talent.branch.emberheart.name', descKey: 'talent.branch.emberheart.desc' },
  { id: 'frostveil', nameKey: 'talent.branch.frostveil.name', descKey: 'talent.branch.frostveil.desc' },
];

interface CinderTalentSeed {
  id: string;
  branch: CinderTalentBranchId;
  tier: number;
  col: 0 | 1;
  maxRank: number;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  effects: { stat: string; perRank: number }[];
}

const CINDER_TALENTS: readonly CinderTalentSeed[] = [
  // --------------------------------------------------------------- Emberheart
  { id: 'cw.eh.emberGlow', branch: 'emberheart', tier: 0, col: 0, maxRank: 3, nameKey: 'talent.cw.eh.emberGlow.name', descKey: 'talent.cw.eh.emberGlow.desc', effects: [{ stat: 'burnDamagePct', perRank: 0.12 }] },
  { id: 'cw.eh.emberWell', branch: 'emberheart', tier: 0, col: 1, maxRank: 3, nameKey: 'talent.cw.eh.emberWell.name', descKey: 'talent.cw.eh.emberWell.desc', effects: [{ stat: 'maxResource', perRank: 12 }] },
  { id: 'cw.eh.kindler', branch: 'emberheart', tier: 1, col: 0, maxRank: 3, nameKey: 'talent.cw.eh.kindler.name', descKey: 'talent.cw.eh.kindler.desc', effects: [{ stat: 'kindleDamagePct', perRank: 0.1 }] },
  { id: 'cw.eh.thickWard', branch: 'emberheart', tier: 1, col: 1, maxRank: 2, nameKey: 'talent.cw.eh.thickWard.name', descKey: 'talent.cw.eh.thickWard.desc', effects: [{ stat: 'wardShieldPct', perRank: 0.18 }] },
  { id: 'cw.eh.reclaim', branch: 'emberheart', tier: 2, col: 0, maxRank: 2, nameKey: 'talent.cw.eh.reclaim.name', descKey: 'talent.cw.eh.reclaim.desc', effects: [{ stat: 'emberRefundPct', perRank: 0.25 }] },
  { id: 'cw.eh.ashenBody', branch: 'emberheart', tier: 2, col: 1, maxRank: 3, nameKey: 'talent.cw.eh.ashenBody.name', descKey: 'talent.cw.eh.ashenBody.desc', effects: [{ stat: 'maxHpPct', perRank: 0.06 }] },
  { id: 'cw.eh.undyingEmbers', branch: 'emberheart', tier: 3, col: 0, maxRank: 1, nameKey: 'talent.cw.eh.undyingEmbers.name', descKey: 'talent.cw.eh.undyingEmbers.desc', effects: [{ stat: 'wardBurstTalent', perRank: 1 }] },
  { id: 'cw.eh.focus', branch: 'emberheart', tier: 3, col: 1, maxRank: 2, nameKey: 'talent.cw.eh.focus.name', descKey: 'talent.cw.eh.focus.desc', effects: [{ stat: 'cooldownRatePct', perRank: 0.08 }] },
  { id: 'cw.eh.rebirth', branch: 'emberheart', tier: 4, col: 0, maxRank: 1, nameKey: 'talent.cw.eh.rebirth.name', descKey: 'talent.cw.eh.rebirth.desc', effects: [{ stat: 'emberRebirth', perRank: 1 }] },
  { id: 'cw.eh.eternalFlame', branch: 'emberheart', tier: 5, col: 0, maxRank: 1, nameKey: 'talent.cw.eh.eternalFlame.name', descKey: 'talent.cw.eh.eternalFlame.desc', effects: [{ stat: 'eternalFlame', perRank: 1 }] },
  // ---------------------------------------------------------------- Frostveil
  { id: 'cw.fv.sharpFrost', branch: 'frostveil', tier: 0, col: 0, maxRank: 3, nameKey: 'talent.cw.fv.sharpFrost.name', descKey: 'talent.cw.fv.sharpFrost.desc', effects: [{ stat: 'damagePct', perRank: 0.05 }] },
  { id: 'cw.fv.deepChill', branch: 'frostveil', tier: 0, col: 1, maxRank: 3, nameKey: 'talent.cw.fv.deepChill.name', descKey: 'talent.cw.fv.deepChill.desc', effects: [{ stat: 'chillDurationBonus', perRank: 0.8 }] },
  { id: 'cw.fv.iceCrystal', branch: 'frostveil', tier: 1, col: 0, maxRank: 3, nameKey: 'talent.cw.fv.iceCrystal.name', descKey: 'talent.cw.fv.iceCrystal.desc', effects: [{ stat: 'critChance', perRank: 0.05 }] },
  { id: 'cw.fv.frostMastery', branch: 'frostveil', tier: 1, col: 1, maxRank: 2, nameKey: 'talent.cw.fv.frostMastery.name', descKey: 'talent.cw.fv.frostMastery.desc', effects: [{ stat: 'frostAmp', perRank: 0.12 }] },
  { id: 'cw.fv.swiftFrost', branch: 'frostveil', tier: 2, col: 0, maxRank: 2, nameKey: 'talent.cw.fv.swiftFrost.name', descKey: 'talent.cw.fv.swiftFrost.desc', effects: [{ stat: 'cooldownRatePct', perRank: 0.08 }] },
  { id: 'cw.fv.shatter', branch: 'frostveil', tier: 2, col: 1, maxRank: 1, nameKey: 'talent.cw.fv.shatter.name', descKey: 'talent.cw.fv.shatter.desc', effects: [{ stat: 'shatter', perRank: 1 }] },
  { id: 'cw.fv.freezeSpread', branch: 'frostveil', tier: 3, col: 0, maxRank: 1, nameKey: 'talent.cw.fv.freezeSpread.name', descKey: 'talent.cw.fv.freezeSpread.desc', effects: [{ stat: 'freezeSpread', perRank: 1 }] },
  { id: 'cw.fv.riftAffinity', branch: 'frostveil', tier: 3, col: 1, maxRank: 2, nameKey: 'talent.cw.fv.riftAffinity.name', descKey: 'talent.cw.fv.riftAffinity.desc', effects: [{ stat: 'riftDamagePct', perRank: 0.2 }] },
  { id: 'cw.fv.winterDomain', branch: 'frostveil', tier: 4, col: 0, maxRank: 1, nameKey: 'talent.cw.fv.winterDomain.name', descKey: 'talent.cw.fv.winterDomain.desc', effects: [{ stat: 'winterDomain', perRank: 1 }] },
  { id: 'cw.fv.winterBreath', branch: 'frostveil', tier: 5, col: 0, maxRank: 1, nameKey: 'talent.cw.fv.winterBreath.name', descKey: 'talent.cw.fv.winterBreath.desc', effects: [{ stat: 'winterBreath', perRank: 1 }] },
];

const cinderTalentSchema = z
  .array(
    z.object({
      id: z.string().min(1),
      branch: z.enum(['emberheart', 'frostveil']),
      tier: z.number().int().min(0).max(5),
      col: z.union([z.literal(0), z.literal(1)]),
      maxRank: z.number().int().min(1).max(5),
      nameKey: z.string().min(1),
      descKey: z.string().min(1),
      effects: z.array(z.object({ stat: z.string().min(1), perRank: z.number() })).min(1),
    }),
  )
  .length(20)
  .refine((nodes) => new Set(nodes.map((n) => n.id)).size === nodes.length, 'duplicate cinder talent ids')
  .refine((nodes) => ['emberheart', 'frostveil'].every((b) => nodes.filter((n) => n.branch === b).length === 10), 'each cinder branch needs 10 nodes')
  .refine((nodes) => ['emberheart', 'frostveil'].every((b) => nodes.filter((n) => n.branch === b && n.tier === 5).length === 1), 'each cinder branch needs one capstone');

cinderTalentSchema.parse(CINDER_TALENTS);

export const CINDERWEAVER_KIT: ClassKit = {
  id: 'cinderweaver',
  nameKey: 'class.cinderweaver.name',
  titleKey: 'class.cinderweaver.title',
  roleKey: 'class.cinderweaver.role',
  descKey: 'class.cinderweaver.desc',
  mechanicKey: 'class.cinderweaver.mechanic',
  color: '#ff8f4a',
  portrait: 'art/key-class-cinderweaver.jpg',
  resource: CINDER_RESOURCE,
  basic: CINDER_BASIC,
  skillIds: CINDER_SKILL_IDS,
  skills: CINDER_SKILL_DEFS as unknown as Record<string, SkillDefBase>,
  variants: CINDER_VARIANTS,
  talentBranches: CINDER_TALENT_BRANCHES,
  talents: CINDER_TALENTS as unknown as ClassKit['talents'],
  defaultLoadout: { ...CINDER_DEFAULT_LOADOUT },
  budget: { ...STARTING_BUDGET },
};

export const CINDER_VARIANTS_EXPORT = CINDER_VARIANTS;
export const CINDER_TALENTS_EXPORT = CINDER_TALENTS;
