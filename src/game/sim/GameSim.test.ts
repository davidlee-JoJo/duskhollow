import { describe, expect, it } from 'vitest';
import { waveComposition } from '../../content/combat';
import { ARENA, collides, findPath } from './arena';
import { GameSim } from './GameSim';
import { dist, normalize } from './math';
import type { BufferedAction, FrameInput, SimEvent } from './types';

const DT = 1 / 60;

function makeSim(): GameSim {
  return new GameSim({ seed: 12345, autoWaves: false, firstWaveDelay: 999 });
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

function stepUntil(
  sim: GameSim,
  predicate: () => boolean,
  maxFrames = 300,
  getInput?: (frame: number) => FrameInput,
): boolean {
  for (let i = 0; i < maxFrames; i += 1) {
    if (predicate()) return true;
    sim.step(DT, getInput ? getInput(i) : input());
  }
  return predicate();
}

describe('GameSim — core actions', () => {
  it('basic attack hits an enemy in the cone, deals damage and builds Oathfire', () => {
    const sim = makeSim();
    const thrall = sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    expect(sim.player.resource).toBe(40);

    stepFrames(sim, 10, () => input({ aim: { x: 18, y: 13 }, primaryHeld: true }));
    const events = sim.drainEvents();

    expect(thrall.hp).toBe(48 - 18);
    expect(sim.player.resource).toBe(50);
    expect(events.some((e) => e.type === 'hit-enemy' && e.kind === 'basic' && e.amount === 18)).toBe(true);
    expect(events.some((e) => e.type === 'cast' && e.skill === 'basic')).toBe(true);
  });

  it('Riving Arc costs nothing, respects cooldown, hits a cone and creates a burning patch that ticks', () => {
    const sim = makeSim();
    const knight = sim.spawnEnemy('knight', { x: 18.3, y: 13 }, 1, 0);
    const behind = sim.spawnEnemy('thrall', { x: 14.5, y: 13 }, 1, 0);

    // Hold RMB for ~0.2s: cast happens immediately, hit lands at 0.16s.
    stepFrames(sim, 12, () => input({ aim: { x: 19, y: 13 }, secondaryHeld: true }));
    expect(knight.hp).toBe(150 - 36);
    expect(behind.hp).toBe(48);
    expect(sim.player.cooldowns.rivingArc).toBeGreaterThan(1.9);
    expect(sim.player.resource).toBe(40 + 8);
    expect(sim.burnPatches.length).toBe(1);
    expect(sim.drainEvents().some((e) => e.type === 'burn-create')).toBe(true);

    // Keep holding RMB: cooldown must prevent a second cast.
    stepFrames(sim, 20, () => input({ aim: { x: 19, y: 13 }, secondaryHeld: true }));
    expect(knight.hp).toBeGreaterThan(90);

    // Burn ticks while the knight is stunned/winding up near the patch.
    stepFrames(sim, 30, () => input());
    const burnHits = sim
      .drainEvents()
      .filter((e): e is Extract<SimEvent, { type: 'hit-enemy' }> => e.type === 'hit-enemy' && e.kind === 'burn');
    expect(burnHits.length).toBeGreaterThanOrEqual(1);
    expect(burnHits[0]?.amount).toBe(7);
  });

  it('Bulwark Advance spends Oathfire, dashes, hits, stuns and knocks back', () => {
    const sim = makeSim();
    const knight = sim.spawnEnemy('knight', { x: 18.5, y: 15.5 }, 1, 0);
    const start = { ...sim.player.pos };

    stepFrames(sim, 24, (i) =>
      input({
        aim: { x: 20, y: 15.5 },
        actions: i === 0 ? ['skill2'] : [],
      }),
    );

    expect(sim.player.resource).toBe(40 - 20);
    expect(sim.player.cooldowns.bulwarkAdvance).toBeGreaterThan(5);
    expect(dist(sim.player.pos, start)).toBeGreaterThan(3);
    expect(knight.hp).toBe(150 - 26);
    expect(knight.state).toBe('stunned');
    expect(knight.pos.x).toBeGreaterThan(18.5);
    expect(knight.telegraph).toBeNull();

    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'guard')).toBe(true);
    expect(events.some((e) => e.type === 'hit-enemy' && e.kind === 'bulwark')).toBe(true);
  });

  it('rejects Bulwark Advance with a notice when Oathfire is insufficient', () => {
    const sim = makeSim();
    sim.player.resource = 10;
    const action: BufferedAction = 'skill2';
    sim.step(DT, input({ actions: [action] }));
    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'notice' && e.reason === 'noResource')).toBe(true);
    expect(sim.player.resource).toBe(10);
    expect(sim.player.action.kind).toBe('idle');
  });

  it('Gravebreaker leaps to the cursor, lands an AoE with stun, and avoids damage while airborne', () => {
    const sim = makeSim();
    sim.player.resource = 80;
    const thrall = sim.spawnEnemy('thrall', { x: 18, y: 16 }, 1, 0);
    const knight = sim.spawnEnemy('knight', { x: 19, y: 16.5 }, 1, 0);
    const impact = { x: 18, y: 16 };

    const frames = Math.ceil(0.42 / DT);
    stepFrames(sim, frames, (i) =>
      input({
        aim: impact,
        actions: i === 0 ? ['skill3'] : [],
      }),
    );

    expect(sim.player.resource).toBe(80 - 35);
    expect(dist(sim.player.pos, impact)).toBeLessThan(0.2);
    expect(sim.player.hp).toBe(140);
    expect(sim.player.cooldowns.gravebreaker).toBeGreaterThan(7.2);
    expect(knight.hp).toBe(150 - 64);
    expect(knight.state).toBe('stunned');
    expect(sim.getEnemyById(thrall.id)).toBeUndefined(); // thrall died and was cleaned up
    expect(sim.kills).toBe(1);

    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'impact')).toBe(true);
    expect(events.some((e) => e.type === 'hit-enemy' && e.kind === 'gravebreaker' && e.killed)).toBe(true);
  });

  it('dodge spends a charge, grants i-frames, and avoids a telegraphed thrall slash', () => {
    const sim = makeSim();
    sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);

    // Let the thrall begin its windup.
    expect(stepUntil(sim, () => sim.enemies[0]?.state === 'windup', 90)).toBe(true);
    const thrall = sim.enemies[0];
    expect(thrall?.telegraph?.shape).toBe('cone');

    // Advance to just before impact, then dodge toward the attacker.
    stepFrames(sim, Math.max(0, Math.floor(((thrall?.stateTimer ?? 0) - 0.06) / DT)), () => input());
    sim.step(DT, input({ aim: { x: 17.2, y: 13 }, actions: ['dodge'] }));
    expect(sim.player.iframes).toBeGreaterThan(0.2);
    expect(sim.player.dodgeCharges).toBe(1);

    stepFrames(sim, 12, () => input({ aim: { x: 17.2, y: 13 } }));
    expect(sim.player.hp).toBe(140);
    expect(sim.drainEvents().some((e) => e.type === 'hit-player')).toBe(false);

    // Direct i-frame check: a hit that would land while invulnerable is ignored.
    const callHit = (
      sim as unknown as {
        hitPlayer: (dmg: number, source: { x: number; y: number }, kb: number, heavy: boolean) => boolean;
      }
    ).hitPlayer.bind(sim);
    expect(sim.player.iframes).toBeGreaterThan(0);
    expect(callHit(20, { x: 17.2, y: 13 }, 0, false)).toBe(false);
    expect(sim.player.hp).toBe(140);
  });

  it('dodge cancels attack recovery and is available again after recharging', () => {
    const sim = makeSim();
    stepFrames(sim, 2, () => input({ primaryHeld: true }));
    expect(sim.player.action.kind).toBe('attack');
    sim.step(DT, input({ actions: ['dodge'], move: normalize({ x: 0, y: 1 }) }));
    expect(sim.player.action.kind).toBe('dodge');
    expect(sim.player.dodgeCharges).toBe(1);

    // Spend the second charge, then wait for recharge.
    stepFrames(sim, 20, () => input());
    sim.step(DT, input({ actions: ['dodge'], move: normalize({ x: 0, y: 1 }) }));
    expect(sim.player.dodgeCharges).toBe(0);
    stepFrames(sim, 230, () => input());
    expect(sim.player.dodgeCharges).toBe(2);
  });

  it('potion heals, consumes a charge, and respects cooldown', () => {
    const sim = makeSim();
    sim.player.hp = 50;
    sim.step(DT, input({ actions: ['potion'] }));
    expect(sim.player.hp).toBe(95);
    expect(sim.player.potions).toBe(3);
    expect(sim.player.potionCooldown).toBeGreaterThan(1);
    sim.drainEvents();

    sim.step(DT, input({ actions: ['potion'] }));
    expect(sim.player.hp).toBe(95);
    expect(sim.player.potions).toBe(3);
    expect(sim.drainEvents().some((e) => e.type === 'notice' && e.reason === 'cooldown')).toBe(true);

    stepFrames(sim, 70, () => input());
    sim.step(DT, input({ actions: ['potion'] }));
    expect(sim.player.potions).toBe(2);
    expect(sim.player.hp).toBe(140);
  });

  it('R slot casts the slotted skill (Oathfire Brand by default) instead of reporting locked', () => {
    const sim = makeSim();
    const thrall = sim.spawnEnemy('thrall', { x: 17.4, y: 13 }, 1, 0);
    thrall.state = 'stunned';
    thrall.stateTimer = 99;
    sim.step(DT, input({ aim: { x: 18, y: 13 }, actions: ['skill4'] }));
    expect(sim.player.action.kind).toBe('attack');
    stepFrames(sim, 12, () => input({ aim: { x: 18, y: 13 } }));
    expect(sim.drainEvents().some((e) => e.type === 'cast' && e.skill === 'oathfireBrand')).toBe(true);
    expect(thrall.brandTimer).toBeGreaterThan(5);
    expect(thrall.hp).toBe(48 - 10);
    expect(sim.player.cooldowns.oathfireBrand).toBeGreaterThan(4);
  });

  it('Oathfire decays only after 4 seconds out of combat', () => {
    const sim = makeSim();
    sim.player.resource = 50;
    stepFrames(sim, 230, () => input()); // ~3.83s: still inside the grace window
    expect(sim.player.resource).toBe(50);
    stepFrames(sim, 70, () => input()); // ~1.17s more -> ~1s of decay at 2/s
    expect(sim.player.resource).toBeLessThan(50);
    expect(sim.player.resource).toBeGreaterThan(46);
  });

  it('lethal damage marks the hero dead, emits player-died, and stops further simulation', () => {
    const sim = makeSim();
    sim.player.hp = 5;
    sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    expect(stepUntil(sim, () => sim.player.dead, 120)).toBe(true);
    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'hit-player')).toBe(true);
    expect(events.some((e) => e.type === 'player-died')).toBe(true);
    expect(sim.player.action.kind).toBe('idle');
    const timeAtDeath = sim.time;
    sim.step(DT, input({ actions: ['dodge'] }));
    expect(sim.time).toBeGreaterThan(timeAtDeath);
    expect(sim.player.dodgeCharges).toBe(2);
    expect(sim.drainEvents().some((e) => e.type === 'dodge')).toBe(false);
  });
});

