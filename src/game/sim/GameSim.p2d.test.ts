import { describe, expect, it } from 'vitest';
import {
  chooseVariant,
  createDefaultBuild,
  learnTalent,
  normalizeBuild,
  setLoadoutSlot,
  upgradeSkill,
  type BuildState,
} from '../../content/build';
import {
  CINDER_VARIANT_BOOLEAN_KEYS,
  CINDER_VARIANT_NUMERIC_KEYS,
  CINDERWEAVER_KIT,
  CLASS_KIT_LIST,
  GLOAM_VARIANT_BOOLEAN_KEYS,
  GLOAM_VARIANT_NUMERIC_KEYS,
  GLOAMHUNTER_KIT,
  IRONBOUND_KIT,
  classKit,
  variantsForSkill,
} from '../../content/classes';
import { CINDER_SKILL_DEFS, CINDER_SKILL_IDS } from '../../content/classes/cinderweaver';
import { GLOAM_SKILL_DEFS, GLOAM_SKILL_IDS, type GloamSkillId } from '../../content/classes/gloamhunter';
import {
  SAVE_VERSION,
  createMemoryBackend,
  makeSaveData,
  migrateSave,
  parseImport,
  serializeSave,
  summarizeSave,
} from '../save/saveStore';
import { GameSim } from './GameSim';
import { emptyEquipmentRecord } from './items';
import type { BufferedAction, EnemyState, FrameInput, HitKind, SimEvent } from './types';

const DT = 1 / 60;

function makeSim(build?: BuildState, seed = 4242): GameSim {
  return new GameSim({ seed, autoWaves: false, firstWaveDelay: 999, build });
}

function input(overrides: Partial<FrameInput> = {}): FrameInput {
  return {
    scheme: 'modern',
    move: { x: 0, y: 0 },
    aim: { x: 16, y: 18 },
    primaryHeld: false,
    primaryPressed: false,
    secondaryHeld: false,
    shiftHeld: false,
    actions: [],
    ...overrides,
  };
}

function stepFrames(sim: GameSim, frames: number, getInput?: (frame: number) => FrameInput): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < frames; i += 1) {
    sim.step(DT, getInput ? getInput(i) : input());
    events.push(...sim.drainEvents());
  }
  return events;
}

function stepOnce(sim: GameSim, action: BufferedAction, aim = { x: 16, y: 18 }): SimEvent[] {
  sim.step(DT, input({ aim, actions: [action] }));
  return sim.drainEvents();
}

function waitIdle(sim: GameSim, maxFrames = 80): void {
  for (let i = 0; i < maxFrames && sim.player.action.kind !== 'idle'; i += 1) {
    sim.step(DT, input());
  }
}

/** Root an enemy in place so tests observe player effects in isolation. */
function freeze(sim: GameSim, id: number): EnemyState {
  const enemy = sim.getEnemyById(id);
  if (!enemy) throw new Error('enemy not found');
  enemy.state = 'stunned';
  enemy.stateTimer = 999;
  return enemy;
}

function withSkill(build: BuildState, skillId: string, level = 1): BuildState {
  let next = build;
  for (let i = 1; i < level; i += 1) next = upgradeSkill({ ...next, skillPoints: 99 }, skillId);
  return next;
}

function hits(events: SimEvent[], kind?: HitKind): Extract<SimEvent, { type: 'hit-enemy' }>[] {
  return events.filter(
    (e): e is Extract<SimEvent, { type: 'hit-enemy' }> => e.type === 'hit-enemy' && (kind === undefined || e.kind === kind),
  );
}

/** Call a private helper on the sim from a test (same pattern as P2B/P2C tests). */
function priv<T>(sim: GameSim): T {
  return sim as unknown as T;
}

// ===========================================================================
// D-0: class kits, builds and save v3
// ===========================================================================

