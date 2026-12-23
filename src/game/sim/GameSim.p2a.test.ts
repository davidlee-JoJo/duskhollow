import { describe, expect, it } from 'vitest';
import { chooseVariant, createDefaultBuild, learnTalent, upgradeSkill, type BuildState } from '../../content/build';
import { GameSim } from './GameSim';
import type { BufferedAction, FrameInput, SimEvent } from './types';

const DT = 1 / 60;

function makeSim(build?: BuildState, seed = 12345): GameSim {
  return new GameSim({ seed, autoWaves: false, firstWaveDelay: 999, build });
}

function input(overrides: Partial<FrameInput> = {}): FrameInput {
  return {
    scheme: 'modern',
    move: { x: 0, y: 0 },
    aim: { x: 18, y: 13 },
    primaryHeld: false,
    primaryPressed: false,
    secondaryHeld: false,
    shiftHeld: false,
    actions: [],
    ...overrides,
  };
}

function stepFrames(sim: GameSim, frames: number, getInput?: (frame: number) => FrameInput): void {
  for (let i = 0; i < frames; i += 1) {
    sim.step(DT, getInput ? getInput(i) : input());
  }
}

function stepOnce(sim: GameSim, action: BufferedAction, aim = { x: 18, y: 13 }): void {
  sim.step(DT, input({ aim, actions: [action] }));
}

/** Let the current player action finish so the next buffered cast is accepted. */
function waitIdle(sim: GameSim, maxFrames = 60): void {
  for (let i = 0; i < maxFrames && sim.player.action.kind !== 'idle'; i += 1) {
    sim.step(DT, input({ aim: { x: 18, y: 13 } }));
  }
}

function freeze(sim: GameSim, id: number): void {
  const enemy = sim.getEnemyById(id);
  if (!enemy) throw new Error('enemy not found');
  enemy.state = 'stunned';
  enemy.stateTimer = 999;
}

function allEvents(sim: GameSim, frames: number, getInput?: (frame: number) => FrameInput): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < frames; i += 1) {
    sim.step(DT, getInput ? getInput(i) : input());
    events.push(...sim.drainEvents());
  }
  return events;
}

describe('P2A — loadout-driven casting', () => {
  it('swaps skills between slots and casts them from their new keys', () => {
    const base = createDefaultBuild();
    const build: BuildState = {
      ...base,
      loadout: { RMB: 'rivingArc', Q: 'gravebreaker', E: 'bulwarkAdvance', R: 'cinderSweep' },
    };
    const sim = makeSim(build);
    sim.player.resource = 90;
    const knight = sim.spawnEnemy('knight', { x: 18, y: 15.5 }, 1, 0);
    freeze(sim, knight.id);
    const start = { ...sim.player.pos };

    // Q slot now holds Gravebreaker: leap to (18, 15.5).
    stepOnce(sim, 'skill2', { x: 18, y: 16 });
    stepFrames(sim, 26, () => input({ aim: { x: 18, y: 16 } }));
    expect(sim.player.cooldowns.gravebreaker).toBeGreaterThan(7);
    expect(sim.player.cooldowns.bulwarkAdvance).toBe(0);
    expect(Math.hypot(sim.player.pos.x - start.x, sim.player.pos.y - start.y)).toBeGreaterThan(1.5);
    expect(knight.hp).toBe(150 - 64);

    // E slot now holds Bulwark Advance: dash and stun.
    sim.player.resource = 90;
    const before = { ...sim.player.pos };
    stepOnce(sim, 'skill3', { x: 24, y: 16 });
    stepFrames(sim, 26, () => input({ aim: { x: 24, y: 16 } }));
    expect(sim.player.cooldowns.bulwarkAdvance).toBeGreaterThan(5);
    expect(Math.hypot(sim.player.pos.x - before.x, sim.player.pos.y - before.y)).toBeGreaterThan(2.5);
    expect(sim.player.guardTimer).toBeGreaterThan(0);
  });

  it('RMB slot can hold any skill (e.g. Oathfire Brand)', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, loadout: { ...base.loadout, RMB: 'unbroken' } };
    const sim = makeSim(build);
    const thrall = sim.spawnEnemy('thrall', { x: 18, y: 13 }, 1, 0);
    freeze(sim, thrall.id);
    stepFrames(sim, 4, () => input({ secondaryHeld: true }));
    expect(sim.player.unbrokenTimer).toBeGreaterThan(2.5);
    expect(thrall.tauntTimer).toBeGreaterThan(1.5);
    expect(sim.drainEvents().some((e) => e.type === 'cast' && e.skill === 'unbroken')).toBe(true);
  });
});

