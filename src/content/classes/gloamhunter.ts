import { z } from 'zod';
import { STARTING_BUDGET, type BasicAttackDef, type ClassKit, type ResourceDef, type SkillDefBase, type TalentBranchDef, type VariantDef } from './types';
import type { LocaleKey } from '../locales';

export type GloamSkillId =
  | 'piercingShot'
  | 'fanOfThorns'
  | 'huntersMark'
  | 'smokeVeil'
  | 'venomFlask'
  | 'riftVolley';

export const GLOAM_SKILL_IDS: readonly GloamSkillId[] = [
  'piercingShot',
  'fanOfThorns',
  'huntersMark',
  'smokeVeil',
  'venomFlask',
  'riftVolley',
];

export const GLOAM_RESOURCE: ResourceDef = {
  id: 'focus',
  nameKey: 'resource.focus.name',
  descKey: 'resource.focus.desc',
  max: 100,
  starting: 60,
  regenPerSec: 6,
  regenOutOfCombatPerSec: 6,
  regenDelay: 3,
  decayPerSec: 0,
  decayDelay: 0,
  hurtGain: 0,
};

export const GLOAM_BASIC: BasicAttackDef = {
  kind: 'projectile',
  nameKey: 'skill.gloamBolt.name',
  descKey: 'skill.gloamBolt.desc',
  damage: 16,
  range: 7.6,
  arcDeg: 0,
  projectileSpeed: 20,
  projectileRadius: 0.26,
  projectilePierce: 0,
  hitAt: 0.1,
  endAt: 0.3,
  resourceGainPerHit: 5,
  knockback: 0.12,
};

export const GLOAM_SKILL_DEFS = {
  piercingShot: {
    id: 'piercingShot' as const,
    icon: 'piercingShot',
    nameKey: 'skill.piercingShot.name' as const,
    descKey: 'skill.piercingShot.desc' as const,
    cooldown: 3.5,
    cost: 20,
    damage: 40,
    range: 9.5,
    speed: 19,
    radius: 0.3,
    hitAt: 0.14,
    endAt: 0.42,
    /** Focus refunded for each marked enemy hit (capped). */
    refundOnMarked: 12,
    refundCap: 2,
  },
  fanOfThorns: {
    id: 'fanOfThorns' as const,
    icon: 'fanOfThorns',
    nameKey: 'skill.fanOfThorns.name' as const,
    descKey: 'skill.fanOfThorns.desc' as const,
    cooldown: 5,
    cost: 25,
    damage: 22,
    projectiles: 5,
    spreadDeg: 54,
    range: 6.5,
    speed: 17,
    radius: 0.26,
    hitAt: 0.16,
    endAt: 0.46,
    /** Damage multiplier by how many earlier bolts of the same cast already hit that target. */
    repeatMult: [1, 0.7, 0.5, 0.35] as readonly number[],
  },
  huntersMark: {
    id: 'huntersMark' as const,
    icon: 'huntersMark',
    nameKey: 'skill.huntersMark.name' as const,
    descKey: 'skill.huntersMark.desc' as const,
    cooldown: 6,
    cost: 15,
    hitAt: 0.12,
    endAt: 0.36,
    range: 8.5,
    duration: 8,
    /** Extra damage taken by marked enemies (before talents / variants). */
    bonus: 0.25,
    /** Aim assist: an enemy within this distance of the cursor is picked. */
    aimAssist: 2.2,
  },
  smokeVeil: {
    id: 'smokeVeil' as const,
    icon: 'smokeVeil',
    nameKey: 'skill.smokeVeil.name' as const,
    descKey: 'skill.smokeVeil.desc' as const,
    cooldown: 9,
    cost: 15,
    hitAt: 0.06,
    endAt: 0.3,
    distance: 2.3,
    dashDuration: 0.16,
    recoverDuration: 0.14,
    stealthDuration: 2.5,
    cloudRadius: 1.9,
    cloudDuration: 3.0,
    /** Slow applied to enemies inside the smoke once 餘煙 / 毒霧 is invested (1 = none). */
    cloudSlowMult: 0.65,
  },
  venomFlask: {
    id: 'venomFlask' as const,
    icon: 'venomFlask',
    nameKey: 'skill.venomFlask.name' as const,
    descKey: 'skill.venomFlask.desc' as const,
    cooldown: 6,
    cost: 25,
    hitAt: 0.16,
    endAt: 0.44,
    damage: 16,
    range: 7.0,
    speed: 13,
    radius: 2.1,
    cloudDuration: 4.0,
    cloudTickInterval: 0.8,
    cloudStacksPerTick: 1,
    directStacks: 2,
    maxStacks: 5,
    /** Poison damage per stack per tick before multipliers. */
    poisonTickDamage: 5,
    poisonDuration: 4.5,
    poisonTickInterval: 0.5,
  },
  riftVolley: {
    id: 'riftVolley' as const,
    icon: 'riftVolley',
    nameKey: 'skill.riftVolley.name' as const,
    descKey: 'skill.riftVolley.desc' as const,
    cooldown: 10,
    cost: 40,
    hitAt: 0.18,
    endAt: 0.46,
    range: 8.5,
    damage: 28,
    waves: 3,
    waveInterval: 0.42,
    firstWaveDelay: 0.25,
    radius: 2.4,
    /** Extra damage when a marked enemy is caught in the volley: mark explodes. */
    markExplodeDamage: 40,
    markExplodeRadius: 1.8,
    /** Lingering arrows (餘燼箭雨): duration / tick damage / interval. */
    lingerDuration: 2.0,
    lingerTickInterval: 0.5,
    lingerTickDamage: 10,
  },
} as const;