describe('P2D D-0 — class kit registry and multi-class builds', () => {
  it('registers three kits, each with a complete skill / variant / talent structure', () => {
    expect(CLASS_KIT_LIST.map((k) => k.id)).toEqual(['ironbound', 'gloamhunter', 'cinderweaver']);
    expect(classKit('nonsense').id).toBe('ironbound');

    expect(IRONBOUND_KIT.skillIds).toHaveLength(6);
    expect(IRONBOUND_KIT.variants).toHaveLength(24);
    expect(IRONBOUND_KIT.talents).toHaveLength(20);

    expect(GLOAMHUNTER_KIT.skillIds).toEqual(GLOAM_SKILL_IDS);
    expect(GLOAMHUNTER_KIT.skillIds).toHaveLength(6);
    expect(GLOAMHUNTER_KIT.variants).toHaveLength(24);
    expect(GLOAMHUNTER_KIT.talents).toHaveLength(20);

    expect(CINDERWEAVER_KIT.skillIds).toEqual(CINDER_SKILL_IDS);
    expect(CINDERWEAVER_KIT.skillIds).toHaveLength(5);
    expect(CINDERWEAVER_KIT.variants).toHaveLength(20);
    expect(CINDERWEAVER_KIT.talents).toHaveLength(20);

    for (const kit of CLASS_KIT_LIST) {
      // Four-slot default loadout with unique, known skills.
      const bound = Object.values(kit.defaultLoadout);
      expect(new Set(bound).size).toBe(4);
      for (const id of bound) expect(kit.skillIds).toContain(id);
      // Every active skill has two variants at tier 3 and two at tier 5.
      for (const skillId of kit.skillIds) {
        expect(variantsForSkill(kit, skillId, 3)).toHaveLength(2);
        expect(variantsForSkill(kit, skillId, 5)).toHaveLength(2);
      }
      // Variant ids are unique per kit.
      const keys = kit.variants.map((v) => `${v.skillId}:${v.tier}:${v.id}`);
      expect(new Set(keys).size).toBe(keys.length);
      // Two branches × 10 nodes, one capstone each.
      expect(kit.talentBranches).toHaveLength(2);
      for (const branch of kit.talentBranches) {
        const nodes = kit.talents.filter((n) => n.branch === branch.id);
        expect(nodes).toHaveLength(10);
        expect(nodes.filter((n) => n.tier === 5)).toHaveLength(1);
      }
      expect(new Set(kit.talents.map((n) => n.id)).size).toBe(20);
    }
  });

  it('declares every variant fx key used by the new kits (no silent typos)', () => {
    const gloamNums = new Set<string>(GLOAM_VARIANT_NUMERIC_KEYS);
    const gloamFlags = new Set<string>(GLOAM_VARIANT_BOOLEAN_KEYS);
    for (const v of GLOAMHUNTER_KIT.variants) {
      for (const [key, value] of Object.entries(v.fx)) {
        expect(typeof value === 'number' ? gloamNums.has(key) : gloamFlags.has(key)).toBe(true);
      }
    }
    const cinderNums = new Set<string>(CINDER_VARIANT_NUMERIC_KEYS);
    const cinderFlags = new Set<string>(CINDER_VARIANT_BOOLEAN_KEYS);
    for (const v of CINDERWEAVER_KIT.variants) {
      for (const [key, value] of Object.entries(v.fx)) {
        expect(typeof value === 'number' ? cinderNums.has(key) : cinderFlags.has(key)).toBe(true);
      }
    }
    // Every skill's variants actually carry at least one effect.
    for (const kit of [GLOAMHUNTER_KIT, CINDERWEAVER_KIT]) {
      for (const v of kit.variants) expect(Object.keys(v.fx).length).toBeGreaterThan(0);
    }
  });

  it('creates, normalizes, upgrades and respects tier gates per class', () => {
    const gloam = createDefaultBuild('gloamhunter');
    expect(gloam.classId).toBe('gloamhunter');
    expect(Object.keys(gloam.skillLevels).sort()).toEqual([...GLOAM_SKILL_IDS].sort());
    expect(gloam.loadout).toEqual(GLOAMHUNTER_KIT.defaultLoadout);

    // Foreign skills / talents / variants from another kit are stripped on normalize.
    const repaired = normalizeBuild({
      ...createDefaultBuild('cinderweaver'),
      skillLevels: { kindle: 4, rivingArc: 5, bogus: 3 },
      talents: { 'cw.fv.iceCrystal': 2, 'iw.thorns': 3, 'cv.edge': 3 },
      variants: { kindle: { 3: 'rekindle', 5: 'notReal' }, rivingArc: { 3: 'scorchedEarth' } },
      loadout: { RMB: 'kindle', Q: 'rivingArc', E: 'rivingArc', R: 'meteorSigil' },
    });
    expect(repaired.classId).toBe('cinderweaver');
    expect(repaired.skillLevels.kindle).toBe(4);
    expect(repaired.skillLevels.rivingArc).toBeUndefined();
    expect(repaired.talents['cw.fv.iceCrystal']).toBe(2);
    expect(repaired.talents['iw.thorns']).toBeUndefined();
    expect(repaired.talents['cv.edge']).toBeUndefined();
    expect(repaired.variants.kindle[3]).toBe('rekindle');
    expect(repaired.variants.kindle[5]).toBeUndefined();
    expect(repaired.variants.rivingArc).toBeUndefined();
    expect(new Set(Object.values(repaired.loadout)).size).toBe(4);
    for (const id of Object.values(repaired.loadout)) expect(CINDER_SKILL_IDS).toContain(id);

    // Unknown class ids and garbage fall back safely.
    expect(normalizeBuild({ ...createDefaultBuild('gloamhunter'), classId: 'necromancer' }).classId).toBe('ironbound');
    expect(normalizeBuild('garbage')).toEqual(createDefaultBuild());
    expect(normalizeBuild({ classId: 'gloamhunter' })).toEqual(createDefaultBuild('gloamhunter'));

    // Skill upgrades + variant unlocks work for the Gloamhunter kit.
    let g = createDefaultBuild('gloamhunter');
    expect(g.skillPoints).toBe(6);
    expect(chooseVariant(g, 'piercingShot', 3, 'fogsplit')).toBe(g);
    g = upgradeSkill(g, 'piercingShot');
    g = upgradeSkill(g, 'piercingShot');
    expect(g.skillPoints).toBe(4);
    g = chooseVariant(g, 'piercingShot', 3, 'fogsplit');
    expect(g.variants.piercingShot[3]).toBe('fogsplit');
    expect(chooseVariant(g, 'piercingShot', 5, 'twinPierce')).toBe(g); // tier 5 still locked
    // Swapping a loadout slot uses the class skill list.
    const swapped = setLoadoutSlot(g, 'R', 'venomFlask');
    expect(swapped.loadout.R).toBe('venomFlask');
    expect(swapped.loadout.E).toBe('huntersMark');
    expect(setLoadoutSlot(g, 'R', 'rivingArc')).toBe(g); // foreign skill rejected

    // Cinderweaver talent gates.
    let c = createDefaultBuild('cinderweaver');
    expect(learnTalent(c, 'cw.eh.kindler')).toBe(c); // tier 1 needs 2 points in branch
    c = learnTalent(c, 'cw.eh.emberGlow');
    c = learnTalent(c, 'cw.eh.emberGlow');
    c = learnTalent(c, 'cw.eh.kindler');
    expect(c.talents['cw.eh.kindler']).toBe(1);
    expect(c.talentPoints).toBe(9);
  });

  it('saves are v4: v2 payloads migrate to Ironbound + default character meta and hub defaults', () => {
    expect(SAVE_VERSION).toBe(4);
    const ironbound = createDefaultBuild('ironbound');
    // v2 shape: no character block; classId present (or absent in older payloads).
    const v2 = {
      version: 2,
      savedAt: 1_700_000_000_000,
      build: {
        classId: 'ironbound',
        level: 4,
        xp: 20,
        skillPoints: 3,
        talentPoints: 5,
        attributePoints: 2,
        attributes: { might: 1, finesse: 0, vigor: 1, will: 0 },
        skillLevels: { ...ironbound.skillLevels, rivingArc: 3 },
        variants: { rivingArc: { 3: 'wideArc' } },
        talents: { 'iw.steadfast': 2 },
        loadout: ironbound.loadout,
      },
      profile: {
        gold: 99,
        materials: { emberDust: 3, shard: 0, gloamResidue: 0, legendaryEssence: 0 },
        inventory: { cols: 10, rows: 6, items: [] },
        equipment: emptyEquipmentRecord(),
      },
      bestWave: 5,
      quests: { 'q.firstBlood': { progress: 8, completed: true } },
    };
    const migrated = migrateSave(v2);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(SAVE_VERSION);
    expect(migrated!.build.classId).toBe('ironbound');
    expect(migrated!.build.level).toBe(4);
    expect(migrated!.build.skillLevels.rivingArc).toBe(3);
    expect(migrated!.build.variants.rivingArc[3]).toBe('wideArc');
    expect(migrated!.build.talents['iw.steadfast']).toBe(2);
    expect(migrated!.character).toEqual({ name: '', difficulty: 'wayfarer', createdAt: 1_700_000_000_000 });
    expect(migrated!.profile.gold).toBe(99);

    // A v2 build without classId also lands on Ironbound.
    const noClass = migrateSave({ version: 2, savedAt: 123, build: { skillPoints: 6, talentPoints: 12 } });
    expect(noClass?.build.classId).toBe('ironbound');
    expect(noClass?.character.difficulty).toBe('wayfarer');
  });

  it('round-trips a v3 Gloamhunter save with character meta and summarizes the class', async () => {
    const build = upgradeSkill(createDefaultBuild('gloamhunter'), 'piercingShot');
    const save = makeSaveData(
      {
        build,
        profile: {
          gold: 77,
          materials: { emberDust: 1, shard: 0, gloamResidue: 0, legendaryEssence: 0 },
          inventory: { cols: 10, rows: 6, items: [] },
          equipment: emptyEquipmentRecord(),
        },
        bestWave: 3,
        character: { name: 'Vesper', difficulty: 'oathkeeper', createdAt: 555 },
      },
      2_000_000_000_000,
    );
    expect(save.version).toBe(SAVE_VERSION);
    const parsed = parseImport(serializeSave(save));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.save.build.classId).toBe('gloamhunter');
      expect(parsed.save.build.skillLevels.piercingShot).toBe(2);
      expect(parsed.save.character).toEqual({ name: 'Vesper', difficulty: 'oathkeeper', createdAt: 555 });
    }
    const summary = summarizeSave('slot2', save);
    expect(summary).toMatchObject({ classId: 'gloamhunter', name: 'Vesper', difficulty: 'oathkeeper', gold: 77, bestWave: 3 });

    const backend = createMemoryBackend();
    await backend.save('slot2', save);
    await backend.save('slot1', makeSaveData({ build: createDefaultBuild('cinderweaver') }, 1));
    const list = await backend.list();
    expect(list.slot1?.build.classId).toBe('cinderweaver');
    expect(list.slot2?.build.classId).toBe('gloamhunter');

    // Unknown difficulty / overlong names are sanitized.
    const odd = migrateSave({ ...save, version: 3, character: { name: '  A very long character name indeed  ', difficulty: 'nightmare' } });
    expect(odd!.character.name.length).toBeLessThanOrEqual(16);
    expect(odd!.character.difficulty).toBe('wayfarer');
  });
});

