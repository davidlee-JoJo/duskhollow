import { z } from 'zod';
import {
  LOADOUT_SLOTS,
  MAX_SKILL_LEVEL,
  VARIANT_BOOLEAN_KEYS,
  VARIANT_NUMERIC_KEYS,
  emptyResolvedFx,
  type ResolvedVariantFx,
} from './skills';
import {
  STARTING_BUDGET,
  classKit,
  findVariantInKit,
  isClassId,
  isKnownSkill,
  sanitizeLoadoutFor,
  tierGate,
  type ClassId,
  type ClassKit,
  type Loadout,
  type LoadoutSlot,
  type VariantTier,
} from './classes';
import {
  ATTR_DEFS,
  AttributesSchema,
  MAX_LEVEL,
  PARAGON_BONUS,
  PARAGON_MAX,
  emptyAttributes,
  type AttrId,
} from './progression';
import { PLAYER } from './combat';

/**
 * Prototype point budget used by P2A/P2B. Every fresh character starts with
 * this budget (level 5, 6 skill points, 12 talent points) so builds can be
 * explored immediately; P2D keeps the same pool for all three classes.
 */
export const PROTOTYPE_BUDGET = STARTING_BUDGET;

export interface VariantChoice {
  3?: string;
  5?: string;
}

export interface BuildState {
  classId: ClassId;
  level: number;
  xp: number;
  /** D-25 (D): post-Lv-30 paragon level (0–99) and its XP progress. */
  paragon: number;
  paragonXp: number;
  skillPoints: number;
  talentPoints: number;
  attributePoints: number;
  attributes: Record<AttrId, number>;
  skillLevels: Record<string, number>;
  variants: Record<string, VariantChoice>;
  talents: Record<string, number>;
  loadout: Loadout;
}

/** Plain numeric contribution from equipped items (computed by the item module). */
export interface GearStats {
  maxHp: number;
  armor: number;
  damagePct: number;
  basicDamagePct: number;
  skillDamagePct: number;
  burnDamagePct: number;
  critChance: number;
  critDamagePct: number;
  cooldownRatePct: number;
  oathMax: number;
  oathGainPct: number;
  moveSpeedPct: number;
  potionHealPct: number;
  damageReductionPct: number;
  thornsDamage: number;
  powers: string[];
}

export const EMPTY_GEAR_STATS: GearStats = {
  maxHp: 0,
  armor: 0,
  damagePct: 0,
  basicDamagePct: 0,
  skillDamagePct: 0,
  burnDamagePct: 0,
  critChance: 0,
  critDamagePct: 0,
  cooldownRatePct: 0,
  oathMax: 0,
  oathGainPct: 0,
  moveSpeedPct: 0,
  potionHealPct: 0,
  damageReductionPct: 0,
  thornsDamage: 0,
  powers: [],
};

export interface BuildMods {
  classId: ClassId;
  maxHpMult: number;
  maxHpFlat: number;
  /** Flat bonus to the class resource maximum (Oathfire / Focus / Ember). */
  maxResourceBonus: number;
  /** Multiplier on all class resource gains. */
  resourceGainMult: number;
  /** Global multiplicative damage for basic attacks and skills (not DoT ticks). */
  damageMult: number;
  basicDamageMult: number;
  skillDamageMult: number;
  burnDamageMult: number;
  critChance: number;
  critMult: number;
  /** Cooldowns tick `cooldownRate` seconds per simulated second. */
  cooldownRate: number;
  /** Incoming damage after armor and talents: multiplied by (1 - reductions). */
  armorMult: number;
  damageReduction: number;
  guardedBasicBonus: number;
  thornsDamage: number;
  bulwarkCooldownBonus: number;
  guardKnockbackImmune: boolean;
  lastStand: boolean;
  lastStandCooldown: number;
  unbrokenCapstone: boolean;
  dodgeRechargeMult: number;
  potionHealMult: number;
  moveSpeedMult: number;
  brandOathRefund: number;
  burnSpread: boolean;
  brandSplashPct: number;
  executePct: number;
  emberAvatar: boolean;
  /** Ironbound-typed variant bag (holes default to 0 / false). */
  fx: ResolvedVariantFx;
  /** Generic variant aggregates across the active kit. */
  variantFx: Readonly<Record<string, number>>;
  variantFlags: Readonly<Record<string, boolean>>;
  /** Aggregated talent stats for the active kit (stat -> total). */
  talentStats: Readonly<Record<string, number>>;
  powers: ReadonlySet<string>;
}