export type GloamSkillDef = (typeof GLOAM_SKILL_DEFS)[GloamSkillId];

export const GLOAM_DEFAULT_LOADOUT = {
  RMB: 'piercingShot',
  Q: 'fanOfThorns',
  E: 'huntersMark',
  R: 'riftVolley',
} as const;

// ---------------------------------------------------------------------------
// Variant effects (24 = 6 skills × 2 tiers × 2 choices)
// ---------------------------------------------------------------------------

export const GLOAM_VARIANT_NUMERIC_KEYS = [
  'pierceDamageMult',
  'pierceRadiusBonus',
  'pierceCooldownBonus',
  'pierceCostBonus',
  'pierceRefundBonus',
  'fanCountBonus',
  'fanArcBonus',
  'fanCooldownBonus',
  'fanCostBonus',
  'fanPierce',
  'fanDamageMult',
  'markBonus',
  'markCleaveRadius',
  'markCooldownBonus',
  'markExecuteBonus',
  'markFocusOnHit',
  'markDurationBonus',
  'smokeDurationBonus',
  'smokeSlow',
  'smokeCooldownBonus',
  'smokeDistanceBonus',
  'smokeStealthBonus',
  'smokeBurstStun',
  'flaskPoisonMult',
  'flaskRadiusBonus',
  'flaskDirectMult',
  'flaskBurstDamage',
  'flaskParalyzeSlow',
  'volleyRadiusBonus',
  'volleyWavesBonus',
  'volleyMarkMult',
  'volleyMarkRadiusBonus',
] as const;

export const GLOAM_VARIANT_BOOLEAN_KEYS = ['pierceTwin', 'pierceRend', 'fanPoison', 'smokeCrit', 'flaskBurst', 'volleyLinger'] as const;

export type GloamVariantNumericKey = (typeof GLOAM_VARIANT_NUMERIC_KEYS)[number];
export type GloamVariantBooleanKey = (typeof GLOAM_VARIANT_BOOLEAN_KEYS)[number];
export type GloamFxKey = GloamVariantNumericKey | GloamVariantBooleanKey;

const GLOAM_NUMERIC_SET = new Set<string>(GLOAM_VARIANT_NUMERIC_KEYS);
const GLOAM_BOOLEAN_SET = new Set<string>(GLOAM_VARIANT_BOOLEAN_KEYS);

