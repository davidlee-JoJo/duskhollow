import { describe, expect, it } from 'vitest';
import { createDefaultBuild, type BuildState } from '../../content/build';
import { GameSim } from './GameSim';
import {
  emptyEquipmentRecord,
  emptyStatTotals,
  equipmentToGear,
  generateItem,
  gearStatsFromTotals,
} from './items';
import { Rng } from './math';
import type { BufferedAction, EnemyState, FrameInput, GroundLoot, HitKind, SimEvent } from './types';

const DT = 1 / 60;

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

function makeSim(build?: BuildState, seed = 12345): GameSim {
  return new GameSim({ seed, autoWaves: false, firstWaveDelay: 999, build });
}

function freeze(sim: GameSim, enemy: EnemyState): void {
  enemy.state = 'stunned';
  enemy.stateTimer = 999;
  void sim;
}

function killEnemy(sim: GameSim, enemy: EnemyState, kind: HitKind = 'basic'): void {
  const fn = (
    sim as unknown as {
      damageEnemy: (e: EnemyState, dmg: number, kind: HitKind, opts: Record<string, unknown>) => boolean;
    }
  ).damageEnemy.bind(sim);
  fn(enemy, 999999, kind, { heavy: false, knockback: 0, stun: 0, canCrit: false });
}

function cast(sim: GameSim, action: BufferedAction, aim = { x: 18, y: 13 }): void {
  sim.step(DT, input({ aim, actions: [action] }));
}

function runFrames(sim: GameSim, frames: number, aim = { x: 18, y: 13 }): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < frames; i += 1) {
    sim.step(DT, input({ aim }));
    events.push(...sim.drainEvents());
  }
  return events;
}