export const EMPTY_TALENT_STATS: Readonly<Record<string, number>> = Object.freeze({});
export const EMPTY_VARIANT_FX: Readonly<Record<string, number>> = Object.freeze({});
export const EMPTY_VARIANT_FLAGS: Readonly<Record<string, boolean>> = Object.freeze({});

const buildSchema = z.object({
  classId: z.string().optional(),
  level: z.number().int().min(1).max(MAX_LEVEL).default(1),
  xp: z.number().int().min(0).default(0),
  paragon: z.number().int().min(0).max(PARAGON_MAX).default(0),
  paragonXp: z.number().int().min(0).default(0),
  skillPoints: z.number().int().min(0).max(99),
  talentPoints: z.number().int().min(0).max(99),
  attributePoints: z.number().int().min(0).max(999).default(0),
  attributes: AttributesSchema.default({ might: 0, finesse: 0, vigor: 0, will: 0 }),
  skillLevels: z.record(z.string(), z.unknown()).optional(),
  variants: z.record(z.string(), z.unknown()).optional(),
  talents: z.record(z.string(), z.number().int().min(0)).optional(),
  loadout: z.record(z.string(), z.unknown()).optional(),
});

function baseSkillLevels(kit: ClassKit): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of kit.skillIds) out[id] = 1;
  return out;
}

function emptyVariants(kit: ClassKit): Record<string, VariantChoice> {
  const out: Record<string, VariantChoice> = {};
  for (const id of kit.skillIds) out[id] = {};
  return out;
}

export function createDefaultBuild(classId: ClassId = 'ironbound'): BuildState {
  const kit = classKit(classId);
  return {
    classId: kit.id,
    level: kit.budget.level,
    xp: 0,
    paragon: 0,
    paragonXp: 0,
    skillPoints: kit.budget.skillPoints,
    talentPoints: kit.budget.talentPoints,
    attributePoints: 0,
    attributes: emptyAttributes(),
    skillLevels: baseSkillLevels(kit),
    variants: emptyVariants(kit),
    talents: {},
    loadout: sanitizeLoadoutFor(kit, kit.defaultLoadout),
  };
}

/** Keep a loadout valid for the kit that owns this build: unique skills, all known ids. */
export function sanitizeLoadout(loadout: Partial<Loadout> | undefined, kit: ClassKit = classKit('ironbound')): Loadout {
  return sanitizeLoadoutFor(kit, loadout);
}

function readVariantChoice(raw: unknown): VariantChoice {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const out: VariantChoice = {};
  if (typeof obj[3] === 'string') out[3] = obj[3];
  if (typeof obj[5] === 'string') out[5] = obj[5];
  return out;
}

/**
 * Validate persisted/imported build data and repair soft issues
 * (unknown class → Ironbound, unknown talents/skills/variants dropped, loadout re-sanitized).
 */