describe('GameSim — control schemes', () => {
  it('Classic click-to-move walks around the rubble obstacle to the clicked point', () => {
    const sim = makeSim();
    const goal = { x: 22, y: 13 };
    sim.step(DT, input({ scheme: 'classic', aim: goal, primaryPressed: true, primaryHeld: true }));
    // Releasing LMB keeps the command until arrival.
    stepFrames(sim, 180, () => input({ scheme: 'classic', aim: goal }));

    expect(dist(sim.player.pos, goal)).toBeLessThan(0.3);
    expect(collides(ARENA, sim.player.pos.x, sim.player.pos.y, sim.player.radius)).toBe(false);
    expect(sim.player.pos.x).toBeGreaterThan(21.5);
  });

  it('Classic clicking an enemy chases and attacks until it dies', () => {
    const sim = makeSim();
    const thrall = sim.spawnEnemy('thrall', { x: 18.5, y: 10.5 }, 1, 0);
    const click = { x: 18.5, y: 10.5 };
    sim.step(DT, input({ scheme: 'classic', aim: click, primaryPressed: true, primaryHeld: true }));
    stepFrames(sim, 90, () => input({ scheme: 'classic', aim: click, primaryHeld: true }));

    expect(sim.getEnemyById(thrall.id)).toBeUndefined();
    expect(sim.kills).toBe(1);
    // The hero took some chip damage or at least stayed alive during the duel.
    expect(sim.player.dead).toBe(false);
  });

  it('Classic Shift + click performs an attack in place without moving', () => {
    const sim = makeSim();
    const start = { ...sim.player.pos };
    sim.step(DT, input({ scheme: 'classic', aim: { x: 18, y: 13 }, primaryPressed: true, shiftHeld: true }));
    expect(sim.player.action.kind).toBe('attack');
    stepFrames(sim, 20, () => input({ scheme: 'classic', aim: { x: 18, y: 13 } }));
    expect(dist(sim.player.pos, start)).toBeLessThan(0.01);
  });

  it('Modern WASD movement and held LMB attacks work without click commands', () => {
    const sim = makeSim();
    // Screen-right is ground dir (1, -1) normalized.
    stepFrames(sim, 30, () => input({ move: normalize({ x: 1, y: -1 }) }));
    expect(sim.player.pos.x).toBeGreaterThan(17);
    expect(sim.player.pos.y).toBeLessThan(12);
    expect(sim.player.action.kind).toBe('idle');
  });
});