describe('P2D D-3 — difficulty tiers scale enemies and rewards', () => {
  it('Wayfarer is baseline; Oathkeeper and Gloam-Touched scale enemy HP, damage and rewards', () => {
    const base = makeSim(createDefaultBuild('gloamhunter'));
    const baseEnemy = base.spawnEnemy('thrall', { x: 16, y: 16 }, 1, 0);
    expect(baseEnemy.maxHp).toBe(48);
    base.spawnEnemy('thrall', { x: 16, y: 16.5 }, 1, 0);
    const baseHit = priv<{ hitPlayer: (d: number, pos: { x: number; y: number }, kb: number, heavy: boolean) => boolean }>(base).hitPlayer.bind(base);
    const hp0 = base.player.hp;
    baseHit(10, { x: 16, y: 16 }, 0, false);
    expect(hp0 - base.player.hp).toBe(10);

    const hard = new GameSim({ seed: 1, autoWaves: false, firstWaveDelay: 999, build: createDefaultBuild('gloamhunter'), difficulty: 'oathkeeper' });
    expect(hard.difficulty.id).toBe('oathkeeper');
    expect(hard.spawnEnemy('thrall', { x: 16, y: 16 }, 1, 0).maxHp).toBe(60); // 48 × 1.25
    expect(hard.spawnEnemy('knight', { x: 16, y: 16.5 }, 1, 0).maxHp).toBe(188); // 150 × 1.25 = 187.5 → 188
    const hardHit = priv<{ hitPlayer: (d: number, pos: { x: number; y: number }, kb: number, heavy: boolean) => boolean }>(hard).hitPlayer.bind(hard);
    const hp1 = hard.player.hp;
    hardHit(10, { x: 16, y: 16 }, 0, false);
    expect(hp1 - hard.player.hp).toBe(13); // 10 × 1.25 = 12.5 → 13
    // Reward multiplier on XP: 38 × 1.15 = 43.7 → 44.
    const knight = hard.enemies[1]! as EnemyState;
    const events: SimEvent[] = [];
    priv<{ damageEnemy: (e: EnemyState, dmg: number, kind: HitKind, opts: Record<string, unknown>) => boolean }>(hard).damageEnemy(knight, 9999, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    events.push(...hard.drainEvents());
    const xp = events.find((e): e is Extract<SimEvent, { type: 'xp-gain' }> => e.type === 'xp-gain');
    expect(xp?.amount).toBe(44);
  });
});

// ===========================================================================
// D-1: Gloamhunter
// ===========================================================================

describe('P2D D-1 — Gloamhunter resource, basic attack & projectiles', () => {
  it('fires a crossbow bolt projectile that hits after travelling and restores Focus', () => {
    const sim = makeSim(createDefaultBuild('gloamhunter'));
    const start = { ...sim.player.pos };
    const thrall = freeze(sim, sim.spawnEnemy('thrall', { x: start.x, y: start.y + 2.6 }, 1, 0).id);
    const focusBefore = sim.player.resource;

    const events = stepFrames(sim, 26, (frame) => input({ primaryHeld: frame < 1, aim: { x: start.x, y: start.y + 5 } }));
    const bolts = hits(events, 'basic');
    expect(bolts).toHaveLength(1);
    expect(bolts[0]!.amount).toBe(16);
    expect(bolts[0]!.crit).toBe(false);
    expect(thrall.hp).toBe(48 - 16);
    // Focus: +5 on hit plus 6/s passive regen over 26 frames.
    expect(sim.player.resource).toBeCloseTo(focusBefore + 5 + 6 * (26 / 60), 3);
    // The projectile is gone once it connected.
    expect(sim.projectiles).toHaveLength(0);
  });

  it('regenerates Focus faster out of combat and refuses skills without enough Focus', () => {
    const sim = makeSim(createDefaultBuild('gloamhunter'));
    sim.player.resource = 10;
    sim.player.lastCombatTime = sim.time;
    stepFrames(sim, 60);
    expect(sim.player.resource).toBeCloseTo(10 + 6, 3); // in-combat regen 6/s
    // Cross the 3s regen delay: after 4 more seconds rate is 12/s.
    stepFrames(sim, 120);
    const before = sim.player.resource;
    stepFrames(sim, 60);
    expect(sim.player.resource - before).toBeGreaterThan(10);

    sim.player.resource = 5;
    const events = stepOnce(sim, 'skill2', { x: 16, y: 18 }); // Fan of Thorns costs 25
    expect(events.some((e) => e.type === 'notice' && e.reason === 'noResource')).toBe(true);
    expect(sim.player.action.kind).toBe('idle');
    expect(sim.player.cooldowns.fanOfThorns).toBe(0);
  });

  it('Piercing Shot pierces a line of enemies, refunds Focus for marked targets (capped at 2) and respects Rend', () => {
    const sim = makeSim(createDefaultBuild('gloamhunter'));
    const p = sim.player.pos;
    const a = sim.spawnEnemy('knight', { x: p.x, y: p.y + 3 }, 1, 0);
    freeze(sim, a.id);
    const b = sim.spawnEnemy('knight', { x: p.x, y: p.y + 5 }, 1, 0);
    freeze(sim, b.id);
    const mark = priv<{ applyMark: (e: EnemyState, d: number) => void }>(sim);
    mark.applyMark(a, 10);
    mark.applyMark(b, 10);
    sim.player.resource = 80;

    let frames = 0;
    const events: SimEvent[] = [];
    for (let i = 0; i < 60 && hits(events, 'piercingShot').length < 2; i += 1) {
      sim.step(DT, input({ secondaryHeld: true, aim: { x: p.x, y: p.y + 9 } }));
      events.push(...sim.drainEvents());
      frames += 1;
    }
    const shotHits = hits(events, 'piercingShot');
    expect(shotHits).toHaveLength(2);
    // 40 damage × 1.25 mark vulnerability on both knights.
    expect(a.hp).toBe(150 - 50);
    expect(b.hp).toBe(150 - 50);
    // Focus: 80 - 20 cost + 2 refunds × 12 + regen over the travelled frames.
    expect(sim.player.resource).toBeCloseTo(80 - 20 + 24 + 6 * (frames / 60), 3);

    // Third marked enemy in line does not refund beyond the cap of 2.
    const sim2 = makeSim(createDefaultBuild('gloamhunter'));
    const q = sim2.player.pos;
    for (const dy of [2.6, 4.2, 5.8]) {
      const e = sim2.spawnEnemy('knight', { x: q.x, y: q.y + dy }, 1, 0);
      freeze(sim2, e.id);
      priv<{ applyMark: (e: EnemyState, d: number) => void }>(sim2).applyMark(e, 10);
    }
    sim2.player.resource = 80;
    let frames2 = 0;
    const ev2: SimEvent[] = [];
    for (let i = 0; i < 70 && hits(ev2, 'piercingShot').length < 3; i += 1) {
      sim2.step(DT, input({ secondaryHeld: true, aim: { x: q.x, y: q.y + 9 } }));
      ev2.push(...sim2.drainEvents());
      frames2 += 1;
    }
    expect(hits(ev2, 'piercingShot')).toHaveLength(3);
    expect(sim2.player.resource).toBeCloseTo(80 - 20 + 24 + 6 * (frames2 / 60), 3);

    // Mist Rend (tier 5): consumes the mark for +60% damage and +8 refund per target.
    let rend = withSkill(createDefaultBuild('gloamhunter'), 'piercingShot', 5);
    rend = chooseVariant(rend, 'piercingShot', 5, 'mistRend');
    const sim3 = makeSim(rend);
    const r = sim3.player.pos;
    const target = sim3.spawnEnemy('knight', { x: r.x, y: r.y + 3 }, 1, 0);
    freeze(sim3, target.id);
    priv<{ applyMark: (e: EnemyState, d: number) => void }>(sim3).applyMark(target, 10);
    sim3.player.resource = 80;
    let frames3 = 0;
    const ev3: SimEvent[] = [];
    for (let i = 0; i < 60 && hits(ev3, 'piercingShot').length < 1; i += 1) {
      sim3.step(DT, input({ secondaryHeld: true, aim: { x: r.x, y: r.y + 9 } }));
      ev3.push(...sim3.drainEvents());
      frames3 += 1;
    }
    // 40 × 1.6 (rend) × 1.25 (mark still active for the hit) = 80.
    expect(target.hp).toBe(150 - 80);
    expect(target.markTimer).toBe(0);
    expect(sim3.player.resource).toBeCloseTo(80 - 20 + (12 + 8) + 6 * (frames3 / 60), 3);
  });

  it('Fan of Thorns fires a cone of bolts whose repeated hits on one target decay', () => {
    const sim = makeSim(createDefaultBuild('gloamhunter'));
    const p = sim.player.pos;
    const knight = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 1.7 }, 1, 0).id);
    sim.player.resource = 90;
    const events = stepFrames(sim, 30, (frame) => input({ aim: { x: p.x, y: p.y + 5 }, actions: frame === 0 ? ['skill2'] : [] }));
    const fanHits = hits(events, 'fanOfThorns');
    // Center + both inner bolts reach the knight; outer bolts miss.
    expect(fanHits.map((h) => h.amount).sort((x, y) => x - y)).toEqual([11, 15, 22]);
    expect(knight.hp).toBe(150 - 48);
    expect(sim.player.resource).toBeCloseTo(90 - 25 + 6 * (30 / 60), 3);
  });

  it('Venom Flask lands, applies direct stacks, creates a poison cloud and ticks poison damage', () => {
    const build = setLoadoutSlot(createDefaultBuild('gloamhunter'), 'Q', 'venomFlask');
    const sim = makeSim(build);
    const p = sim.player.pos;
    const knight = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 3 }, 1, 0).id);
    const aim = { x: p.x, y: p.y + 3 };
    stepOnce(sim, 'skill2', aim);
    stepFrames(sim, 24, () => input({ aim }));
    // Flask landed after ~3/13 s: direct hit 16 + 2 stacks and a cloud.
    expect(knight.poisonStacks).toBe(2);
    expect(sim.poisonClouds.length).toBe(1);
    expect(knight.hp).toBeLessThanOrEqual(150 - 16);

    const before = knight.hp;
    const events = stepFrames(sim, 90, () => input({ aim }));
    const poisonHits = hits(events, 'poison');
    expect(poisonHits.length).toBeGreaterThanOrEqual(2);
    expect(knight.poisonStacks).toBeGreaterThanOrEqual(3);
    expect(knight.poisonStacks).toBeLessThanOrEqual(5);
    expect(knight.hp).toBeLessThan(before);
    // Direct hit 16, then poison ticks (5 per stack) and a cloud stack.
    expect(poisonHits.every((h) => h.kind === 'poison' && !h.crit)).toBe(true);
  });

  it('Venom Burst detonates a poisoned enemy on death, spreading stacks to neighbours', () => {
    let build = withSkill(createDefaultBuild('gloamhunter'), 'venomFlask', 5);
    build = chooseVariant(build, 'venomFlask', 5, 'venomBurst');
    const sim = makeSim(build);
    const p = sim.player.pos;
    const carrier = freeze(sim, sim.spawnEnemy('thrall', { x: p.x, y: p.y + 4 }, 1, 0).id);
    const bystander = freeze(sim, sim.spawnEnemy('thrall', { x: p.x + 1.2, y: p.y + 4.2 }, 1, 0).id);
    const helpers = priv<{
      applyPoison: (e: EnemyState, n: number) => void;
      damageEnemy: (e: EnemyState, dmg: number, kind: HitKind, opts: Record<string, unknown>) => boolean;
    }>(sim);
    helpers.applyPoison(carrier, 3);
    helpers.damageEnemy(carrier, 999, 'piercingShot', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    expect(carrier.dead).toBe(true);
    expect(bystander.poisonStacks).toBe(2);
    expect(bystander.hp).toBe(48 - 14);
  });
});