describe('P2A — Oathfire Brand', () => {
  it('marks enemies and detonates for bonus damage on the next Oathfire-spending skill', () => {
    const sim = makeSim();
    sim.player.resource = 80;
    const knight = sim.spawnEnemy('knight', { x: 17.6, y: 13 }, 1, 0);
    freeze(sim, knight.id);

    // R (default) = Oathfire Brand.
    stepOnce(sim, 'skill4', { x: 18, y: 13 });
    stepFrames(sim, 12, () => input({ aim: { x: 18, y: 13 } }));
    waitIdle(sim);
    expect(knight.hp).toBe(150 - 10);
    expect(knight.brandTimer).toBeGreaterThan(4);

    // E (default) = Gravebreaker straight onto the branded knight.
    sim.drainEvents();
    stepOnce(sim, 'skill3', { x: 17.6, y: 13 });
    expect(sim.player.action.kind).toBe('gravebreaker');
    const events = allEvents(sim, 30, () => input({ aim: { x: 17.6, y: 13 } }));
    expect(knight.hp).toBe(150 - 10 - 64 - 45);
    expect(knight.brandTimer).toBe(0);
    expect(events.some((e) => e.type === 'brand-detonate')).toBe(true);
    expect(events.some((e) => e.type === 'hit-enemy' && e.kind === 'brandDetonate' && e.amount === 45)).toBe(true);
  });

  it('detonation splashes nearby enemies who were outside the spending skill', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, loadout: { ...base.loadout, Q: 'cinderSweep' } };
    const sim = makeSim(build);
    sim.player.resource = 80;
    const knight = sim.spawnEnemy('knight', { x: 17.6, y: 13 }, 1, 0);
    const bystander = sim.spawnEnemy('thrall', { x: 18.6, y: 14.4 }, 1, 0);
    freeze(sim, knight.id);
    freeze(sim, bystander.id);

    // Brand both (bystander sits inside the brand cone).
    stepOnce(sim, 'skill4', { x: 18, y: 13 });
    stepFrames(sim, 12, () => input({ aim: { x: 18, y: 13 } }));
    waitIdle(sim);
    expect(knight.hp).toBe(140);
    expect(bystander.hp).toBe(38);
    sim.drainEvents();

    // Cinder Sweep (Q) hits the knight but is out of range of the bystander.
    stepOnce(sim, 'skill2', { x: 18, y: 13 });
    expect(sim.player.resource).toBe(80 - 25);
    const events = allEvents(sim, 12, () => input({ aim: { x: 18, y: 13 } }));

    const sweepHits = events.filter((e) => e.type === 'hit-enemy' && e.kind === 'cinderSweep');
    expect(sweepHits).toHaveLength(1);
    expect(sweepHits[0]?.type === 'hit-enemy' && sweepHits[0].enemyId).toBe(knight.id);

    const splash = events.filter((e) => e.type === 'hit-enemy' && e.kind === 'brandDetonate' && e.enemyId === bystander.id);
    expect(splash).toHaveLength(1);
    expect(splash[0]?.type === 'hit-enemy' && splash[0].amount).toBe(Math.round(45 * 0.5));
    expect(bystander.hp).toBe(38 - 23);
    expect(knight.hp).toBe(150 - 10 - 34 - 45);
    expect(knight.brandTimer).toBe(0);
    // The bystander's own brand was not consumed by splash damage.
    expect(bystander.brandTimer).toBeGreaterThan(0);
  });
});