export function normalizeBuild(raw: unknown): BuildState {
  const parsed = buildSchema.safeParse(raw);
  if (!parsed.success) {
    // v2-era callers sometimes pass a bare classId; still return a sane default for it.
    const classId = raw && typeof raw === 'object' && isClassId((raw as { classId?: unknown }).classId) ? ((raw as { classId: ClassId }).classId) : 'ironbound';
    return createDefaultBuild(classId);
  }
  const data = parsed.data;
  const kit = classKit(data.classId);

  const talents: Record<string, number> = {};
  for (const node of kit.talents) {
    const rank = data.talents?.[node.id];
    if (typeof rank === 'number' && rank > 0) talents[node.id] = Math.min(node.maxRank, Math.floor(rank));
  }

  const skillLevels = baseSkillLevels(kit);
  for (const skillId of kit.skillIds) {
    const lv = data.skillLevels?.[skillId];
    if (typeof lv === 'number' && Number.isFinite(lv)) {
      skillLevels[skillId] = Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(lv)));
    }
  }

  const variants = emptyVariants(kit);
  for (const skillId of kit.skillIds) {
    const choice = readVariantChoice(data.variants?.[skillId]);
    for (const tier of [3, 5] as const) {
      const id = choice[tier];
      if (id && findVariantInKit(kit, skillId, tier, id)) variants[skillId][tier] = id;
    }
  }

  const loadoutInput: Partial<Loadout> = {};
  for (const slot of LOADOUT_SLOTS) {
    const v = data.loadout?.[slot];
    if (typeof v === 'string') loadoutInput[slot] = v;
  }

  return {
    classId: kit.id,
    level: data.level,
    xp: data.xp,
    paragon: data.paragon,
    paragonXp: data.paragonXp,
    skillPoints: data.skillPoints,
    talentPoints: data.talentPoints,
    attributePoints: data.attributePoints,
    attributes: { ...emptyAttributes(), ...data.attributes },
    skillLevels,
    variants,
    talents,
    loadout: sanitizeLoadoutFor(kit, loadoutInput),
  };
}

// ---------------------------------------------------------------------------
// Pure mutation helpers (return new BuildState)
// ---------------------------------------------------------------------------

function kitOf(build: BuildState): ClassKit {
  return classKit(build.classId);
}

export function skillLevel(build: BuildState, id: string): number {
  return build.skillLevels[id] ?? 1;
}

export function spentSkillPoints(build: BuildState): number {
  return kitOf(build).skillIds.reduce((sum, id) => sum + (skillLevel(build, id) - 1), 0);
}

export function spentInBranch(build: BuildState, branch: string): number {
  return kitOf(build)
    .talents.filter((n) => n.branch === branch)
    .reduce((sum, n) => sum + (build.talents[n.id] ?? 0), 0);
}

export function spentTalentPoints(build: BuildState): number {
  return kitOf(build).talents.reduce((sum, n) => sum + (build.talents[n.id] ?? 0), 0);
}

export function canUpgradeSkill(build: BuildState, id: string): boolean {
  return build.skillPoints > 0 && isKnownSkill(kitOf(build), id) && skillLevel(build, id) < MAX_SKILL_LEVEL;
}

export function upgradeSkill(build: BuildState, id: string): BuildState {
  if (!canUpgradeSkill(build, id)) return build;
  return {
    ...build,
    skillPoints: build.skillPoints - 1,
    skillLevels: { ...build.skillLevels, [id]: skillLevel(build, id) + 1 },
  };
}

export function isVariantUnlocked(build: BuildState, skillId: string, tier: VariantTier): boolean {
  return skillLevel(build, skillId) >= tier;
}

export function chooseVariant(
  build: BuildState,
  skillId: string,
  tier: VariantTier,
  variantId: string | null,
): BuildState {
  const kit = kitOf(build);
  if (!isKnownSkill(kit, skillId)) return build;
  if (variantId !== null) {
    if (!isVariantUnlocked(build, skillId, tier)) return build;
    if (!findVariantInKit(kit, skillId, tier, variantId)) return build;
  }
  const next: VariantChoice = { ...(build.variants[skillId] ?? {}) };
  if (variantId === null) delete next[tier];
  else next[tier] = variantId;
  return { ...build, variants: { ...build.variants, [skillId]: next } };
}

export type TalentAvailability = 'available' | 'maxed' | 'no-points' | 'tier-locked' | 'unknown';

export function talentAvailability(build: BuildState, nodeId: string): TalentAvailability {
  const kit = kitOf(build);
  const node = kit.talents.find((n) => n.id === nodeId);
  if (!node) return 'unknown';
  const rank = build.talents[nodeId] ?? 0;
  if (rank >= node.maxRank) return 'maxed';
  if (spentInBranch(build, node.branch) < tierGate(node.tier)) return 'tier-locked';
  if (build.talentPoints <= 0) return 'no-points';
  return 'available';
}