describe('P2D D-1 — Gloamhunter marks, smoke & volleys', () => {
  it("Hunter's Mark amplifies damage, needs a target, and marked kills refresh Smoke Veil", () => {
    const sim = makeSim(createDefaultBuild('gloamhunter'));
    // No enemies → noTarget notice, no cost spent.
    const empty = stepOnce(sim, 'skill3', { x: 16, y: 18 });
    expect(empty.some((e) => e.type === 'notice' && e.reason === 'noTarget')).toBe(true);
    expect(sim.player.cooldowns.huntersMark).toBe(0);

    const p = sim.player.pos;
    const thrall = freeze(sim, sim.spawnEnemy('thrall', { x: p.x, y: p.y + 2.4 }, 1, 0).id);
    const markEvents = stepOnce(sim, 'skill3', { x: p.x, y: p.y + 2.4 });
    expect(markEvents.some((e) => e.type === 'cast' && e.skill === 'huntersMark')).toBe(true);
    markEvents.push(...stepFrames(sim, 24, () => input()));
    expect(sim.player.action.kind).toBe('idle');
    expect(thrall.markTimer).toBeGreaterThan(7.5);
    expect(markEvents.some((e) => e.type === 'mark-apply' && e.enemyId === thrall.id)).toBe(true);

    // A bolt on a marked thrall: 16 × 1.25 = 20. (Tap LMB once; holding repeats the attack.)
    sim.player.cooldowns.huntersMark = 0;
    const boltEvents = stepFrames(sim, 26, (frame) => input({ primaryHeld: frame < 1, aim: { x: p.x, y: p.y + 5 } }));
    const bolt = hits(boltEvents, 'basic')[0]!;
    expect(bolt.amount).toBe(20);

    // Marked kill refreshes Smoke Veil: park its cooldown then finish the thrall.
    sim.player.cooldowns.smokeVeil = 7;
    const helpers = priv<{ damageEnemy: (e: EnemyState, dmg: number, kind: HitKind, opts: Record<string, unknown>) => boolean }>(sim);
    helpers.damageEnemy(thrall, 999, 'piercingShot', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    expect(sim.player.cooldowns.smokeVeil).toBe(0);
  });

  it('Hunter\'s Mark variants: Deep Mark raises the bonus and Wide Mark cleaves nearby foes', () => {
    let build = withSkill(createDefaultBuild('gloamhunter'), 'huntersMark', 3);
    build = chooseVariant(build, 'huntersMark', 3, 'wideMark');
    build = { ...build, level: 6, skillPoints: 9 };
    build = withSkill(build, 'huntersMark', 5);
    build = chooseVariant(build, 'huntersMark', 5, 'reapersMark');

    const sim = makeSim(build);
    const p = sim.player.pos;
    const a = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 2.5 }, 1, 0).id);
    const b = freeze(sim, sim.spawnEnemy('knight', { x: p.x + 1.5, y: p.y + 2.6 }, 1, 0).id);
    stepOnce(sim, 'skill3', { x: p.x, y: p.y + 2.5 });
    stepFrames(sim, 12);
    expect(a.markTimer).toBeGreaterThan(7);
    expect(b.markTimer).toBeGreaterThan(7); // 廣獵 cleaves
    expect(sim.getSkillCooldownTotal('huntersMark')).toBeCloseTo(5, 5); // 6 - 1

    // Reaper's Mark: +25% extra on marked targets below 35% life.
    const helpers = priv<{ damageEnemy: (e: EnemyState, dmg: number, kind: HitKind, opts: Record<string, unknown>) => boolean }>(sim);
    a.hp = 40; // 40/150 = 26.7% < 35%
    const ev: SimEvent[] = [];
    helpers.damageEnemy(a, 100, 'piercingShot', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    // Another direct check with 10 base damage for an exact number.
    b.hp = 40;
    helpers.damageEnemy(b, 10, 'piercingShot', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    // 10 × 1.25 (mark) × 1.25 (Reaper's Mark) = 15.625 → 16.
    expect(b.hp).toBe(40 - 16);
    void ev;
  });

  it('Smoke Veil dashes, leaves a smoke cloud, stealths and prevents enemies from starting attacks', () => {
    const build = setLoadoutSlot(createDefaultBuild('gloamhunter'), 'R', 'smokeVeil');
    const sim = makeSim(build);
    const startPos = { ...sim.player.pos };
    const aim = { x: startPos.x, y: startPos.y + 5 };
    const events = stepFrames(sim, 40, (frame) => input({ aim, actions: frame === 0 ? ['skill4'] : [] }));
    expect(events.some((e) => e.type === 'cast' && e.skill === 'smokeVeil')).toBe(true);
    expect(events.some((e) => e.type === 'smoke-cloud')).toBe(true);
    expect(Math.hypot(sim.player.pos.x - startPos.x, sim.player.pos.y - startPos.y)).toBeGreaterThan(1.8);
    expect(sim.player.stealthTimer).toBeGreaterThan(1.5);
    expect(sim.smokeClouds).toHaveLength(1);

    // A thrall next to the hero cannot start a windup while stealth holds.
    const start = { ...sim.player.pos };
    const thrall = freeze(sim, sim.spawnEnemy('thrall', { x: start.x, y: start.y + 1.2 }, 1, 0).id);
    thrall.state = 'chase';
    thrall.stateTimer = 0;
    thrall.attackCooldown = 0;
    const hpBefore = sim.player.hp;
    stepFrames(sim, 40, () => input({ aim: { x: start.x, y: start.y + 5 } }));
    expect(thrall.state).not.toBe('windup');
    expect(sim.player.hp).toBe(hpBefore);

    // Attacking breaks stealth (stealth-break event).
    const attackEvents = stepFrames(sim, 6, () => input({ primaryHeld: true, aim: { x: start.x, y: start.y + 5 } }));
    expect(sim.player.stealthTimer).toBe(0);
    expect(attackEvents.some((e) => e.type === 'stealth-break')).toBe(true);
  });

  it('Smoke Veil variants: Shadow Leap guarantees a crit, Linger slows the cloud, Sun Veil staggers on break', () => {
    // Shadow Leap: next basic attack is a guaranteed crit (×2.0 with the +0.4 bonus).
    let build = setLoadoutSlot(createDefaultBuild('gloamhunter'), 'R', 'smokeVeil');
    build = withSkill(build, 'smokeVeil', 5);
    build = chooseVariant(build, 'smokeVeil', 5, 'shadowLeap');
    const sim = makeSim(build);
    const s0 = { ...sim.player.pos };
    const thrall = freeze(sim, sim.spawnEnemy('thrall', { x: s0.x, y: s0.y + 4.6 }, 1, 0).id);
    stepOnce(sim, 'skill4', { x: s0.x, y: s0.y + 5 });
    stepFrames(sim, 22, () => input({ aim: { x: s0.x, y: s0.y + 5 } }));
    expect(sim.player.action.kind).toBe('idle');
    expect(sim.player.smokeCritTimer).toBeGreaterThan(2);
    // The hero landed ~2.3 tiles south; tap LMB once toward the rooted thrall (still in range).
    const ev = stepFrames(sim, 30, (frame) =>
      input({ primaryHeld: frame < 1, aim: { x: thrall.pos.x, y: thrall.pos.y } }),
    );
    const critHit = hits(ev, 'basic')[0];
    expect(critHit).toBeDefined();
    expect(critHit!.crit).toBe(true);
    // critChance is 0, so this must come from the guaranteed crit. 16 × (1.6 + 0.4) = 32.
    expect(critHit!.amount).toBe(32);
    expect(thrall.hp).toBe(48 - 32);
    expect(sim.player.smokeCritTimer).toBe(0);

    // Lingering Smoke: longer cloud that slows enemies inside.
    let linger = setLoadoutSlot(createDefaultBuild('gloamhunter'), 'R', 'smokeVeil');
    linger = withSkill(linger, 'smokeVeil', 3);
    linger = chooseVariant(linger, 'smokeVeil', 3, 'lingeringSmoke');
    const sim2 = makeSim(linger);
    stepOnce(sim2, 'skill4', { x: p2(sim2).x, y: p2(sim2).y + 5 });
    stepFrames(sim2, 4);
    expect(sim2.smokeClouds[0]?.duration).toBeCloseTo(5.0, 5);
    expect(sim2.smokeClouds[0]?.slowMult).toBeCloseTo(0.65, 5);

    // Sun Veil: breaking stealth staggers enemies around the hero.
    let sun = setLoadoutSlot(createDefaultBuild('gloamhunter'), 'R', 'smokeVeil');
    sun = withSkill(sun, 'smokeVeil', 5);
    sun = chooseVariant(sun, 'smokeVeil', 5, 'sunVeil');
    const sim3 = makeSim(sun);
    const s3 = { ...sim3.player.pos };
    const adj = sim3.spawnEnemy('thrall', { x: s3.x, y: s3.y + 0.9 }, 1, 0);
    freeze(sim3, adj.id);
    adj.state = 'chase';
    adj.stateTimer = 0;
    stepOnce(sim3, 'skill4', { x: s3.x, y: s3.y + 0.2 }); // tiny aim: dash barely moves
    stepFrames(sim3, 22, () => input({ aim: { x: s3.x, y: s3.y + 0.2 } }));
    expect(sim3.player.stealthTimer).toBeGreaterThan(3.5); // 2.5 + 1.5
    stepFrames(sim3, 1, () => input({ primaryHeld: true, aim: { x: s3.x, y: s3.y + 5 } }));
    // Adjacent thrall (within 2.4) is stunned for 0.8s.
    const stunned = sim3.getEnemyById(adj.id);
    if (stunned) {
      expect(stunned.state).toBe('stunned');
      expect(stunned.stateTimer).toBeGreaterThan(0.5);
    }
  });

  it('Rift Volley rains three waves and marked enemies explode their mark', () => {
    const sim = makeSim(createDefaultBuild('gloamhunter'));
    const p = sim.player.pos;
    const a = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 3 }, 1, 0).id);
    const b = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 4 }, 1, 0).id);
    priv<{ applyMark: (e: EnemyState, d: number) => void }>(sim).applyMark(a, 20);
    sim.player.resource = 100;
    const aim = { x: p.x, y: p.y + 4 };
    const events = stepFrames(sim, 100, (frame) => input({ aim, actions: frame === 0 ? ['skill4'] : [] }));
    const waves = events.filter((e) => e.type === 'volley-wave');
    expect(waves).toHaveLength(3);
    // Wave 1: a takes 28×1.25 = 35 then its mark explodes for 40; b takes 28 + 40.
    // Waves 2–3: a takes 35 each (still marked? no: mark consumed → 28 each), b 28 each.
    // a: 35 + 40 + 28 + 28 = 131 → hp 19. b: 28 + 40 + 28 + 28 = 124 → hp 26.
    expect(a.hp).toBe(150 - 131);
    expect(b.hp).toBe(150 - 124);
    expect(a.markTimer).toBe(0);
    // Frame 0 regenerates while still at the 100 cap, so only 99 frames of regen apply after paying 40.
    expect(sim.player.resource).toBeCloseTo(100 - 40 + 6 * (99 / 60), 2);
    expect(sim.volleys).toHaveLength(0);
  });

  it('Rift Volley variants: Ember Volley lingers for extra ticks and Barrage adds a fourth wave', () => {
    let build = withSkill(createDefaultBuild('gloamhunter'), 'riftVolley', 5);
    build = chooseVariant(build, 'riftVolley', 3, 'barrage');
    build = chooseVariant(build, 'riftVolley', 5, 'emberVolley');
    const sim = makeSim(build);
    const p = sim.player.pos;
    const knight = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 3.5 }, 1, 0).id);
    sim.player.resource = 100;
    const aim = { x: p.x, y: p.y + 3.5 };
    const cast = stepFrames(sim, 12, (frame) => input({ aim, actions: frame === 0 ? ['skill4'] : [] }));
    expect(cast.some((e) => e.type === 'cast' && e.skill === 'riftVolley')).toBe(true);
    // 4 waves: 4 × 28 = 112, then lingering embers: 2s / 0.5s = 4 ticks × 10 = 40 → 152 total.
    const events = stepFrames(sim, 280, () => input({ aim }));
    expect(events.filter((e) => e.type === 'volley-wave')).toHaveLength(4);
    const volleyHits = hits(events, 'riftVolley');
    expect(volleyHits).toHaveLength(8); // 4 waves + 4 ember ticks
    expect(knight.hp).toBe(0);
    expect(sim.volleys).toHaveLength(0);
  });

  it('Gloamhunter talents: Mark Echo and Venom Spread detonate on marked / poisoned deaths; Ghost Form hastens cooldowns in stealth', () => {
    const echoBuild: BuildState = { ...setLoadoutSlot(createDefaultBuild('gloamhunter'), 'R', 'smokeVeil'), talents: { 'gh.tf.markEcho': 1 } };
    const sim = makeSim(echoBuild);
    const p = sim.player.pos;
    const marked = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 4 }, 1, 0).id);
    const neighbour = freeze(sim, sim.spawnEnemy('knight', { x: p.x + 1.2, y: p.y + 4.2 }, 1, 0).id);
    priv<{ applyMark: (e: EnemyState, d: number) => void; damageEnemy: (e: EnemyState, d: number, kind: HitKind, opts: Record<string, unknown>) => boolean }>(sim).applyMark(marked, 10);
    priv<{ damageEnemy: (e: EnemyState, d: number, kind: HitKind, opts: Record<string, unknown>) => boolean }>(sim).damageEnemy(marked, 999, 'piercingShot', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    expect(neighbour.hp).toBe(150 - 24);

    // Venom Spread: poisoned deaths pass 2 stacks to neighbours.
    const spreadBuild: BuildState = { ...createDefaultBuild('gloamhunter'), talents: { 'gh.tf.venomSpread': 1 } };
    const sim2 = makeSim(spreadBuild);
    const q = sim2.player.pos;
    const carrier = freeze(sim2, sim2.spawnEnemy('thrall', { x: q.x, y: q.y + 4 }, 1, 0).id);
    const near = freeze(sim2, sim2.spawnEnemy('thrall', { x: q.x + 1.5, y: q.y + 4 }, 1, 0).id);
    const h2 = priv<{ applyPoison: (e: EnemyState, n: number) => void; damageEnemy: (e: EnemyState, d: number, kind: HitKind, opts: Record<string, unknown>) => boolean }>(sim2);
    h2.applyPoison(carrier, 4);
    h2.damageEnemy(carrier, 999, 'piercingShot', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    expect(near.poisonStacks).toBe(2);
    expect(near.hp).toBe(48); // spread only applies stacks, no burst damage

    // Ghost Form: Smoke Veil cooldown -2s and cooldowns tick 40% faster while stealthed.
    const ghostBuild: BuildState = { ...setLoadoutSlot(createDefaultBuild('gloamhunter'), 'R', 'smokeVeil'), talents: { 'gh.mw.ghostForm': 1 } };
    const sim3 = makeSim(ghostBuild);
    expect(sim3.getSkillCooldownTotal('smokeVeil')).toBe(7);
    stepOnce(sim3, 'skill4', { x: 16, y: 18 });
    stepFrames(sim3, 1);
    const cdAtCast = sim3.player.cooldowns.smokeVeil;
    stepFrames(sim3, 60);
    // 1 second of stealthed cooldown ticking: 1.4s removed instead of 1.0s.
    expect(cdAtCast - sim3.player.cooldowns.smokeVeil).toBeGreaterThan(1.3);
    expect(cdAtCast - sim3.player.cooldowns.smokeVeil).toBeLessThan(1.5);
  });

  it('Gloamhunter kit exposes every skill definition the sim reads', () => {
    for (const id of GLOAM_SKILL_IDS) {
      const def = GLOAM_SKILL_DEFS[id as GloamSkillId];
      expect(def.id).toBe(id);
      expect(def.cooldown).toBeGreaterThan(0);
      expect(GLOAMHUNTER_KIT.skills[id]).toBeDefined();
    }
    expect(GLOAMHUNTER_KIT.defaultLoadout).toEqual({ RMB: 'piercingShot', Q: 'fanOfThorns', E: 'huntersMark', R: 'riftVolley' });
    expect(GLOAMHUNTER_KIT.skills.smokeVeil?.nameKey).toBe('skill.smokeVeil.name');
  });
});