describe('P2A — Cinder Sweep', () => {
  it('spends Oathfire, hits around the hero, extends existing burns and leaves an ember ring', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, loadout: { ...base.loadout, Q: 'cinderSweep' } };
    const sim = makeSim(build);
    const knight = sim.spawnEnemy('knight', { x: 17.6, y: 13 }, 1, 0);
    freeze(sim, knight.id);

    // Riving Arc first: 36 damage, +8 Oathfire, burn patch (2.4s, 7 dmg/tick).
    stepFrames(sim, 12, () => input({ aim: { x: 19, y: 13 }, secondaryHeld: true }));
    expect(knight.hp).toBe(150 - 36);
    expect(sim.player.resource).toBe(48);
    expect(sim.burnPatches).toHaveLength(1);
    const patch = sim.burnPatches[0]!;
    expect(patch.duration).toBeCloseTo(2.4, 5);
    waitIdle(sim);
    sim.drainEvents();
    const hpBeforeSweep = knight.hp;
    expect(hpBeforeSweep).toBeLessThanOrEqual(150 - 36); // burn may have ticked once

    stepOnce(sim, 'skill2', { x: 18, y: 13 });
    expect(sim.player.cooldowns.cinderSweep).toBeGreaterThan(4);
    expect(sim.player.resource).toBe(48 - 25);
    const events = allEvents(sim, 11, () => input({ aim: { x: 18, y: 13 } }));
    expect(events.some((e) => e.type === 'cast' && e.skill === 'cinderSweep')).toBe(true);
    expect(events.some((e) => e.type === 'cinder-sweep')).toBe(true);
    expect(knight.hp).toBe(hpBeforeSweep - 34);

    // Existing patch was extended by +1.6s (now burning for longer than its base duration).
    expect(patch.extended).toBeCloseTo(1.6, 5);
    expect(patch.remaining).toBeGreaterThan(patch.duration - 0.6);
    expect(patch.duration).toBeGreaterThan(2.4 + 1.0);
    // A fresh ember ring burns under the hero.
    expect(sim.burnPatches.length).toBeGreaterThanOrEqual(2);
    const ring = sim.burnPatches[sim.burnPatches.length - 1]!;
    expect(ring.pos.x).toBeCloseTo(sim.player.pos.x, 3);
    expect(ring.pos.y).toBeCloseTo(sim.player.pos.y, 3);
  });
});

describe('P2A — Unbroken', () => {
  it('reduces incoming damage, taunts nearby enemies, and counters every hit taken', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, loadout: { ...base.loadout, Q: 'unbroken' } };
    const sim = makeSim(build);
    const near = sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    const far = sim.spawnEnemy('knight', { x: 23.5, y: 21 }, 1, 0);
    freeze(sim, far.id);

    stepOnce(sim, 'skill2');
    expect(sim.player.resource).toBe(40 - 15);
    expect(sim.player.unbrokenTimer).toBeCloseTo(3, 1);
    expect(near.tauntTimer).toBeGreaterThan(1.8);
    expect(far.tauntTimer).toBe(0);
    const startEvents = sim.drainEvents();
    expect(startEvents.some((e) => e.type === 'unbroken')).toBe(true);

    // Wait for the thrall's telegraphed slash to land.
    const events: SimEvent[] = [];
    let hitAmount: number | null = null;
    for (let i = 0; i < 180 && hitAmount === null; i += 1) {
      sim.step(DT, input());
      for (const ev of sim.drainEvents()) {
        events.push(ev);
        if (ev.type === 'hit-player') hitAmount = ev.amount;
      }
    }
    expect(hitAmount).toBe(Math.round(9 * (1 - 0.45))); // 5
    expect(sim.player.hp).toBe(140 - 5);
    expect(events.some((e) => e.type === 'unbroken-counter')).toBe(true);
    const counter = events.find((e) => e.type === 'hit-enemy' && e.kind === 'unbrokenCounter');
    expect(counter?.type === 'hit-enemy' && counter.amount).toBe(20);
    expect(near.hp).toBe(48 - 20);
  });
});