export function learnTalent(build: BuildState, nodeId: string): BuildState {
  if (talentAvailability(build, nodeId) !== 'available') return build;
  const rank = build.talents[nodeId] ?? 0;
  return {
    ...build,
    talentPoints: build.talentPoints - 1,
    talents: { ...build.talents, [nodeId]: rank + 1 },
  };
}

export function setLoadoutSlot(build: BuildState, slot: LoadoutSlot, skillId: string): BuildState {
  const kit = kitOf(build);
  if (!isKnownSkill(kit, skillId)) return build;
  const current = build.loadout[slot];
  if (current === skillId) return build;
  const nextLoadout: Loadout = { ...build.loadout };
  const otherSlot = LOADOUT_SLOTS.find((s) => s !== slot && nextLoadout[s] === skillId);
  if (otherSlot) nextLoadout[otherSlot] = current;
  nextLoadout[slot] = skillId;
  return { ...build, loadout: sanitizeLoadoutFor(kit, nextLoadout) };
}

export function respecBuild(build: BuildState): BuildState {
  const fresh = createDefaultBuild(build.classId);
  return {
    ...fresh,
    level: build.level,
    xp: build.xp,
    paragon: build.paragon ?? 0,
    paragonXp: build.paragonXp ?? 0,
    // Refund exactly what this build has earned: unspent pool + everything already invested.
    // (Deriving from a fresh Lv 1 build would silently drop level-up points.)
    skillPoints: build.skillPoints + spentSkillPoints(build),
    talentPoints: build.talentPoints + spentTalentPoints(build),
    attributePoints: build.attributePoints + spentAttributePoints(build),
    loadout: sanitizeLoadoutFor(kitOf(build), build.loadout),
  };
}

export function spentAttributePoints(build: BuildState): number {
  return Object.values(build.attributes ?? {}).reduce((sum, n) => sum + (n ?? 0), 0);
}

export function canSpendAttribute(build: BuildState): boolean {
  return build.attributePoints > 0;
}

/** Spend one attribute point on Might / Finesse / Vigor / Will. */
export function spendAttribute(build: BuildState, attr: AttrId): BuildState {
  if (build.attributePoints <= 0) return build;
  return {
    ...build,
    attributePoints: build.attributePoints - 1,
    attributes: { ...emptyAttributes(), ...build.attributes, [attr]: (build.attributes?.[attr] ?? 0) + 1 },
  };
}

// ---------------------------------------------------------------------------
// Derived modifiers
// ---------------------------------------------------------------------------

export function armorDamageMult(armor: number): number {
  if (armor <= 0) return 1;
  const reduction = Math.min(0.6, armor / (armor + 80));
  return 1 - reduction;
}

export interface VariantAggregate {
  nums: Record<string, number>;
  flags: Record<string, boolean>;
}

/** Aggregate every selected & unlocked oath variant of the active kit. */
export function resolveVariantAggregate(build: BuildState): VariantAggregate {
  const kit = kitOf(build);
  const nums: Record<string, number> = {};
  const flags: Record<string, boolean> = {};
  for (const skillId of kit.skillIds) {
    const choice = build.variants[skillId];
    if (!choice) continue;
    for (const tier of [3, 5] as const) {
      if (!isVariantUnlocked(build, skillId, tier)) continue;
      const def = findVariantInKit(kit, skillId, tier, choice[tier]);
      if (!def) continue;
      for (const [key, value] of Object.entries(def.fx)) {
        if (typeof value === 'number') nums[key] = (nums[key] ?? 0) + value;
        else if (typeof value === 'boolean') flags[key] = Boolean(flags[key]) || value;
      }
    }
  }
  return { nums, flags };
}

/** Ironbound-typed resolved fx bag (missing keys default to 0 / false). */
export function resolveVariantFx(build: BuildState): ResolvedVariantFx {
  const { nums, flags } = resolveVariantAggregate(build);
  const out = emptyResolvedFx() as unknown as Record<string, number | boolean>;
  for (const key of VARIANT_NUMERIC_KEYS) out[key] = nums[key] ?? 0;
  for (const key of VARIANT_BOOLEAN_KEYS) out[key] = flags[key] === true;
  return out as unknown as ResolvedVariantFx;
}