describe('GameSim — enemies and waves', () => {
  it('thrall winds up, telegraphs, and hits a stationary hero', () => {
    const sim = makeSim();
    const thrall = sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    expect(stepUntil(sim, () => thrall.state === 'windup', 90)).toBe(true);
    expect(thrall.telegraph?.shape).toBe('cone');
    stepFrames(sim, 35, () => input());
    expect(sim.player.hp).toBeLessThan(140);
    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'hit-player')).toBe(true);
  });

  it('knight slam telegraphs at the hero position, hits, and can be avoided by walking out', () => {
    const sim = makeSim();
    const knight = sim.spawnEnemy('knight', { x: 20, y: 13 }, 1, 0);
    expect(stepUntil(sim, () => knight.state === 'windup', 90)).toBe(true);
    expect(knight.telegraph?.shape).toBe('circle');

    // Stand still: should take the slam.
    stepFrames(sim, 60, () => input());
    expect(sim.player.hp).toBeLessThan(140);
    expect(sim.drainEvents().some((e) => e.type === 'enemy-strike' && e.kind === 'knightSlam' && e.hit)).toBe(true);

    // Second knight: walk out of the telegraph circle before it lands.
    const sim2 = makeSim();
    const k2 = sim2.spawnEnemy('knight', { x: 20, y: 13 }, 1, 0);
    expect(stepUntil(sim2, () => k2.state === 'windup', 90)).toBe(true);
    expect(k2.telegraph?.shape).toBe('circle');
    const c2 = k2.slamCenter ?? { x: 0, y: 0 };

    let slamHit: boolean | null = null;
    for (let i = 0; i < 90 && slamHit === null; i += 1) {
      sim2.step(DT, input({ move: normalize({ x: 0, y: 1 }) }));
      const strike = sim2.drainEvents().find((e) => e.type === 'enemy-strike' && e.kind === 'knightSlam');
      if (strike && strike.type === 'enemy-strike') slamHit = strike.hit;
    }

    expect(slamHit).toBe(false);
    expect(dist(sim2.player.pos, c2)).toBeGreaterThan(2.2);
    expect(sim2.player.hp).toBe(140);
  });

  it('guard from Bulwark reduces incoming damage', () => {
    const sim = makeSim();
    sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    sim.player.guardTimer = 2.0;

    let hitEvent: ReturnType<GameSim['drainEvents']>[number] | undefined;
    for (let i = 0; i < 120 && !hitEvent; i += 1) {
      sim.step(DT, input());
      hitEvent = sim.drainEvents().find((e) => e.type === 'hit-player');
    }

    expect(hitEvent?.type).toBe('hit-player');
    if (hitEvent && hitEvent.type === 'hit-player') {
      expect(hitEvent.guarded).toBe(true);
      expect(hitEvent.amount).toBe(Math.round(9 * 0.5));
    }
    expect(sim.player.hp).toBe(140 - 5);
  });

  it('wave composition scales thralls and introduces knights from wave 2', () => {
    expect(waveComposition(1)).toEqual([{ kind: 'thrall', count: 4 }]);
    expect(waveComposition(2)).toEqual([
      { kind: 'thrall', count: 5 },
      { kind: 'knight', count: 1 },
    ]);
    const late = waveComposition(12);
    expect(late.find((entry) => entry.kind === 'thrall')?.count).toBe(10);
    expect(late.find((entry) => entry.kind === 'knight')?.count).toBe(4);
  });

  it('auto waves: starts wave 1, spawns the composition, then advances after clear', () => {
    const sim = new GameSim({ seed: 99, autoWaves: true, firstWaveDelay: 0.1 });
    stepFrames(sim, 12, () => input());
    let events = sim.drainEvents();
    expect(events.some((e) => e.type === 'wave-start' && e.wave === 1)).toBe(true);
    expect(sim.waveState).toBe('active');
    expect(sim.enemies.length).toBe(4);
    expect(sim.enemies.every((e) => e.kind === 'thrall')).toBe(true);
    expect(sim.enemies.every((e) => e.state === 'spawn')).toBe(true);

    // Let them spawn, then mark them dead (state-machine test for wave clear).
    stepFrames(sim, 55, () => input());
    sim.player.hp = 100;
    sim.player.potions = 2;
    for (const e of sim.enemies) e.dead = true;
    sim.step(DT, input());
    events = sim.drainEvents();
    expect(events.some((e) => e.type === 'wave-clear' && e.wave === 1 && e.bonusPotion)).toBe(true);
    expect(sim.wave).toBe(2);
    expect(sim.waveState).toBe('intermission');
    expect(sim.player.potions).toBe(3);
    expect(sim.player.hp).toBe(112);
  });
});

describe('Arena & navigation', () => {
  it('findPath routes around obstacles without any blocked waypoint', () => {
    const path = findPath(ARENA, { x: 16, y: 13 }, { x: 22, y: 13 });
    expect(path.length).toBeGreaterThan(1);
    for (const wp of path) {
      expect(collides(ARENA, wp.x, wp.y, 0.3)).toBe(false);
    }
    const end = path[path.length - 1] as { x: number; y: number };
    expect(Math.hypot(end.x - 22, end.y - 13)).toBeLessThan(0.01);
  });

  it('findPath falls back to a nearby walkable cell when the goal is inside an obstacle', () => {
    const path = findPath(ARENA, { x: 16, y: 13 }, { x: 19.6, y: 13 });
    expect(path.length).toBeGreaterThan(0);
    const end = path[path.length - 1] as { x: number; y: number };
    expect(collides(ARENA, end.x, end.y, 0.3)).toBe(false);
    expect(end.x < 18.65 || end.x > 20.55 || Math.abs(end.y - 13) > 0.95).toBe(true);
  });
});