describe('P2A — oath variants take effect', () => {
  function rivingBuild(tier: 3 | 5, variant: string): BuildState {
    let build = createDefaultBuild();
    for (let i = 0; i < 4; i += 1) build = upgradeSkill(build, 'rivingArc');
    build = chooseVariant(build, 'rivingArc', tier, variant);
    return build;
  }

  it('Scorched Earth: longer, wider, stronger burning ground', () => {
    const sim = makeSim(rivingBuild(3, 'scorchedEarth'));
    const knight = sim.spawnEnemy('knight', { x: 18.3, y: 13 }, 1, 0);
    freeze(sim, knight.id);
    const events = allEvents(sim, 12, () => input({ aim: { x: 19, y: 13 }, secondaryHeld: true }));
    const patch = sim.burnPatches[0]!;
    expect(patch.duration).toBeCloseTo(2.4 + 1.4, 5);
    expect(patch.radius).toBeCloseTo(1.7 + 0.4, 5);
    expect(patch.damage).toBe(9);
    expect(events.some((e) => e.type === 'burn-create' && e.radius === 2.1)).toBe(true);
    const burn = allEvents(sim, 30).filter((e) => e.type === 'hit-enemy' && e.kind === 'burn');
    expect(burn.length).toBeGreaterThanOrEqual(1);
    expect(burn[0]?.type === 'hit-enemy' && burn[0].amount).toBe(9);
  });

  it('Wide Arc: larger range/arc and extra Oathfire per hit', () => {
    const sim = makeSim(rivingBuild(3, 'wideArc'));
    // 3.35 tiles away is outside the base 2.9 range but inside 2.9 + 0.6.
    const knight = sim.spawnEnemy('knight', { x: 19.35, y: 13 }, 1, 0);
    freeze(sim, knight.id);
    stepFrames(sim, 12, () => input({ aim: { x: 20, y: 13 }, secondaryHeld: true }));
    expect(knight.hp).toBe(150 - 36);
    expect(sim.player.resource).toBe(40 + 12);
  });

  it('Searing Trail: burning ground slows enemies standing in it', () => {
    const sim = makeSim(rivingBuild(5, 'searingTrail'));
    const knight = sim.spawnEnemy('knight', { x: 18.3, y: 13 }, 1, 0);
    freeze(sim, knight.id);
    stepFrames(sim, 12, () => input({ aim: { x: 19, y: 13 }, secondaryHeld: true }));
    stepFrames(sim, 2);
    expect(knight.slowTimer).toBeGreaterThan(0);
    expect(knight.slowMult).toBeCloseTo(0.65, 5);
    expect(sim.burnPatches[0]?.radius).toBeCloseTo(1.9, 5);
  });

  it('Rampart: Bulwark guard lasts longer and blocks 60%', () => {
    let build = createDefaultBuild();
    build = upgradeSkill(build, 'bulwarkAdvance');
    build = upgradeSkill(build, 'bulwarkAdvance');
    build = chooseVariant(build, 'bulwarkAdvance', 3, 'rampart');
    const sim = makeSim(build);
    stepOnce(sim, 'skill2');
    expect(sim.player.guardTimer).toBeCloseTo(2.7, 5);
    expect(sim.player.guardReduction).toBeCloseTo(0.6, 5);
  });

  it('Aftershock Ring: Gravebreaker also hits enemies just outside the main slam', () => {
    let build = createDefaultBuild();
    build = upgradeSkill(build, 'gravebreaker');
    build = upgradeSkill(build, 'gravebreaker');
    build = chooseVariant(build, 'gravebreaker', 3, 'aftershockRing');
    const sim = makeSim(build);
    sim.player.resource = 80;
    const outside = sim.spawnEnemy('knight', { x: 20.9, y: 13 }, 1, 0);
    freeze(sim, outside.id);
    stepOnce(sim, 'skill3', { x: 18, y: 13 });
    const events = allEvents(sim, 30, () => input({ aim: { x: 18, y: 13 } }));
    expect(outside.hp).toBe(150 - 24);
    const hit = events.find((e) => e.type === 'hit-enemy' && e.enemyId === outside.id);
    expect(hit?.type === 'hit-enemy' && hit.kind).toBe('talentNova');
    expect(events.filter((e) => e.type === 'impact')).toHaveLength(2);
  });

  it('Battering Ram: Bulwark hits harder and stuns longer', () => {
    let build = createDefaultBuild();
    build = upgradeSkill(build, 'bulwarkAdvance');
    build = upgradeSkill(build, 'bulwarkAdvance');
    build = chooseVariant(build, 'bulwarkAdvance', 3, 'batteringRam');
    const sim = makeSim(build);
    const knight = sim.spawnEnemy('knight', { x: 18.5, y: 15.5 }, 1, 0);
    stepOnce(sim, 'skill2', { x: 20, y: 15.5 });
    stepFrames(sim, 24, () => input({ aim: { x: 20, y: 15.5 } }));
    expect(knight.hp).toBe(150 - 39);
    expect(knight.state).toBe('stunned');
    // Base stun is 0.8s; Battering Ram adds +0.3s (some decay has elapsed since the hit).
    expect(knight.stateTimer).toBeGreaterThan(0.75);
    expect(knight.stateTimer).toBeLessThanOrEqual(1.1);
  });
});