const GLOAM_VARIANTS: readonly VariantDef[] = [
  // --- Piercing Shot ---
  {
    id: 'fogsplit',
    skillId: 'piercingShot',
    tier: 3,
    nameKey: 'variant.piercingShot.fogsplit.name',
    descKey: 'variant.piercingShot.fogsplit.desc',
    fx: { pierceDamageMult: 0.25, pierceRadiusBonus: 0.16 },
  },
  {
    id: 'echoingBolt',
    skillId: 'piercingShot',
    tier: 3,
    nameKey: 'variant.piercingShot.echoingBolt.name',
    descKey: 'variant.piercingShot.echoingBolt.desc',
    fx: { pierceCooldownBonus: -1.0, pierceCostBonus: -5 },
  },
  {
    id: 'twinPierce',
    skillId: 'piercingShot',
    tier: 5,
    nameKey: 'variant.piercingShot.twinPierce.name',
    descKey: 'variant.piercingShot.twinPierce.desc',
    fx: { pierceTwin: true },
  },
  {
    id: 'mistRend',
    skillId: 'piercingShot',
    tier: 5,
    nameKey: 'variant.piercingShot.mistRend.name',
    descKey: 'variant.piercingShot.mistRend.desc',
    fx: { pierceRend: true, pierceRefundBonus: 8 },
  },
  // --- Fan of Thorns ---
  {
    id: 'denseThorns',
    skillId: 'fanOfThorns',
    tier: 3,
    nameKey: 'variant.fanOfThorns.denseThorns.name',
    descKey: 'variant.fanOfThorns.denseThorns.desc',
    fx: { fanCountBonus: 2, fanArcBonus: -18 },
  },
  {
    id: 'venomThorns',
    skillId: 'fanOfThorns',
    tier: 3,
    nameKey: 'variant.fanOfThorns.venomThorns.name',
    descKey: 'variant.fanOfThorns.venomThorns.desc',
    fx: { fanPoison: true },
  },
  {
    id: 'tailwind',
    skillId: 'fanOfThorns',
    tier: 5,
    nameKey: 'variant.fanOfThorns.tailwind.name',
    descKey: 'variant.fanOfThorns.tailwind.desc',
    fx: { fanCooldownBonus: -1.5, fanCostBonus: -5 },
  },
  {
    id: 'piercingThorns',
    skillId: 'fanOfThorns',
    tier: 5,
    nameKey: 'variant.fanOfThorns.piercingThorns.name',
    descKey: 'variant.fanOfThorns.piercingThorns.desc',
    fx: { fanPierce: 1, fanDamageMult: 0.2 },
  },
  // --- Hunter's Mark ---
  {
    id: 'deepMark',
    skillId: 'huntersMark',
    tier: 3,
    nameKey: 'variant.huntersMark.deepMark.name',
    descKey: 'variant.huntersMark.deepMark.desc',
    fx: { markBonus: 0.15 },
  },
  {
    id: 'wideMark',
    skillId: 'huntersMark',
    tier: 3,
    nameKey: 'variant.huntersMark.wideMark.name',
    descKey: 'variant.huntersMark.wideMark.desc',
    fx: { markCleaveRadius: 2.2, markCooldownBonus: -1 },
  },
  {
    id: 'reapersMark',
    skillId: 'huntersMark',
    tier: 5,
    nameKey: 'variant.huntersMark.reapersMark.name',
    descKey: 'variant.huntersMark.reapersMark.desc',
    fx: { markExecuteBonus: 0.25 },
  },
  {
    id: 'bloodMark',
    skillId: 'huntersMark',
    tier: 5,
    nameKey: 'variant.huntersMark.bloodMark.name',
    descKey: 'variant.huntersMark.bloodMark.desc',
    fx: { markFocusOnHit: 3, markDurationBonus: 4 },
  },
  // --- Smoke Veil ---
  {
    id: 'lingeringSmoke',
    skillId: 'smokeVeil',
    tier: 3,
    nameKey: 'variant.smokeVeil.lingeringSmoke.name',
    descKey: 'variant.smokeVeil.lingeringSmoke.desc',
    fx: { smokeDurationBonus: 2.0, smokeSlow: 0.35 },
  },
  {
    id: 'fleetStep',
    skillId: 'smokeVeil',
    tier: 3,
    nameKey: 'variant.smokeVeil.fleetStep.name',
    descKey: 'variant.smokeVeil.fleetStep.desc',
    fx: { smokeCooldownBonus: -2.5, smokeDistanceBonus: 0.8 },
  },
  {
    id: 'shadowLeap',
    skillId: 'smokeVeil',
    tier: 5,
    nameKey: 'variant.smokeVeil.shadowLeap.name',
    descKey: 'variant.smokeVeil.shadowLeap.desc',
    fx: { smokeCrit: true },
  },
  {
    id: 'sunVeil',
    skillId: 'smokeVeil',
    tier: 5,
    nameKey: 'variant.smokeVeil.sunVeil.name',
    descKey: 'variant.smokeVeil.sunVeil.desc',
    fx: { smokeStealthBonus: 1.5, smokeBurstStun: 0.8 },
  },
  // --- Venom Flask ---
  {
    id: 'thickVenom',
    skillId: 'venomFlask',
    tier: 3,
    nameKey: 'variant.venomFlask.thickVenom.name',
    descKey: 'variant.venomFlask.thickVenom.desc',
    fx: { flaskPoisonMult: 0.4 },
  },
  {
    id: 'causticFlask',
    skillId: 'venomFlask',
    tier: 3,
    nameKey: 'variant.venomFlask.causticFlask.name',
    descKey: 'variant.venomFlask.causticFlask.desc',
    fx: { flaskRadiusBonus: 0.7, flaskDirectMult: 0.6 },
  },
  {
    id: 'venomBurst',
    skillId: 'venomFlask',
    tier: 5,
    nameKey: 'variant.venomFlask.venomBurst.name',
    descKey: 'variant.venomFlask.venomBurst.desc',
    fx: { flaskBurst: true, flaskBurstDamage: 14 },
  },
  {
    id: 'paralyticVenom',
    skillId: 'venomFlask',
    tier: 5,
    nameKey: 'variant.venomFlask.paralyticVenom.name',
    descKey: 'variant.venomFlask.paralyticVenom.desc',
    fx: { flaskParalyzeSlow: 0.25 },
  },
  // --- Rift Volley ---
  {
    id: 'wideVolley',
    skillId: 'riftVolley',
    tier: 3,
    nameKey: 'variant.riftVolley.wideVolley.name',
    descKey: 'variant.riftVolley.wideVolley.desc',
    fx: { volleyRadiusBonus: 0.7 },
  },
  {
    id: 'barrage',
    skillId: 'riftVolley',
    tier: 3,
    nameKey: 'variant.riftVolley.barrage.name',
    descKey: 'variant.riftVolley.barrage.desc',
    fx: { volleyWavesBonus: 1 },
  },
  {
    id: 'deepScar',
    skillId: 'riftVolley',
    tier: 5,
    nameKey: 'variant.riftVolley.deepScar.name',
    descKey: 'variant.riftVolley.deepScar.desc',
    fx: { volleyMarkMult: 0.6, volleyMarkRadiusBonus: 0.6 },
  },
  {
    id: 'emberVolley',
    skillId: 'riftVolley',
    tier: 5,
    nameKey: 'variant.riftVolley.emberVolley.name',
    descKey: 'variant.riftVolley.emberVolley.desc',
    fx: { volleyLinger: true },
  },
];