describe('P2B — loot drops and pickups', () => {
  it('enemy kills drop gold that is auto-collected when the hero walks over it', () => {
    const sim = makeSim(undefined, 555);
    const thrall = sim.spawnEnemy('thrall', { x: 20, y: 18 }, 1, 0);
    freeze(sim, thrall);
    killEnemy(sim, thrall);

    const dropEvents = sim.drainEvents();
    const goldDrop = dropEvents.find(
      (e): e is Extract<SimEvent, { type: 'loot-drop' }> => e.type === 'loot-drop' && e.loot.kind === 'gold',
    );
    expect(goldDrop).toBeDefined();
    const goldLoot = sim.loot.find((l): l is Extract<GroundLoot, { kind: 'gold' }> => l.kind === 'gold');
    expect(goldLoot).toBeDefined();
    expect(goldLoot!.amount).toBeGreaterThanOrEqual(5);

    // Far away: nothing is collected.
    sim.step(DT, input());
    expect(sim.drainEvents().some((e) => e.type === 'loot-pickup')).toBe(false);
    expect(sim.loot).toContain(goldLoot);

    // Walk onto it: auto pickup.
    sim.player.pos = { x: goldLoot!.pos.x, y: goldLoot!.pos.y };
    sim.step(DT, input());
    const pickup = sim.drainEvents().find(
      (e): e is Extract<SimEvent, { type: 'loot-pickup' }> => e.type === 'loot-pickup' && e.lootKind === 'gold',
    );
    expect(pickup).toBeDefined();
    expect(pickup!.gold).toBe(goldLoot!.amount);
    expect(sim.loot).not.toContain(goldLoot);
  });

  it('item drops respect the bag-space predicate and report loot-full once per approach', () => {
    const sim = makeSim(undefined, 777);
    let itemLoot: Extract<GroundLoot, { kind: 'item' }> | null = null;
    for (let i = 0; i < 30 && !itemLoot; i += 1) {
      const knight = sim.spawnEnemy('knight', { x: 22, y: 20 }, 1, 0);
      freeze(sim, knight);
      killEnemy(sim, knight);
      itemLoot = sim.loot.find((l): l is Extract<GroundLoot, { kind: 'item' }> => l.kind === 'item') ?? null;
    }
    expect(itemLoot).not.toBeNull();
    // Move the player far away from earlier drops, then simulate a full bag.
    sim.player.pos = { x: 16, y: 13 };
    sim.step(DT, input());
    sim.drainEvents();
    // Remove other ground loot so only our item remains relevant.
    sim.loot = sim.loot.filter((l) => l.id === itemLoot!.id);

    let canPick = false;
    sim.setPickupCheck(() => canPick);
    sim.player.pos = { ...itemLoot!.pos };
    sim.step(DT, input());
    let events = sim.drainEvents();
    expect(events.some((e) => e.type === 'loot-full')).toBe(true);
    expect(sim.loot.some((l) => l.id === itemLoot!.id)).toBe(true);

    // Standing on the item does not spam the warning.
    sim.step(DT, input());
    sim.step(DT, input());
    expect(sim.drainEvents().some((e) => e.type === 'loot-full')).toBe(false);

    // Leave, free some space, and return.
    sim.player.pos = { x: 16, y: 13 };
    sim.step(DT, input());
    canPick = true;
    sim.player.pos = { ...itemLoot!.pos };
    sim.step(DT, input());
    events = sim.drainEvents();
    const pickup = events.find(
      (e): e is Extract<SimEvent, { type: 'loot-pickup' }> => e.type === 'loot-pickup' && e.lootKind === 'item',
    );
    expect(pickup?.item?.uid).toBe(itemLoot!.item.uid);
    expect(pickup?.rarity).toBe(itemLoot!.item.rarity);
    expect(sim.loot.some((l) => l.id === itemLoot!.id)).toBe(false);
  });

  it('loot drops are deterministic for a fixed seed', () => {
    const summarize = (seed: number) => {
      const sim = makeSim(undefined, seed);
      for (let i = 0; i < 8; i += 1) {
        const enemy = sim.spawnEnemy('knight', { x: 22 + (i % 3), y: 20 }, 1, 0);
        freeze(sim, enemy);
        killEnemy(sim, enemy);
      }
      return sim
        .drainEvents()
        .filter((e): e is Extract<SimEvent, { type: 'loot-drop' }> => e.type === 'loot-drop')
        .map((e) =>
          e.loot.kind === 'gold'
            ? `gold:${e.loot.amount}`
            : e.loot.kind === 'material'
              ? `${e.loot.material}:${e.loot.amount}`
              : `item:${e.loot.item.baseId}:${e.loot.item.rarity}:${e.loot.item.affixes.map((a) => `${a.affixId}=${a.value}`).join(',')}`,
        );
    };
    const a = summarize(909);
    const b = summarize(909);
    expect(a.length).toBeGreaterThan(8);
    expect(a).toEqual(b);
    expect(summarize(910)).not.toEqual(a);
  });

  it('the proving-ground chest opens on approach, drops loot and resets after its cooldown', () => {
    const sim = makeSim(undefined, 31);
    expect(sim.chest.opened).toBe(false);
    sim.player.pos = { ...sim.chest.pos };
    sim.step(DT, input());
    let events = sim.drainEvents();
    expect(events.some((e) => e.type === 'chest-open')).toBe(true);
    expect(sim.chest.opened).toBe(true);
    const drops = events.filter((e): e is Extract<SimEvent, { type: 'loot-drop' }> => e.type === 'loot-drop');
    expect(drops.filter((e) => e.loot.kind === 'item')).toHaveLength(2);
    expect(drops.some((e) => e.loot.kind === 'gold' && e.loot.amount >= 28)).toBe(true);
    expect(drops.some((e) => e.loot.kind === 'material' && e.loot.material === 'emberDust')).toBe(true);
    expect(drops.filter((e) => e.loot.kind === 'item').every((e) => e.loot.kind === 'item' && (e.loot.item.rarity === 'magic' || e.loot.item.rarity === 'rare'))).toBe(true);

    // Auto pickup while standing on the chest (gold may be collected in the very first step).
    let gold = 0;
    for (const ev of events) {
      if (ev.type === 'loot-pickup' && ev.lootKind === 'gold') gold += ev.gold ?? 0;
    }
    for (let i = 0; i < 12; i += 1) {
      sim.step(DT, input());
      for (const ev of sim.drainEvents()) {
        if (ev.type === 'loot-pickup' && ev.lootKind === 'gold') gold += ev.gold ?? 0;
      }
    }
    expect(gold).toBeGreaterThanOrEqual(28);

    // Move away, let the cooldown expire: the chest closes again.
    sim.player.pos = { x: 26, y: 22 };
    sim.step(DT, input());
    sim.drainEvents();
    sim.chest.cooldown = 0.01;
    sim.step(DT, input());
    expect(sim.chest.opened).toBe(false);
  });
});