/** Aggregate all talent ranks of the active kit into a stat → total map. */
export function talentTotals(build: BuildState): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const node of kitOf(build).talents) {
    const rank = build.talents[node.id] ?? 0;
    if (rank <= 0) continue;
    for (const effect of node.effects) {
      totals[effect.stat] = (totals[effect.stat] ?? 0) + effect.perRank * rank;
    }
  }
  return totals;
}

export function computeBuildMods(build: BuildState, gear: GearStats = EMPTY_GEAR_STATS): BuildMods {
  const kit = kitOf(build);
  const t = talentTotals(build);
  const { nums: vfx, flags: vflags } = resolveVariantAggregate(build);
  const num = (stat: string): number => t[stat] ?? 0;
  const attrs = { ...emptyAttributes(), ...(build.attributes ?? {}) };
  const fx = resolveVariantFx(build);

  const damageReduction = Math.min(
    0.6,
    Math.max(0, num('damageReductionPct') + gear.damageReductionPct),
  );

  const mods: BuildMods = {
    classId: kit.id,
    maxHpMult: 1 + num('maxHpPct'),
    maxHpFlat: gear.maxHp + attrs.vigor * ATTR_DEFS.vigor.maxHpFlat,
    maxResourceBonus: num('maxResource') + gear.oathMax + attrs.will * ATTR_DEFS.will.maxOathfire,
    resourceGainMult: 1 + num('resourceGainPct') + gear.oathGainPct,
    damageMult: 1 + num('damagePct') + gear.damagePct + attrs.might * ATTR_DEFS.might.damagePct,
    basicDamageMult: 1 + gear.basicDamagePct,
    skillDamageMult: 1 + gear.skillDamagePct + attrs.will * ATTR_DEFS.will.skillDamagePct,
    burnDamageMult: 1 + num('burnDamagePct') + gear.burnDamagePct,
    critChance: Math.min(
      0.75,
      Math.max(0, num('critChance') + gear.critChance + attrs.finesse * ATTR_DEFS.finesse.critChance),
    ),
    critMult: 1.6 + gear.critDamagePct + attrs.finesse * ATTR_DEFS.finesse.critDamagePct,
    cooldownRate: 1 + num('cooldownRatePct') + gear.cooldownRatePct,
    armorMult: armorDamageMult(gear.armor),
    damageReduction,
    guardedBasicBonus: num('guardedBasicDamagePct'),
    thornsDamage: num('thornsDamage') + gear.thornsDamage,
    bulwarkCooldownBonus: num('bulwarkEcho') > 0 ? -1.5 : 0,
    guardKnockbackImmune: num('bulwarkEcho') > 0,
    lastStand: num('lastStand') > 0,
    lastStandCooldown: 22,
    unbrokenCapstone: num('unbrokenCapstone') > 0,
    dodgeRechargeMult: Math.max(0.35, 1 - num('dodgeRechargePct')),
    potionHealMult: 1 + num('potionHealPct') + gear.potionHealPct + attrs.vigor * ATTR_DEFS.vigor.potionHealPct,
    moveSpeedMult: 1 + gear.moveSpeedPct,
    brandOathRefund: num('brandOathRefund'),
    burnSpread: num('burnSpread') > 0,
    brandSplashPct: num('brandSplashPct') + fx.brandSplashBonus,
    executePct: num('executePct'),
    emberAvatar: num('emberAvatar') > 0,
    fx,
    variantFx: vfx,
    variantFlags: vflags,
    talentStats: t,
    powers: new Set(gear.powers),
  };

  // D-23: twelve additional legendary powers (pool 6 → 18) wired as build-level modifiers.
  const has = (power: string): boolean => mods.powers.has(power);
  if (has('stormLantern')) {
    mods.maxResourceBonus += 18;
    mods.resourceGainMult *= 1.12;
  }
  if (has('gravecallerMaul')) {
    mods.damageMult *= 1.1;
    mods.thornsDamage += 8;
  }
  if (has('huntersTalisman')) {
    mods.critChance = Math.min(0.75, mods.critChance + 0.05);
    mods.critMult += 0.2;
  }
  if (has('windstepBoots')) {
    mods.moveSpeedMult *= 1.12;
    mods.dodgeRechargeMult *= 0.8;
  }
  if (has('ironVowCuirass')) {
    mods.maxHpMult *= 1.12;
    mods.damageReduction = Math.min(0.6, mods.damageReduction + 0.03);
  }
  if (has('emberheartLocket')) {
    mods.maxHpFlat += 35;
    mods.damageReduction = Math.min(0.6, mods.damageReduction + 0.02);
  }
  if (has('kindlingWraps')) {
    mods.burnDamageMult *= 1.2;
    mods.skillDamageMult *= 1.08;
  }
  if (has('dawnwardSallet')) {
    mods.damageMult *= 1.08;
    mods.critChance = Math.min(0.75, mods.critChance + 0.04);
  }
  if (has('gloamstrideTreads')) {
    mods.cooldownRate += 0.08;
    mods.moveSpeedMult *= 1.05;
  }
  if (has('thornboundMail')) {
    mods.thornsDamage += 15;
    mods.damageReduction = Math.min(0.6, mods.damageReduction + 0.02);
  }
  if (has('aegisOfDusk')) {
    mods.damageReduction = Math.min(0.6, mods.damageReduction + 0.03);
    mods.maxHpFlat += 25;
  }
  if (has('oathbreakersCharm')) {
    mods.maxResourceBonus += 20;
    mods.resourceGainMult *= 1.15;
  }
  // D-25 (D): paragon levels grant small, always-on combat bonuses (neutral at paragon 0).
  const paragon = Math.max(0, Math.min(PARAGON_MAX, Math.floor(build.paragon ?? 0)));
  if (paragon > 0) {
    mods.damageMult *= 1 + paragon * PARAGON_BONUS.damagePct;
    mods.maxHpMult *= 1 + paragon * PARAGON_BONUS.maxHpPct;
    mods.critChance = Math.min(0.75, mods.critChance + paragon * PARAGON_BONUS.critChance);
    mods.resourceGainMult *= 1 + paragon * PARAGON_BONUS.resourceGainPct;
  }
  return mods;
}