const fxSchema = z.record(z.string(), z.union([z.number(), z.boolean()]));
const variantSchema = z
  .array(
    z.object({
      id: z.string().min(1),
      skillId: z.enum(GLOAM_SKILL_IDS as [GloamSkillId, ...GloamSkillId[]]),
      tier: z.union([z.literal(3), z.literal(5)]),
      nameKey: z.string().min(1),
      descKey: z.string().min(1),
      fx: fxSchema,
    }),
  )
  .length(24)
  .refine((list) => new Set(list.map((v) => `${v.skillId}:${v.tier}:${v.id}`)).size === list.length, 'duplicate gloam variant ids')
  .refine((list) => {
    for (const v of list) {
      for (const key of Object.keys(v.fx)) {
        if (!GLOAM_NUMERIC_SET.has(key) && !GLOAM_BOOLEAN_SET.has(key)) return false;
      }
    }
    return true;
  }, 'unknown gloam variant fx key')
  .refine((list) => {
    for (const skillId of GLOAM_SKILL_IDS) {
      for (const tier of [3, 5] as const) {
        if (list.filter((v) => v.skillId === skillId && v.tier === tier).length !== 2) return false;
      }
    }
    return true;
  }, 'each gloam skill needs two variants per tier');

variantSchema.parse(GLOAM_VARIANTS);

// ---------------------------------------------------------------------------
// Talents (2 branches × 10 nodes)
// ---------------------------------------------------------------------------

export type GloamTalentBranchId = 'mistWalker' | 'thornfang';

export const GLOAM_TALENT_BRANCHES: readonly TalentBranchDef[] = [
  { id: 'mistWalker', nameKey: 'talent.branch.mistWalker.name', descKey: 'talent.branch.mistWalker.desc' },
  { id: 'thornfang', nameKey: 'talent.branch.thornfang.name', descKey: 'talent.branch.thornfang.desc' },
];

interface GloamTalentSeed {
  id: string;
  branch: GloamTalentBranchId;
  tier: number;
  col: 0 | 1;
  maxRank: number;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  effects: { stat: string; perRank: number }[];
}