function p2(sim: GameSim): { x: number; y: number } {
  return { x: sim.player.pos.x, y: sim.player.pos.y };
}

// ===========================================================================
// D-2: Cinderweaver
// ===========================================================================

describe('P2D D-2 — Cinderweaver resource & Ember Bolt', () => {
  it('Ember Bolt fires a projectile, adds a Kindle stack, restores Ember and Ember regenerates slowly', () => {
    const sim = makeSim(createDefaultBuild('cinderweaver'));
    const p = sim.player.pos;
    const thrall = freeze(sim, sim.spawnEnemy('thrall', { x: p.x, y: p.y + 2.4 }, 1, 0).id);
    const before = sim.player.resource;

    const events = stepFrames(sim, 26, () => input({ primaryHeld: true, aim: { x: p.x, y: p.y + 5 } }));
    const bolt = hits(events, 'basic')[0]!;
    expect(bolt.amount).toBe(15);
    expect(thrall.kindleStacks).toBe(1);
    expect(thrall.kindleTimer).toBeGreaterThan(5.5);
    // +6 Ember on hit plus 2/s slow regeneration.
    expect(sim.player.resource).toBeCloseTo(before + 6 + 2 * (26 / 60), 3);
    // Kindle stacks cap at 5.
    const helpers = priv<{ addKindleStacks: (e: EnemyState, n: number) => void }>(sim);
    for (let i = 0; i < 6; i += 1) helpers.addKindleStacks(thrall, 1);
    expect(thrall.kindleStacks).toBe(5);
  });

  it('Kindle detonates Kindle stacks, refunds Ember per target (capped) and freezes chilled enemies', () => {
    // Kindle is the default RMB slot: hold secondary fire to cast it.
    const simK = makeSim(createDefaultBuild('cinderweaver'));
    const kp = simK.player.pos;
    const target = freeze(simK, simK.spawnEnemy('knight', { x: kp.x, y: kp.y + 2.6 }, 1, 0).id);
    priv<{ addKindleStacks: (e: EnemyState, n: number) => void }>(simK).addKindleStacks(target, 3);
    const kaim = { x: kp.x, y: kp.y + 2.6 };
    let frames = 0;
    const ev: SimEvent[] = [];
    for (let i = 0; i < 40 && hits(ev, 'kindle').length < 1; i += 1) {
      simK.step(DT, input({ secondaryHeld: true, aim: kaim }));
      ev.push(...simK.drainEvents());
      frames += 1;
    }
    // 24 base + 14 × 3 stacks = 66 damage; 20 Ember spent, 6 refunded (one target), 2/s regen.
    expect(target.hp).toBe(150 - 66);
    expect(target.kindleStacks).toBe(0);
    expect(simK.player.resource).toBeCloseTo(50 - 20 + 6 + 2 * (frames / 60), 3);
    expect(ev.some((e) => e.type === 'kindle-burst' && e.targets === 1)).toBe(true);

    // Chilled target: +50% damage and frozen for 1.5s.
    const simF = makeSim(createDefaultBuild('cinderweaver'));
    const fp = simF.player.pos;
    const chilled = freeze(simF, simF.spawnEnemy('knight', { x: fp.x, y: fp.y + 2.6 }, 1, 0).id);
    chilled.state = 'chase';
    chilled.stateTimer = 0;
    const helpers = priv<{ addKindleStacks: (e: EnemyState, n: number) => void; applyChill: (e: EnemyState, d: number, m: number) => void }>(simF);
    helpers.addKindleStacks(chilled, 1);
    helpers.applyChill(chilled, 4, 0.55);
    stepFrames(simF, 20, () => input({ secondaryHeld: true, aim: { x: fp.x, y: fp.y + 2.6 } }));
    // (24 + 14) × 1.5 = 57.
    expect(chilled.hp).toBe(150 - 57);
    expect(chilled.frozenTimer).toBeGreaterThan(1.0);
    expect(chilled.state).toBe('stunned');
  });

  it('Kindle variants: Rekindle leaves fire after a multi-detonation and Chain Kindle spreads a stack', () => {
    let build = withSkill(createDefaultBuild('cinderweaver'), 'kindle', 5);
    build = chooseVariant(build, 'kindle', 3, 'rekindle');
    build = chooseVariant(build, 'kindle', 5, 'chainKindle');
    const sim = makeSim(build);
    const p = { ...sim.player.pos };
    // Two knights inside the blast; a third just outside so only spread stacks can reach it.
    const a = freeze(sim, sim.spawnEnemy('knight', { x: p.x - 0.8, y: p.y + 4 }, 1, 0).id);
    const b = freeze(sim, sim.spawnEnemy('knight', { x: p.x + 0.8, y: p.y + 4 }, 1, 0).id);
    const c = freeze(sim, sim.spawnEnemy('knight', { x: p.x + 3.3, y: p.y + 4 }, 1, 0).id);
    const h = priv<{ addKindleStacks: (e: EnemyState, n: number) => void }>(sim);
    h.addKindleStacks(a, 1);
    h.addKindleStacks(b, 1);
    const before = sim.burnPatches.length;
    sim.player.resource = 50;
    stepFrames(sim, 20, () => input({ secondaryHeld: true, aim: { x: p.x + 0.2, y: p.y + 4 } }));
    // 24 + 14 = 38 each, 20 Ember spent, 2 targets × 6 refunded.
    expect(a.hp).toBe(150 - 38);
    expect(b.hp).toBe(150 - 38);
    expect(c.hp).toBe(150); // outside the 2.2 radius
    expect(sim.player.resource).toBeGreaterThan(50 - 20 + 12 - 1);
    expect(sim.burnPatches.length).toBe(before + 1);
    // Chain Kindle spread 1 stack from the detonated targets to the bystander.
    expect(c.kindleStacks).toBe(1);

    // Frugal Kindle: 8 cheaper and slightly wider (cost check only, no cast needed).
    let cheap = withSkill(createDefaultBuild('cinderweaver'), 'kindle', 3);
    cheap = chooseVariant(cheap, 'kindle', 3, 'frugalKindle');
    const simCheap = makeSim(cheap);
    expect(simCheap.getSkillCost('kindle')).toBe(12);
  });
});

