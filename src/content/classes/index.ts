import { IRONBOUND_KIT } from './ironbound';
import { GLOAMHUNTER_KIT } from './gloamhunter';
import { CINDERWEAVER_KIT } from './cinderweaver';
import {
  CLASS_IDS,
  LOADOUT_SLOTS,
  type ClassId,
  type ClassKit,
  type Loadout,
  type SkillDefBase,
  type TalentNodeDef,
  type VariantDef,
  type VariantTier,
} from './types';

export * from './types';
export { IRONBOUND_KIT, IRONBOUND_RESOURCE, IRONBOUND_BASIC, IRONBOUND_BRANCHES } from './ironbound';
export { GLOAMHUNTER_KIT, GLOAM_RESOURCE, GLOAM_BASIC, GLOAM_SKILL_DEFS, GLOAM_SKILL_IDS, GLOAM_DEFAULT_LOADOUT, GLOAM_VARIANT_NUMERIC_KEYS, GLOAM_VARIANT_BOOLEAN_KEYS } from './gloamhunter';
export { CINDERWEAVER_KIT, CINDER_RESOURCE, CINDER_BASIC, CINDER_SKILL_DEFS, CINDER_SKILL_IDS, CINDER_DEFAULT_LOADOUT, CINDER_VARIANT_NUMERIC_KEYS, CINDER_VARIANT_BOOLEAN_KEYS } from './cinderweaver';

/** Registry of every playable class kit. */
export const CLASS_KITS: Record<ClassId, ClassKit> = {
  ironbound: IRONBOUND_KIT,
  gloamhunter: GLOAMHUNTER_KIT,
  cinderweaver: CINDERWEAVER_KIT,
};

export const CLASS_KIT_LIST: readonly ClassKit[] = CLASS_IDS.map((id) => CLASS_KITS[id]);

export function isClassId(value: unknown): value is ClassId {
  return typeof value === 'string' && (CLASS_IDS as readonly string[]).includes(value);
}

/** Look up a kit by id; unknown ids fall back to the Ironbound (the v2 save default). */
export function classKit(id: string | null | undefined): ClassKit {
  return isClassId(id) ? CLASS_KITS[id] : CLASS_KITS.ironbound;
}

export function skillDefOf(kit: ClassKit, skillId: string): SkillDefBase | undefined {
  return Object.prototype.hasOwnProperty.call(kit.skills, skillId) ? kit.skills[skillId] : undefined;
}

export function isKnownSkill(kit: ClassKit, skillId: string): boolean {
  return (kit.skillIds as readonly string[]).includes(skillId);
}

export function variantsForSkill(kit: ClassKit, skillId: string, tier: VariantTier): VariantDef[] {
  return kit.variants.filter((v) => v.skillId === skillId && v.tier === tier);
}

export function findVariantInKit(kit: ClassKit, skillId: string, tier: VariantTier, id: string | undefined): VariantDef | undefined {
  if (!id) return undefined;
  return kit.variants.find((v) => v.skillId === skillId && v.tier === tier && v.id === id);
}

export function talentByIdInKit(kit: ClassKit, id: string): TalentNodeDef | undefined {
  return kit.talents.find((n) => n.id === id);
}

export function talentsByBranchInKit(kit: ClassKit, branch: string): TalentNodeDef[] {
  return kit.talents.filter((n) => n.branch === branch);
}

/** Keep a loadout valid for the given kit: unique, known skills, filling gaps from unbound skills. */
export function sanitizeLoadoutFor(kit: ClassKit, loadout: Partial<Loadout> | undefined | null): Loadout {
  const seen = new Set<string>();
  const out: Loadout = { ...kit.defaultLoadout };
  const picked: Partial<Loadout> = {};
  for (const slot of LOADOUT_SLOTS) {
    const id = loadout?.[slot];
    if (typeof id === 'string' && isKnownSkill(kit, id) && !seen.has(id)) {
      picked[slot] = id;
      seen.add(id);
    }
  }
  for (const slot of LOADOUT_SLOTS) {
    if (picked[slot]) out[slot] = picked[slot] as string;
  }
  // Fill duplicate/missing slots with unbound skills, falling back to kit defaults.
  for (const slot of LOADOUT_SLOTS) {
    if (seen.has(out[slot])) continue;
    const free = kit.skillIds.find((id) => !seen.has(id));
    if (free) {
      out[slot] = free;
      seen.add(free);
    } else {
      // Fewer than four skills (should not happen for shipped kits): allow a duplicate default.
      out[slot] = kit.defaultLoadout[slot];
      seen.add(out[slot]);
    }
  }
  return out;
}