const GLOAM_TALENTS: readonly GloamTalentSeed[] = [
  // ------------------------------------------------------------ Mist Walker
  { id: 'gh.mw.mistStep', branch: 'mistWalker', tier: 0, col: 0, maxRank: 3, nameKey: 'talent.gh.mw.mistStep.name', descKey: 'talent.gh.mw.mistStep.desc', effects: [{ stat: 'dodgeRechargePct', perRank: 0.12 }] },
  { id: 'gh.mw.lithe', branch: 'mistWalker', tier: 0, col: 1, maxRank: 3, nameKey: 'talent.gh.mw.lithe.name', descKey: 'talent.gh.mw.lithe.desc', effects: [{ stat: 'maxHpPct', perRank: 0.06 }] },
  { id: 'gh.mw.smokeLung', branch: 'mistWalker', tier: 1, col: 0, maxRank: 2, nameKey: 'talent.gh.mw.smokeLung.name', descKey: 'talent.gh.mw.smokeLung.desc', effects: [{ stat: 'smokeDurationBonus', perRank: 0.7 }] },
  { id: 'gh.mw.venomDust', branch: 'mistWalker', tier: 1, col: 1, maxRank: 1, nameKey: 'talent.gh.mw.venomDust.name', descKey: 'talent.gh.mw.venomDust.desc', effects: [{ stat: 'smokeCloudSlow', perRank: 1 }] },
  { id: 'gh.mw.focusSpring', branch: 'mistWalker', tier: 2, col: 0, maxRank: 2, nameKey: 'talent.gh.mw.focusSpring.name', descKey: 'talent.gh.mw.focusSpring.desc', effects: [{ stat: 'resourceGainPct', perRank: 0.15 }] },
  { id: 'gh.mw.herbalism', branch: 'mistWalker', tier: 2, col: 1, maxRank: 2, nameKey: 'talent.gh.mw.herbalism.name', descKey: 'talent.gh.mw.herbalism.desc', effects: [{ stat: 'potionHealPct', perRank: 0.15 }] },
  { id: 'gh.mw.shadowStrike', branch: 'mistWalker', tier: 3, col: 0, maxRank: 1, nameKey: 'talent.gh.mw.shadowStrike.name', descKey: 'talent.gh.mw.shadowStrike.desc', effects: [{ stat: 'stealthCrit', perRank: 1 }] },
  { id: 'gh.mw.mistArmor', branch: 'mistWalker', tier: 3, col: 1, maxRank: 2, nameKey: 'talent.gh.mw.mistArmor.name', descKey: 'talent.gh.mw.mistArmor.desc', effects: [{ stat: 'damageReductionPct', perRank: 0.05 }] },
  { id: 'gh.mw.slipAway', branch: 'mistWalker', tier: 4, col: 0, maxRank: 1, nameKey: 'talent.gh.mw.slipAway.name', descKey: 'talent.gh.mw.slipAway.desc', effects: [{ stat: 'smokeEvade', perRank: 1 }] },
  { id: 'gh.mw.ghostForm', branch: 'mistWalker', tier: 5, col: 0, maxRank: 1, nameKey: 'talent.gh.mw.ghostForm.name', descKey: 'talent.gh.mw.ghostForm.desc', effects: [{ stat: 'ghostForm', perRank: 1 }] },
  // --------------------------------------------------------------- Thornfang
  { id: 'gh.tf.razorFletching', branch: 'thornfang', tier: 0, col: 0, maxRank: 3, nameKey: 'talent.gh.tf.razorFletching.name', descKey: 'talent.gh.tf.razorFletching.desc', effects: [{ stat: 'damagePct', perRank: 0.05 }] },
  { id: 'gh.tf.venomLore', branch: 'thornfang', tier: 0, col: 1, maxRank: 3, nameKey: 'talent.gh.tf.venomLore.name', descKey: 'talent.gh.tf.venomLore.desc', effects: [{ stat: 'poisonDamagePct', perRank: 0.15 }] },
  { id: 'gh.tf.hawkEye', branch: 'thornfang', tier: 1, col: 0, maxRank: 3, nameKey: 'talent.gh.tf.hawkEye.name', descKey: 'talent.gh.tf.hawkEye.desc', effects: [{ stat: 'critChance', perRank: 0.05 }] },
  { id: 'gh.tf.deepMark', branch: 'thornfang', tier: 1, col: 1, maxRank: 2, nameKey: 'talent.gh.tf.deepMark.name', descKey: 'talent.gh.tf.deepMark.desc', effects: [{ stat: 'markDamagePct', perRank: 0.08 }] },
  { id: 'gh.tf.swift', branch: 'thornfang', tier: 2, col: 0, maxRank: 2, nameKey: 'talent.gh.tf.swift.name', descKey: 'talent.gh.tf.swift.desc', effects: [{ stat: 'cooldownRatePct', perRank: 0.1 }] },
  { id: 'gh.tf.focusWell', branch: 'thornfang', tier: 2, col: 1, maxRank: 2, nameKey: 'talent.gh.tf.focusWell.name', descKey: 'talent.gh.tf.focusWell.desc', effects: [{ stat: 'maxResource', perRank: 15 }] },
  { id: 'gh.tf.markEcho', branch: 'thornfang', tier: 3, col: 0, maxRank: 1, nameKey: 'talent.gh.tf.markEcho.name', descKey: 'talent.gh.tf.markEcho.desc', effects: [{ stat: 'markEcho', perRank: 1 }] },
  { id: 'gh.tf.venomSpread', branch: 'thornfang', tier: 3, col: 1, maxRank: 1, nameKey: 'talent.gh.tf.venomSpread.name', descKey: 'talent.gh.tf.venomSpread.desc', effects: [{ stat: 'poisonSpread', perRank: 1 }] },
  { id: 'gh.tf.executioner', branch: 'thornfang', tier: 4, col: 0, maxRank: 1, nameKey: 'talent.gh.tf.executioner.name', descKey: 'talent.gh.tf.executioner.desc', effects: [{ stat: 'executePct', perRank: 0.25 }] },
  { id: 'gh.tf.thousandArrows', branch: 'thornfang', tier: 5, col: 0, maxRank: 1, nameKey: 'talent.gh.tf.thousandArrows.name', descKey: 'talent.gh.tf.thousandArrows.desc', effects: [{ stat: 'thornCapstone', perRank: 1 }] },
];