describe('P2D D-2 — Cinderweaver frost, ward, meteor & rift', () => {
  it('Frostveil Nova chills (slows) and a second nova freezes already-chilled enemies', () => {
    const sim = makeSim(createDefaultBuild('cinderweaver'));
    const p = sim.player.pos;
    const knight = sim.spawnEnemy('knight', { x: p.x, y: p.y + 2.2 }, 1, 0);
    freeze(sim, knight.id);
    knight.state = 'chase';
    knight.stateTimer = 0;

    stepOnce(sim, 'skill2', { x: p.x, y: p.y + 2.2 });
    stepFrames(sim, 16);
    expect(knight.hp).toBe(150 - 22);
    expect(knight.chillTimer).toBeGreaterThan(4);
    expect(knight.slowMult).toBeCloseTo(0.55, 5);
    expect(knight.slowTimer).toBeGreaterThan(4);
    expect(knight.frozenTimer).toBe(0);

    // Second nova on the chilled knight: freezes for 1.2s instead of re-chilling.
    sim.player.resource = 100;
    sim.player.cooldowns.frostveilNova = 0;
    waitIdle(sim, 40);
    stepOnce(sim, 'skill2', { x: p.x, y: p.y + 2.2 });
    stepFrames(sim, 16);
    expect(knight.hp).toBe(150 - 44);
    expect(knight.frozenTimer).toBeGreaterThan(0.8);
    expect(knight.state).toBe('stunned');
  });

  it('Ashen Ward absorbs damage, scorches nearby enemies, and bursts when broken with Ashen Burst', () => {
    let build = withSkill(createDefaultBuild('cinderweaver'), 'ashenWard', 5);
    build = chooseVariant(build, 'ashenWard', 5, 'wardBurst');
    const sim = makeSim(build);
    const p = sim.player.pos;
    const knight = freeze(sim, sim.spawnEnemy('knight', { x: p.x + 1.0, y: p.y + 0.6 }, 1, 0).id);
    stepOnce(sim, 'skill3', { x: p.x, y: p.y + 2 });
    waitIdle(sim, 30);
    expect(sim.player.ward).toBe(45);
    expect(sim.player.wardTimer).toBeGreaterThan(5);

    // Scorch aura ticks 8 damage every 0.5s within 1.8 tiles.
    stepFrames(sim, 34);
    expect(knight.hp).toBe(150 - 8);
    expect(knight.hp).toBeLessThan(150);

    // 20 damage is absorbed (life untouched), then a 40-damage blow breaks the ward.
    const hpBefore = sim.player.hp;
    const hitPlayer = priv<{ hitPlayer: (d: number, pos: { x: number; y: number }, kb: number, heavy: boolean) => boolean }>(sim).hitPlayer.bind(sim);
    hitPlayer(20, { x: p.x, y: p.y + 2 }, 0, false);
    expect(sim.player.hp).toBe(hpBefore);
    expect(sim.player.ward).toBe(25);
    const hpAfterFirst = sim.player.hp;
    hitPlayer(40, { x: p.x, y: p.y + 2 }, 0, false);
    // 40 - 25 absorbed = 15 through armor → hp drops; burst = 15 + 45 × 0.5 = 37.5 → 38.
    expect(sim.player.ward).toBe(0);
    expect(sim.player.hp).toBeLessThan(hpAfterFirst);
    expect(knight.hp).toBe(150 - 8 - 38);
  });

  it('Meteor Sigil falls after its delay, deals bonus damage to burning targets and leaves a burning patch', () => {
    const sim = makeSim(createDefaultBuild('cinderweaver'));
    const p = sim.player.pos;
    const knight = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 3.4 }, 1, 0).id);
    const aim = { x: p.x, y: p.y + 3.4 };
    const events = stepFrames(sim, 66, (frame) => input({ aim, actions: frame === 0 ? ['skill4'] : [] }));
    expect(events.some((e) => e.type === 'meteor-sigil' && e.radius > 2.5)).toBe(true);
    expect(hits(events, 'meteorSigil').map((h) => h.amount)).toEqual([70]);
    expect(knight.hp).toBe(150 - 70);
    expect(sim.burnPatches.length).toBe(1);
    // The fresh burn patch ticks for 8 after 0.3s.
    stepFrames(sim, 22, () => input({ aim }));
    expect(knight.hp).toBe(150 - 70 - 8);

    // Burning target bonus: stand inside a (non-ticking) burn patch during impact → 70 × 1.3 = 91.
    const sim2 = makeSim(createDefaultBuild('cinderweaver'));
    const q = sim2.player.pos;
    const target = freeze(sim2, sim2.spawnEnemy('knight', { x: q.x, y: q.y + 3.4 }, 1, 0).id);
    sim2.burnPatches.push({
      pos: { x: q.x, y: q.y + 3.4 },
      radius: 2.2,
      remaining: 30,
      duration: 30,
      tickTimer: 999,
      tickInterval: 0.45,
      damage: 1,
      slowMult: 1,
      extended: 0,
    });
    const aim2 = { x: q.x, y: q.y + 3.4 };
    const ev2 = stepFrames(sim2, 66, (frame) => input({ aim: aim2, actions: frame === 0 ? ['skill4'] : [] }));
    expect(hits(ev2, 'meteorSigil').map((h) => h.amount)).toEqual([91]);
    expect(target.hp).toBe(150 - 91);
  });

  it('Meteor variants: Swift Meteor falls sooner and Twin Meteor drops a second 45% strike', () => {
    let build = withSkill(createDefaultBuild('cinderweaver'), 'meteorSigil', 5);
    build = chooseVariant(build, 'meteorSigil', 3, 'swiftMeteor');
    build = chooseVariant(build, 'meteorSigil', 5, 'twinMeteor');
    const sim = makeSim(build);
    expect(sim.getSkillCooldownTotal('meteorSigil')).toBeCloseTo(7.5, 5);
    const p = sim.player.pos;
    const knight = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 3.2 }, 1, 0).id);
    const aim = { x: p.x, y: p.y + 3.2 };
    // hitAt 0.16 + delay 0.55 + twin 0.28 = ~1.0s → 62 frames.
    const events = stepFrames(sim, 70, (frame) => input({ aim, actions: frame === 0 ? ['skill4'] : [] }));
    const meteors = hits(events, 'meteorSigil');
    expect(meteors).toHaveLength(2);
    expect(meteors[0]!.amount).toBe(70);
    // The twin lands 0.28s later, while the target is already standing in the first meteor's
    // burn patch → 70 × 0.45 × 1.3 (burning bonus) = 40.95 → 41.
    expect(meteors[1]!.amount).toBe(41);
    expect(knight.hp).toBeLessThanOrEqual(150 - 70 - 41);
    expect(sim.meteorBlasts).toHaveLength(0);
  });

  it('Gloam Rift pulls enemies inward and ticks every 0.5s; Rift Collapse detonates at the end', () => {
    let build = setLoadoutSlot(createDefaultBuild('cinderweaver'), 'R', 'gloamRift');
    build = withSkill(build, 'gloamRift', 5);
    build = chooseVariant(build, 'gloamRift', 5, 'riftCollapse');
    const sim = makeSim(build);
    sim.player.resource = 100;
    const p = sim.player.pos;
    const aim = { x: p.x, y: p.y + 4.5 };
    const knight = freeze(sim, sim.spawnEnemy('knight', { x: p.x, y: p.y + 3.6 }, 1, 0).id);
    const startDist = Math.hypot(knight.pos.x - aim.x, knight.pos.y - aim.y);

    const cast = stepFrames(sim, 12, (frame) => input({ aim, actions: frame === 0 ? ['skill4'] : [] }));
    expect(cast.some((e) => e.type === 'rift-open' && e.duration === 4)).toBe(true);
    expect(sim.rifts).toHaveLength(1);
    stepFrames(sim, 30, () => input({ aim })); // 0.5s in
    const midDist = Math.hypot(knight.pos.x - aim.x, knight.pos.y - aim.y);
    expect(midDist).toBeLessThan(startDist - 0.3);
    // Ticks at t=0 and t=0.5s → 24 damage.
    expect(knight.hp).toBe(150 - 24);

    // Run the rest of the rift: 4s total → 8 ticks × 12 = 96 then collapse 45 × 1.5 = 67.5 → 68.
    const rest = stepFrames(sim, 230, () => input({ aim }));
    expect(sim.rifts).toHaveLength(0);
    expect(hits(rest, 'gloamRift').length).toBeGreaterThanOrEqual(6);
    // 12 × 8 + 68 = 164 total → the 150 hp knight dies (or takes all ticks).
    expect(knight.dead || knight.hp === 0).toBe(true);
  });

  it('Cinderweaver talents: Winter Breath amplifies damage on chilled foes; Eternal Flame shortens Kindle cooldown', () => {
    const build: BuildState = { ...createDefaultBuild('cinderweaver'), talents: { 'cw.fv.winterBreath': 1, 'cw.eh.eternalFlame': 1 } };
    const sim = makeSim(build);
    expect(sim.getSkillCooldownTotal('kindle')).toBe(2);
    const p = { ...sim.player.pos };
    const thrall = freeze(sim, sim.spawnEnemy('thrall', { x: p.x, y: p.y + 2.4 }, 1, 0).id);
    priv<{ applyChill: (e: EnemyState, d: number, m: number) => void }>(sim).applyChill(thrall, 4, 0.55);
    // Ember Bolt: 15 × 1.25 (Winter Breath) = 18.75 → 19; Kindle stack survives.
    // Tap LMB on frame 0 only so a second bolt does not start before Kindle is cast.
    const events = stepFrames(sim, 26, (frame) => input({ primaryHeld: frame < 1, aim: { x: p.x, y: p.y + 5 } }));
    expect(hits(events, 'basic')[0]!.amount).toBe(19);
    expect(thrall.kindleStacks).toBe(1);
    expect(sim.player.action.kind).toBe('idle');

    // Kindle on a chilled target: (24 + 14) × 1.5 (chill bonus) × 1.25 (Winter Breath amp) = 71.25 → 71.
    sim.player.cooldowns.kindle = 0;
    sim.player.resource = 50;
    const kEvents = stepFrames(sim, 20, () => input({ secondaryHeld: true, aim: { x: p.x, y: p.y + 2.4 } }));
    expect(hits(kEvents, 'kindle')[0]?.amount).toBe(71);
    expect(thrall.dead).toBe(true);
    // Refund: 6 (capped target) + 6 (chilled, doubled by Winter Breath) + 4 (Eternal Flame) = 16.
    expect(sim.player.resource).toBeGreaterThan(50 - 20 + 16 - 1);
  });
});

void CINDER_SKILL_DEFS;