describe('P2A — talents affect the simulation', () => {
  it('Thorn Bulwark singes attackers when the hero is hit', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, talents: { 'iw.thorns': 2 } };
    const sim = makeSim(build);
    const thrall = sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    const events: SimEvent[] = [];
    let hit = false;
    for (let i = 0; i < 180 && !hit; i += 1) {
      sim.step(DT, input());
      for (const ev of sim.drainEvents()) {
        events.push(ev);
        if (ev.type === 'hit-player') hit = true;
      }
    }
    expect(hit).toBe(true);
    expect(events.some((e) => e.type === 'talent-proc' && e.proc === 'thorns')).toBe(true);
    expect(thrall.hp).toBe(48 - 12);
  });

  it('Guarded Strike boosts basic attacks while guarded', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, talents: { 'iw.guardedStrike': 1 } };
    const sim = makeSim(build);
    const knight = sim.spawnEnemy('knight', { x: 17.3, y: 13 }, 1, 0);
    freeze(sim, knight.id);
    sim.player.guardTimer = 2;
    const events = allEvents(sim, 10, () => input({ aim: { x: 18, y: 13 }, primaryHeld: true }));
    const hit = events.find((e) => e.type === 'hit-enemy' && e.kind === 'basic');
    expect(hit?.type === 'hit-enemy' && hit.amount).toBe(Math.round(18 * 1.3));
    expect(knight.hp).toBe(150 - 23);
  });

  it('Precision + Keen Edge produce critical hits with scaled damage', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, talents: { 'cv.crit': 3, 'cv.edge': 3 } };
    const sim = makeSim(build, 4242);
    const knight = sim.spawnEnemy('knight', { x: 17.3, y: 13 }, 1, 0);
    freeze(sim, knight.id);
    knight.hp = 99999;
    knight.maxHp = 99999;
    const hits: { amount: number; crit: boolean }[] = [];
    for (let i = 0; i < 1400; i += 1) {
      sim.step(DT, input({ aim: { x: 18, y: 13 }, primaryHeld: true }));
      for (const ev of sim.drainEvents()) {
        if (ev.type === 'hit-enemy' && ev.kind === 'basic') hits.push({ amount: ev.amount, crit: ev.crit });
      }
    }
    expect(hits.length).toBeGreaterThan(30);
    const crits = hits.filter((h) => h.crit);
    const normals = hits.filter((h) => !h.crit);
    expect(crits.length).toBeGreaterThan(0);
    expect(normals.length).toBeGreaterThan(0);
    expect(normals[0]?.amount).toBe(Math.round(18 * 1.15));
    expect(crits[0]?.amount).toBe(Math.round(18 * 1.15 * 1.6));
  });

  it('setBuild raises max life and Oathfire live when talents are invested', () => {
    const sim = makeSim();
    expect(sim.player.maxHp).toBe(140);
    expect(sim.player.maxResource).toBe(100);
    const build: BuildState = { ...createDefaultBuild(), talents: { 'iw.steadfast': 3, 'cv.oathVigor': 2 } };
    sim.setBuild(build);
    expect(sim.player.maxHp).toBe(Math.round(140 * 1.18));
    expect(sim.player.hp).toBe(Math.round(140 * 1.18));
    expect(sim.player.maxResource).toBe(130);
    expect(sim.player.resource).toBe(40 + 30);
  });

  it('Last Stand grants an emergency guard below 35% life, with a cooldown', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, talents: { 'iw.lastStand': 1 } };
    const sim = makeSim(build);
    sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    sim.player.hp = 44;
    const events: SimEvent[] = [];
    let hitCount = 0;
    for (let i = 0; i < 360 && hitCount < 2; i += 1) {
      sim.step(DT, input());
      for (const ev of sim.drainEvents()) {
        events.push(ev);
        if (ev.type === 'hit-player') hitCount += 1;
      }
    }
    const procs = events.filter((e) => e.type === 'talent-proc' && e.proc === 'lastStand');
    expect(procs).toHaveLength(1);
    expect(sim.player.lastStandCooldown).toBeGreaterThan(0);
    expect(sim.player.dead).toBe(false);
  });

  it('Oathfire Brand talents: Brand Hunger refunds Oathfire and Chain Brand doubles splash', () => {
    const base = createDefaultBuild();
    const build: BuildState = {
      ...base,
      talents: { 'cv.brandHunger': 1, 'cv.chainBrand': 1 },
      loadout: { ...base.loadout, Q: 'cinderSweep' },
    };
    const sim = makeSim(build);
    sim.player.resource = 40;
    const knight = sim.spawnEnemy('knight', { x: 17.6, y: 13 }, 1, 0);
    const bystander = sim.spawnEnemy('thrall', { x: 18.6, y: 14.4 }, 1, 0);
    freeze(sim, knight.id);
    freeze(sim, bystander.id);

    stepOnce(sim, 'skill4', { x: 18, y: 13 });
    stepFrames(sim, 12, () => input({ aim: { x: 18, y: 13 } }));
    waitIdle(sim);
    sim.drainEvents();
    stepOnce(sim, 'skill2', { x: 18, y: 13 });
    expect(sim.player.resource).toBe(40 - 25);
    const events = allEvents(sim, 12, () => input({ aim: { x: 18, y: 13 } }));
    expect(sim.player.resource).toBe(15 + 12);
    const splash = events.find((e) => e.type === 'hit-enemy' && e.kind === 'brandDetonate' && e.enemyId === bystander.id);
    expect(splash?.type === 'hit-enemy' && splash.amount).toBe(45);
  });

  it('Ember Avatar releases an ember nova whenever an Oathfire-costing skill is cast', () => {
    let build = createDefaultBuild();
    // Spend 10 points in Cinder Verdict to unlock the capstone.
    for (let i = 0; i < 3; i += 1) build = learnTalent(build, 'cv.edge');
    for (let i = 0; i < 3; i += 1) build = learnTalent(build, 'cv.kindled');
    for (let i = 0; i < 3; i += 1) build = learnTalent(build, 'cv.crit');
    build = learnTalent(build, 'cv.oathVigor');
    build = learnTalent(build, 'cv.emberAvatar');
    expect(build.talents['cv.emberAvatar']).toBe(1);

    const sim = makeSim(build);
    sim.player.resource = 80;
    const knight = sim.spawnEnemy('knight', { x: 17.6, y: 13 }, 1, 0);
    freeze(sim, knight.id);
    stepOnce(sim, 'skill2', { x: 20, y: 13 }); // Bulwark Advance spends Oathfire
    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'talent-proc' && e.proc === 'emberAvatar')).toBe(true);
    expect(sim.burnPatches.length).toBeGreaterThanOrEqual(1);
    // Nova hits the knight (20 base, scaled by Keen Edge ×3 = +15%).
    const nova = events.find((e) => e.type === 'hit-enemy' && e.kind === 'talentNova');
    expect(nova?.type === 'hit-enemy' && nova.amount).toBe(Math.round(20 * 1.15));
  });

  it('Swift Cooldowns and Oathflow speed up cooldown recovery and Oathfire gain', () => {
    const base = createDefaultBuild();
    const build: BuildState = { ...base, talents: { 'cv.swift': 2, 'iw.oathflow': 2 } };
    const sim = makeSim(build);
    const knight = sim.spawnEnemy('knight', { x: 18.3, y: 13 }, 1, 0);
    freeze(sim, knight.id);
    stepFrames(sim, 12, () => input({ aim: { x: 19, y: 13 }, secondaryHeld: true }));
    // Riving Arc cd 2.2s ticks at 1.2× → after 12 frames (0.2s) ≈ 2.2 - 0.24 = 1.96.
    expect(sim.player.cooldowns.rivingArc).toBeCloseTo(2.2 - 0.2 * 1.2, 1);
    // 8 Oathfire × 1.24 = 9.92 → 49.92.
    expect(sim.player.resource).toBeCloseTo(40 + 8 * 1.24, 4);
  });
});