const gloamTalentSchema = z
  .array(
    z.object({
      id: z.string().min(1),
      branch: z.enum(['mistWalker', 'thornfang']),
      tier: z.number().int().min(0).max(5),
      col: z.union([z.literal(0), z.literal(1)]),
      maxRank: z.number().int().min(1).max(5),
      nameKey: z.string().min(1),
      descKey: z.string().min(1),
      effects: z.array(z.object({ stat: z.string().min(1), perRank: z.number() })).min(1),
    }),
  )
  .length(20)
  .refine((nodes) => new Set(nodes.map((n) => n.id)).size === nodes.length, 'duplicate gloam talent ids')
  .refine((nodes) => ['mistWalker', 'thornfang'].every((b) => nodes.filter((n) => n.branch === b).length === 10), 'each gloam branch needs 10 nodes')
  .refine((nodes) => ['mistWalker', 'thornfang'].every((b) => nodes.filter((n) => n.branch === b && n.tier === 5).length === 1), 'each gloam branch needs one capstone');

gloamTalentSchema.parse(GLOAM_TALENTS);

export const GLOAMHUNTER_KIT: ClassKit = {
  id: 'gloamhunter',
  nameKey: 'class.gloamhunter.name',
  titleKey: 'class.gloamhunter.title',
  roleKey: 'class.gloamhunter.role',
  descKey: 'class.gloamhunter.desc',
  mechanicKey: 'class.gloamhunter.mechanic',
  color: '#6fd3bf',
  portrait: 'art/key-class-gloamhunter.jpg',
  resource: GLOAM_RESOURCE,
  basic: GLOAM_BASIC,
  skillIds: GLOAM_SKILL_IDS,
  skills: GLOAM_SKILL_DEFS as unknown as Record<string, SkillDefBase>,
  variants: GLOAM_VARIANTS,
  talentBranches: GLOAM_TALENT_BRANCHES,
  talents: GLOAM_TALENTS as unknown as ClassKit['talents'],
  defaultLoadout: { ...GLOAM_DEFAULT_LOADOUT },
  budget: { ...STARTING_BUDGET },
};

export const GLOAM_VARIANTS_EXPORT = GLOAM_VARIANTS;
export const GLOAM_TALENTS_EXPORT = GLOAM_TALENTS;