describe('P2B — equipment stats feed the simulation', () => {
  it("Bellwarden's Rebuke releases a bell-shock ring when Gravebreaker lands", () => {
    const rng = new Rng(99);
    const bell = generateItem(rng, 12, { legendaryId: 'bellwardenRebuke' });
    const equipment = { ...emptyEquipmentRecord(), mainHand: bell };
    const gear = equipmentToGear(equipment);
    const sim = makeSim(undefined, 12345);
    sim.setBuild(createDefaultBuild(), gear);
    expect(sim.mods.powers.has('bellwardenRebuke')).toBe(true);
    expect(sim.mods.damageMult).toBeGreaterThanOrEqual(1.2);

    sim.player.resource = 90;
    const knight = sim.spawnEnemy('knight', { x: 21.2, y: 13 }, 1, 0); // outside the 2.6 slam radius, inside the 3.6 ring
    freeze(sim, knight);
    cast(sim, 'skill3');
    const events = runFrames(sim, 30);
    expect(events.some((e) => e.type === 'talent-proc' && e.proc === 'bellRing')).toBe(true);
    const hit = events.find((e): e is Extract<SimEvent, { type: 'hit-enemy' }> => e.type === 'hit-enemy' && e.kind === 'talentNova');
    expect(hit).toBeDefined();
    expect(hit!.amount).toBe(Math.round(26 * sim.mods.damageMult * sim.mods.skillDamageMult));
    expect(knight.hp).toBe(150 - hit!.amount);
  });

  it('armor and bonus life from gear apply immediately to damage taken and max HP', () => {
    const stats = emptyStatTotals();
    stats.armor = 80;
    stats.maxHp = 40;
    const gear = gearStatsFromTotals(stats, []);
    const sim = makeSim(undefined, 12345);
    sim.setBuild(createDefaultBuild(), gear);
    expect(sim.player.maxHp).toBe(180);
    expect(sim.player.hp).toBe(180);

    sim.spawnEnemy('thrall', { x: 17.2, y: 13 }, 1, 0);
    let hitAmount: number | null = null;
    for (let i = 0; i < 180 && hitAmount === null; i += 1) {
      sim.step(DT, input());
      for (const ev of sim.drainEvents()) {
        if (ev.type === 'hit-player') hitAmount = ev.amount;
      }
    }
    // Armor 80 → 80 / (80 + 80) = 50% reduction; thrall slash deals 9.
    expect(hitAmount).toBe(Math.round(9 * 0.5));
  });

  it("Oathkeeper's Band refunds 15 Oathfire and boosts brand detonation damage", () => {
    const gear = gearStatsFromTotals(emptyStatTotals(), ['oathkeepersBand']);
    const base = createDefaultBuild();
    const build: BuildState = { ...base, loadout: { ...base.loadout, Q: 'cinderSweep' } };
    const sim = makeSim(build, 12345);
    sim.setBuild(build, gear);
    sim.player.resource = 40;
    const knight = sim.spawnEnemy('knight', { x: 17.6, y: 13 }, 1, 0);
    freeze(sim, knight);

    cast(sim, 'skill4');
    runFrames(sim, 30);
    sim.drainEvents();
    cast(sim, 'skill2');
    expect(sim.player.resource).toBe(40 - 25);
    runFrames(sim, 12);
    expect(sim.player.resource).toBe(15 + 15);
    const detonate = Math.round(45 * 1.25);
    expect(knight.hp).toBe(150 - 10 - 34 - detonate);
  });
});