/** Display summary of derived numbers (used by the build panel + HUD). */
export interface BuildSummary {
  classId: ClassId;
  maxHp: number;
  maxResource: number;
  damagePct: number;
  burnPct: number;
  critChance: number;
  critMult: number;
  cooldownRatePct: number;
  damageReductionPct: number;
  armorMult: number;
  armor: number;
  moveSpeedPct: number;
  talentPointsSpent: number;
  skillPointsSpent: number;
}

export function summarizeBuild(build: BuildState, gear: GearStats = EMPTY_GEAR_STATS): BuildSummary {
  const kit = kitOf(build);
  const mods = computeBuildMods(build, gear);
  return {
    classId: kit.id,
    maxHp: Math.round(PLAYER.maxHp * mods.maxHpMult + mods.maxHpFlat),
    maxResource: kit.resource.max + mods.maxResourceBonus,
    damagePct: Math.round((mods.damageMult - 1) * 100),
    burnPct: Math.round((mods.burnDamageMult - 1) * 100),
    critChance: Math.round(mods.critChance * 1000) / 10,
    critMult: Math.round(mods.critMult * 100) / 100,
    cooldownRatePct: Math.round((mods.cooldownRate - 1) * 100),
    damageReductionPct: Math.round((1 - (1 - mods.damageReduction) * mods.armorMult) * 1000) / 10,
    armorMult: mods.armorMult,
    armor: gear.armor,
    moveSpeedPct: Math.round((mods.moveSpeedMult - 1) * 100),
    talentPointsSpent: spentTalentPoints(build),
    skillPointsSpent: spentSkillPoints(build),
  };
}

/** Branch node list for a build's kit. */
export function branchNodes(branch: string, kit: ClassKit = classKit('ironbound')) {
  return kit.talents.filter((n) => n.branch === branch);
}

/** Total variant definitions available (sanity helper for content tests). */
export const VARIANT_COUNT = 24;
export const TALENT_BRANCH_COUNT = 2;
export const TALENT_NODE_COUNT = 20;
