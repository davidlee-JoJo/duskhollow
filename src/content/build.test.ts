import { describe, expect, it } from 'vitest';
import {
  EMPTY_GEAR_STATS,
  PROTOTYPE_BUDGET,
  armorDamageMult,
  chooseVariant,
  computeBuildMods,
  createDefaultBuild,
  isVariantUnlocked,
  learnTalent,
  normalizeBuild,
  respecBuild,
  resolveVariantFx,
  setLoadoutSlot,
  skillLevel,
  spentInBranch,
  spentSkillPoints,
  spentTalentPoints,
  summarizeBuild,
  talentAvailability,
  upgradeSkill,
} from './build';
import { DEFAULT_LOADOUT, LOADOUT_SLOTS, SKILL_IDS, VARIANTS, variantsFor, type Loadout } from './skills';
import { TALENTS, TALENT_BRANCHES, talentsByBranch } from './talents';

describe('content — skills, variants, talents', () => {
  it('defines six Ironbound skills, 24 oath variants and 20 talent nodes across two branches', () => {
    expect(SKILL_IDS).toHaveLength(6);
    expect(VARIANTS).toHaveLength(24);
    for (const id of SKILL_IDS) {
      expect(variantsFor(id, 3)).toHaveLength(2);
      expect(variantsFor(id, 5)).toHaveLength(2);
    }
    expect(TALENTS).toHaveLength(20);
    expect(TALENT_BRANCHES).toHaveLength(2);
    for (const branch of TALENT_BRANCHES) {
      const nodes = talentsByBranch(branch);
      expect(nodes).toHaveLength(10);
      // Each branch has exactly one capstone at tier 5.
      expect(nodes.filter((n) => n.tier === 5)).toHaveLength(1);
    }
    // Variant ids are unique per (skill, tier).
    const keys = VARIANTS.map((v) => `${v.skillId}:${v.tier}:${v.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('default loadout fills all four slots with unique skills', () => {
    const uniq = new Set(LOADOUT_SLOTS.map((s) => DEFAULT_LOADOUT[s]));
    expect(uniq.size).toBe(4);
    for (const id of LOADOUT_SLOTS.map((s) => DEFAULT_LOADOUT[s])) {
      expect(SKILL_IDS).toContain(id);
    }
  });
});

describe('build state helpers', () => {
  it('normalizeBuild falls back to defaults on garbage and repairs soft issues', () => {
    expect(normalizeBuild(null)).toEqual(createDefaultBuild());
    expect(normalizeBuild({ classId: 'ironbound', skillPoints: 'oops' })).toEqual(createDefaultBuild());

    const repaired = normalizeBuild({
      ...createDefaultBuild(),
      talents: { 'iw.steadfast': 99, 'bogus.node': 3 },
      variants: { rivingArc: { 3: 'not-real', 5: 'emberSurge' }, bogus: {} },
      loadout: { RMB: 'rivingArc', Q: 'rivingArc', E: 'gravebreaker', R: 'gravebreaker' },
    });
    expect(repaired.talents['iw.steadfast']).toBe(3);
    expect(repaired.talents['bogus.node']).toBeUndefined();
    expect(repaired.variants.rivingArc[3]).toBeUndefined();
    expect(repaired.variants.rivingArc[5]).toBe('emberSurge');
    expect(new Set(LOADOUT_SLOTS.map((s) => repaired.loadout[s])).size).toBe(4);
  });

  it('upgrading a skill spends a point and caps at rank 5; choosing a variant needs the unlock rank', () => {
    let build = createDefaultBuild();
    expect(build.skillPoints).toBe(PROTOTYPE_BUDGET.skillPoints);
    expect(chooseVariant(build, 'rivingArc', 3, 'scorchedEarth')).toBe(build); // rank 1 → locked

    build = upgradeSkill(build, 'rivingArc');
    build = upgradeSkill(build, 'rivingArc');
    expect(skillLevel(build, 'rivingArc')).toBe(3);
    expect(build.skillPoints).toBe(PROTOTYPE_BUDGET.skillPoints - 2);
    expect(isVariantUnlocked(build, 'rivingArc', 3)).toBe(true);
    expect(isVariantUnlocked(build, 'rivingArc', 5)).toBe(false);

    build = chooseVariant(build, 'rivingArc', 3, 'scorchedEarth');
    expect(build.variants.rivingArc[3]).toBe('scorchedEarth');
    build = chooseVariant(build, 'rivingArc', 3, 'wideArc');
    expect(build.variants.rivingArc[3]).toBe('wideArc');
    build = chooseVariant(build, 'rivingArc', 3, null);
    expect(build.variants.rivingArc[3]).toBeUndefined();

    build = upgradeSkill(build, 'rivingArc');
    build = upgradeSkill(build, 'rivingArc');
    expect(skillLevel(build, 'rivingArc')).toBe(5);
    expect(upgradeSkill(build, 'rivingArc')).toBe(build);
    expect(spentSkillPoints(build)).toBe(4);
  });

  it('setLoadoutSlot swaps when a skill is already slotted elsewhere', () => {
    let build = createDefaultBuild();
    build = setLoadoutSlot(build, 'R', 'bulwarkAdvance'); // Q currently holds bulwarkAdvance
    expect(build.loadout.R).toBe('bulwarkAdvance');
    expect(build.loadout.Q).toBe(DEFAULT_LOADOUT.R);
    expect(new Set(LOADOUT_SLOTS.map((s) => build.loadout[s])).size).toBe(4);

    build = setLoadoutSlot(build, 'RMB', 'cinderSweep');
    expect(build.loadout.RMB).toBe('cinderSweep');
    // Riving Arc was pushed out; every slot still holds a unique skill.
    expect(build.loadout.Q).toBe('oathfireBrand');
    expect(build.loadout.E).toBe('gravebreaker');
  });

  it('talents respect branch tier gates, max ranks and point costs', () => {
    let build = createDefaultBuild();
    expect(talentAvailability(build, 'iw.thorns')).toBe('tier-locked');
    expect(learnTalent(build, 'iw.thorns')).toBe(build);

    build = learnTalent(build, 'iw.steadfast');
    build = learnTalent(build, 'iw.steadfast');
    expect(spentInBranch(build, 'ironWall')).toBe(2);
    expect(talentAvailability(build, 'iw.thorns')).toBe('available'); // tier 1 needs 2
    expect(talentAvailability(build, 'iw.ironSkin')).toBe('tier-locked'); // tier 2 needs 4
    build = learnTalent(build, 'iw.thorns'); // 3 points in branch → tier 2 still locked
    expect(talentAvailability(build, 'iw.ironSkin')).toBe('tier-locked');
    build = learnTalent(build, 'iw.oathflow'); // 4 points → tier 2 unlocks
    expect(spentInBranch(build, 'ironWall')).toBe(4);
    expect(talentAvailability(build, 'iw.ironSkin')).toBe('available');

    // Max rank is enforced (3/3 on Steadfast).
    build = learnTalent(build, 'iw.steadfast');
    expect(talentAvailability(build, 'iw.steadfast')).toBe('maxed');
    expect(learnTalent(build, 'iw.steadfast')).toBe(build);
    expect(build.talentPoints).toBe(PROTOTYPE_BUDGET.talentPoints - 5);
    expect(spentTalentPoints(build)).toBe(5);
  });

  it('respec refunds every point but keeps the loadout', () => {
    let build = createDefaultBuild();
    const customLoadout: Loadout = { RMB: 'cinderSweep', Q: 'unbroken', E: 'oathfireBrand', R: 'gravebreaker' };
    build = { ...build, loadout: customLoadout };
    build = upgradeSkill(build, 'unbroken');
    build = learnTalent(build, 'cv.edge');
    const fresh = respecBuild(build);
    expect(fresh.skillPoints).toBe(PROTOTYPE_BUDGET.skillPoints);
    expect(fresh.talentPoints).toBe(PROTOTYPE_BUDGET.talentPoints);
    expect(spentSkillPoints(fresh)).toBe(0);
    expect(spentTalentPoints(fresh)).toBe(0);
    expect(fresh.loadout).toEqual(customLoadout);
  });
});

describe('computeBuildMods', () => {
  it('turns talents into real modifiers', () => {
    let build = createDefaultBuild();
    build = { ...build, talents: { 'iw.steadfast': 3, 'iw.ironSkin': 2, 'cv.edge': 2, 'cv.crit': 3, 'cv.swift': 2, 'cv.oathVigor': 2 } };
    const mods = computeBuildMods(build, EMPTY_GEAR_STATS);
    expect(mods.maxHpMult).toBeCloseTo(1.18, 5);
    expect(mods.damageMult).toBeCloseTo(1.1, 5);
    expect(mods.critChance).toBeCloseTo(0.18, 5);
    expect(mods.cooldownRate).toBeCloseTo(1.2, 5);
    expect(mods.maxResourceBonus).toBe(30);
    expect(mods.damageReduction).toBeCloseTo(0.08, 5);
    expect(mods.armorMult).toBe(1);
    const summary = summarizeBuild(build);
    expect(summary.maxHp).toBe(Math.round(140 * 1.18));
    expect(summary.maxResource).toBe(130);
  });

  it('merges only unlocked oath variants into resolved fx', () => {
    let build = createDefaultBuild();
    build = { ...build, variants: { ...build.variants, rivingArc: { 3: 'scorchedEarth', 5: 'searingTrail' } } };
    // Level 1: nothing is unlocked yet.
    expect(resolveVariantFx(build).burnDurationBonus).toBe(0);

    build = { ...build, skillLevels: { ...build.skillLevels, rivingArc: 3 } };
    let fx = resolveVariantFx(build);
    expect(fx.burnDurationBonus).toBe(1.4);
    expect(fx.burnRadiusBonus).toBeCloseTo(0.4, 5);
    expect(fx.burnDamageBonus).toBe(2);
    expect(fx.burnSlowMult).toBe(0);

    build = { ...build, skillLevels: { ...build.skillLevels, rivingArc: 5 } };
    fx = resolveVariantFx(build);
    expect(fx.burnSlowMult).toBeCloseTo(0.65, 5);
    expect(fx.burnRadiusBonus).toBeCloseTo(0.6, 5);
  });

  it('armor follows a diminishing formula capped at 60%', () => {
    expect(armorDamageMult(0)).toBe(1);
    expect(armorDamageMult(80)).toBeCloseTo(0.5, 5);
    expect(armorDamageMult(100000)).toBeCloseTo(0.4, 5);
  });
});
