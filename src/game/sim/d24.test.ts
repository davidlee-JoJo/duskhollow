import { describe, expect, it } from 'vitest';
import { EXPLORATION, EXPLORATION_ZONES, explorationForZone } from '../../content/exploration';
import { BOUNTIES, bountyById } from '../../content/hub';
import { QUESTS } from '../../content/quests';
import { applyQuestEvent, createInitialQuestState, questProgress } from './quests';
import { acceptBounty, applyBountyEvent, createDefaultHubState } from './hub';
import { GameSim } from './GameSim';
import type { FrameInput, SimEvent } from './types';

const DT = 1 / 60;

function input(overrides: Partial<FrameInput> = {}): FrameInput {
  return {
    move: { x: 0, y: 0 },
    aim: { x: 16, y: 13 },
    primaryHeld: false,
    secondaryHeld: false,
    actions: [],
    ...overrides,
  };
}

function step(sim: GameSim, n = 1, inp: FrameInput = input()): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < n; i += 1) {
    sim.step(DT, inp);
    events.push(...sim.drainEvents());
  }
  return events;
}

describe('D-24 (C) — exploration zone definitions', () => {
  it('maps chapter exploration zones to shrines, springs, cursed chests and breakables', () => {
    expect(explorationForZone('ch1-a')?.shrine).toBe(true);
    expect(explorationForZone('ch1-a')?.spring).toBe(true);
    expect(explorationForZone('ch2-a')?.cursedChest).toBe(true);
    expect(explorationForZone('ch3-a')?.breakables).toBe(4);
    expect(explorationForZone('ch4-b')?.cursedChest).toBe(true);
    expect(explorationForZone('proving')).toBeNull();
    expect(explorationForZone('hub')).toBeNull();
    expect(explorationForZone('ch1-boss')).toBeNull();
    expect(Object.keys(EXPLORATION_ZONES)).toHaveLength(8);
    expect(EXPLORATION.shrineHealPct).toBeGreaterThan(0);
    expect(EXPLORATION.cursedHpCostPct).toBeGreaterThan(0);
  });

  it('creates collision-free runtime interactables per zone and none in non-exploration zones', () => {
    const ch1 = new GameSim({ seed: 11, autoWaves: false, zoneId: 'ch1-a' });
    expect(ch1.interactables.map((i) => i.kind).sort()).toEqual(['breakable', 'breakable', 'shrine', 'spring']);
    const ch3 = new GameSim({ seed: 11, autoWaves: false, zoneId: 'ch3-a' });
    expect(ch3.interactables.filter((i) => i.kind === 'breakable')).toHaveLength(4);
    expect(ch3.interactables.some((i) => i.kind === 'cursedChest')).toBe(true);
    expect(ch3.interactables.some((i) => i.kind === 'spring')).toBe(false);
    const proving = new GameSim({ seed: 11, autoWaves: false });
    expect(proving.interactables).toEqual([]);
    const boss = new GameSim({ seed: 11, autoWaves: false, zoneId: 'ch1-boss' });
    expect(boss.interactables).toEqual([]);
  });
});

describe('D-24 (C) — interactable effects', () => {
  it('shrine heals 30% max HP, refills resource, emits shrine-bless and cools down', () => {
    const sim = new GameSim({ seed: 21, autoWaves: false, zoneId: 'ch1-a' });
    const shrine = sim.interactables.find((i) => i.kind === 'shrine')!;
    sim.player.pos = { ...shrine.pos };
    sim.player.hp = 40;
    sim.player.resource = 0;
    const events = step(sim);
    expect(events.some((e) => e.type === 'shrine-bless')).toBe(true);
    expect(sim.player.hp).toBe(Math.min(sim.player.maxHp, 40 + Math.round(sim.player.maxHp * EXPLORATION.shrineHealPct)));
    expect(sim.player.resource).toBe(sim.player.maxResource);
    expect(shrine.cooldown).toBeGreaterThan(0);
    const hpAfter = sim.player.hp;
    sim.player.hp = 40;
    const again = step(sim);
    expect(again.some((e) => e.type === 'shrine-bless')).toBe(false);
    expect(sim.player.hp).toBe(40);
    expect(hpAfter).toBeGreaterThan(40);
  });

  it('healing spring restores 25% max HP and emits spring-heal', () => {
    const sim = new GameSim({ seed: 22, autoWaves: false, zoneId: 'ch2-a' });
    const spring = sim.interactables.find((i) => i.kind === 'spring')!;
    sim.player.pos = { ...spring.pos };
    sim.player.hp = 30;
    const events = step(sim);
    const heal = events.find((e) => e.type === 'spring-heal');
    expect(heal).toBeDefined();
    expect(sim.player.hp).toBe(
      Math.min(sim.player.maxHp, 30 + Math.round(sim.player.maxHp * EXPLORATION.springHealPct)),
    );
    expect(spring.cooldown).toBeGreaterThan(0);
  });

  it('cursed chest costs 10% max HP once and drops materials plus a rare-or-better item', () => {
    const sim = new GameSim({ seed: 23, autoWaves: false, zoneId: 'ch2-a' });
    const chest = sim.interactables.find((i) => i.kind === 'cursedChest')!;
    sim.player.pos = { ...chest.pos };
    const hpBefore = sim.player.hp;
    const events = step(sim);
    expect(events.some((e) => e.type === 'cursed-chest')).toBe(true);
    expect(sim.player.hp).toBe(hpBefore - Math.max(1, Math.round(sim.player.maxHp * EXPLORATION.cursedHpCostPct)));
    expect(chest.used).toBe(true);
    // Drops spawn at the chest under the hero and are auto-picked up in the same step.
    const itemPickup = events.find((e) => e.type === 'loot-pickup' && e.lootKind === 'item');
    expect(itemPickup).toBeDefined();
    if (itemPickup && itemPickup.type === 'loot-pickup') {
      expect(['rare', 'set', 'legendary']).toContain(itemPickup.rarity);
    }
    expect(events.filter((e) => e.type === 'loot-pickup' && e.lootKind === 'material').length).toBeGreaterThanOrEqual(1);
    const hpAfter = sim.player.hp;
    const again = step(sim);
    expect(again.some((e) => e.type === 'cursed-chest')).toBe(false);
    expect(sim.player.hp).toBe(hpAfter);
  });

  it('breakables shatter when the hero attacks nearby and drop materials', () => {
    const sim = new GameSim({ seed: 24, autoWaves: false, zoneId: 'ch3-a' });
    const rock = sim.interactables.find((i) => i.kind === 'breakable')!;
    sim.player.pos = { x: rock.pos.x - 0.9, y: rock.pos.y };
    sim.player.facing = { x: 1, y: 0 };
    sim.aim = { x: rock.pos.x + 1, y: rock.pos.y };
    const events = step(sim, 4, input({ primaryHeld: true, aim: { x: rock.pos.x, y: rock.pos.y } }));
    expect(events.some((e) => e.type === 'breakable-break')).toBe(true);
    expect(rock.used).toBe(true);
    const lootEvents = events.filter((e) => e.type === 'loot-pickup');
    expect(lootEvents.some((e) => e.type === 'loot-pickup' && e.lootKind === 'material' && e.material === 'shard')).toBe(true);
    expect(lootEvents.some((e) => e.type === 'loot-pickup' && e.lootKind === 'gold')).toBe(true);
  });
});

describe('D-24 (C) — chapter bounties & talk quests', () => {
  it('adds four exploration bounties and advances them by exploration events', () => {
    expect(BOUNTIES.length).toBe(7);
    expect(bountyById('bounty.ch1.waystone')?.event).toBe('shrine');
    expect(bountyById('bounty.ch3.crystal')?.event).toBe('breakable');
    let hub = createDefaultHubState();
    // Complete the first three classic bounties to reach the chapter bounties.
    hub = { ...hub, bounty: { activeId: null, progress: 0, completed: false, claimedCount: 3 } };
    const accepted = acceptBounty(hub);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.bounty.id).toBe('bounty.ch1.waystone');
    const done = applyBountyEvent(accepted.hub, 'shrine');
    expect(done.bounty.completed).toBe(true);
    expect(done.bounty.progress).toBe(1);
  });

  it('adds a chained NPC talk quest line triggered by talk events', () => {
    const talkQuests = QUESTS.filter((q) => q.id.startsWith('q.talk.'));
    expect(talkQuests.map((q) => q.id)).toEqual(['q.talk.mara', 'q.talk.orrin', 'q.talk.oldPell', 'q.talk.elowen']);
    let state = createInitialQuestState();
    expect(questProgress(state, 'q.talk.mara').completed).toBe(false);
    const prev = state;
    state = applyQuestEvent(state, 'talk', 'orrin').quests;
    expect(state).toBe(prev); // locked behind Mara
    const m = applyQuestEvent(state, 'talk', 'mara');
    expect(m.completed.map((q) => q.id)).toEqual(['q.talk.mara']);
    state = m.quests;
    const o = applyQuestEvent(state, 'talk', 'orrin');
    expect(o.completed.map((q) => q.id)).toEqual(['q.talk.orrin']);
    state = o.quests;
    const p = applyQuestEvent(state, 'talk', 'oldPell');
    expect(p.completed.map((q) => q.id)).toEqual(['q.talk.oldPell']);
    state = p.quests;
    const e = applyQuestEvent(state, 'talk', 'elowen');
    expect(e.completed.map((q) => q.id)).toEqual(['q.talk.elowen']);
  });
});
