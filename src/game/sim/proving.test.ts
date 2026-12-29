import { describe, expect, it } from 'vitest';
import { ENEMIES, waveHpScale } from '../../content/combat';
import { ELITE_TUNING } from '../../content/elites';
import {
  PROVING_MILESTONE_EVERY,
  PROVING_TRIAL_EVERY,
  PROVING_TRIAL_IDS,
  PROVING_TRIALS,
  emptyProvingTrialMods,
  provingTrialMods,
  provingTrialStacks,
  type ProvingTrialId,
} from '../../content/proving';
import { GameSim } from './GameSim';
import type { FrameInput, GroundLoot, SimEvent } from './types';

const DT = 1 / 60;

function input(overrides: Partial<FrameInput> = {}): FrameInput {
  return {
    move: { x: 0, y: 0 },
    aim: { x: 18, y: 13 },
    primaryHeld: false,
    secondaryHeld: false,
    actions: [],
    ...overrides,
  };
}

function priv<T>(sim: GameSim): T {
  return sim as unknown as T;
}

/** Mark the current wave as cleared and advance one tick (autoWaves on, no intermission wait). */
function clearWave(sim: GameSim, wave: number): SimEvent[] {
  priv<{ autoWaves: boolean }>(sim).autoWaves = true;
  sim.wave = wave;
  sim.waveState = 'active';
  sim.enemies = [];
  sim.step(DT, input());
  return sim.drainEvents();
}

function clearWavesThrough(sim: GameSim, lastWave: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let wave = 1; wave <= lastWave; wave += 1) events.push(...clearWave(sim, wave));
  return events;
}

describe('D-19 — proving trial content', () => {
  it('defines four stacking trial mutators with locale keys and neutral defaults', () => {
    expect(PROVING_TRIAL_IDS).toEqual(['frenzied', 'stonehide', 'gloamTide', 'bloodlust']);
    expect(PROVING_TRIAL_EVERY).toBe(5);
    expect(PROVING_MILESTONE_EVERY).toBe(10);
    for (const id of PROVING_TRIAL_IDS) {
      const def = PROVING_TRIALS[id];
      expect(def.id).toBe(id);
      expect(def.nameKey).toBe(`proving.trial.${id}.name`);
      expect(def.descKey).toBe(`proving.trial.${id}.desc`);
    }
    expect(emptyProvingTrialMods()).toEqual({
      enemyHpMult: 1,
      enemyDmgMult: 1,
      enemySpeedMult: 1,
      itemChanceMult: 1,
      goldMult: 1,
    });
    expect(provingTrialMods([])).toEqual(emptyProvingTrialMods());

    const two = provingTrialMods(['frenzied', 'stonehide']);
    expect(two.enemyHpMult).toBeCloseTo(1.18, 10);
    expect(two.enemyDmgMult).toBeCloseTo(1.08, 10);
    expect(two.enemySpeedMult).toBeCloseTo(1.12, 10);
    expect(two.itemChanceMult).toBe(1);
    expect(two.goldMult).toBe(1);

    // Repeated rolls stack multiplicatively and collapse into ordered stacks for the HUD.
    const stacked = provingTrialMods(['gloamTide', 'gloamTide', 'bloodlust']);
    expect(stacked.enemyHpMult).toBeCloseTo(1.1 * 1.1, 10);
    expect(stacked.enemyDmgMult).toBeCloseTo(1.1 * 1.1 * 1.12, 10);
    expect(stacked.goldMult).toBeCloseTo(1.25 * 1.25 * 1.35, 10);
    expect(stacked.itemChanceMult).toBeCloseTo(1.25 * 1.25, 10);
    expect(provingTrialStacks(['stonehide', 'frenzied', 'stonehide'])).toEqual([
      { id: 'stonehide', stacks: 2 },
      { id: 'frenzied', stacks: 1 },
    ]);
  });
});

describe('D-19 — proving-ground trials & milestones in the simulation', () => {
  it('grants a trial after every 5th cleared wave and scales the next wave with it', () => {
    const sim = new GameSim({ seed: 777, autoWaves: false, firstWaveDelay: 999 });
    expect(sim.zoneId).toBe('proving');
    expect(sim.getNextProvingMilestone()).toBe(10);

    const early = clearWavesThrough(sim, 4);
    expect(early.some((e) => e.type === 'proving-trial')).toBe(false);
    expect(sim.provingTrials).toEqual([]);
    expect(sim.wave).toBe(5);
    expect(sim.getNextProvingMilestone()).toBe(10);

    const fifth = clearWave(sim, 5);
    const trialEvents = fifth.filter((e): e is Extract<SimEvent, { type: 'proving-trial' }> => e.type === 'proving-trial');
    expect(trialEvents).toHaveLength(1);
    expect(trialEvents[0]).toMatchObject({ type: 'proving-trial', wave: 5 });
    expect(PROVING_TRIAL_IDS).toContain(trialEvents[0]!.trial);
    expect(sim.provingTrials).toEqual([trialEvents[0]!.trial]);
    expect(sim.wave).toBe(6);
    expect(sim.getProvingTrialStacks()).toEqual([{ id: trialEvents[0]!.trial, stacks: 1 }]);
    expect(sim.provingMods).toEqual(provingTrialMods(sim.provingTrials));

    // Wave 6 enemies are spawned with the trial's health multiplier applied.
    priv<{ startWave(): void }>(sim).startWave();
    expect(sim.enemies.length).toBeGreaterThan(0);
    const mods = provingTrialMods(sim.provingTrials);
    for (const enemy of sim.enemies) {
      const def = ENEMIES[enemy.kind as keyof typeof ENEMIES];
      const eliteMult = enemy.elite ? ELITE_TUNING.hpMult : 1;
      const expected = Math.round(def.hp * waveHpScale(6, enemy.kind) * mods.enemyHpMult * eliteMult);
      expect(enemy.maxHp).toBe(expected);
      expect(enemy.hp).toBe(expected);
    }
  });

  it('drops a rare milestone cache at wave 10, a legendary one at wave 20, and keeps trials stacking', () => {
    const sim = new GameSim({ seed: 4242, autoWaves: false, firstWaveDelay: 999 });
    const events = clearWavesThrough(sim, 20);
    const trialEvents = events.filter((e): e is Extract<SimEvent, { type: 'proving-trial' }> => e.type === 'proving-trial');
    const milestoneEvents = events.filter(
      (e): e is Extract<SimEvent, { type: 'proving-milestone' }> => e.type === 'proving-milestone',
    );

    expect(trialEvents.map((e) => e.wave)).toEqual([5, 10, 15, 20]);
    expect(sim.provingTrials).toHaveLength(4);
    expect(milestoneEvents).toEqual([
      { type: 'proving-milestone', wave: 10, legendary: false },
      { type: 'proving-milestone', wave: 20, legendary: true },
    ]);
    expect(sim.wave).toBe(21);
    expect(sim.getNextProvingMilestone()).toBe(30);

    // Trial stacks add up across repeated picks.
    const stacks = sim.getProvingTrialStacks();
    expect(stacks.reduce((sum, entry) => sum + entry.stacks, 0)).toBe(4);
    for (const entry of stacks) expect(entry.stacks).toBeGreaterThanOrEqual(1);

    // Milestone loot drops are emitted as loot-drop events (gold/materials/items near the player are then
    // auto-collected by updateLoot in the same tick, so inspect the drop events rather than sim.loot).
    const drops = events
      .filter((e): e is Extract<SimEvent, { type: 'loot-drop' }> => e.type === 'loot-drop')
      .map((e) => e.loot);
    const itemDrops = drops.filter((l): l is Extract<GroundLoot, { kind: 'item' }> => l.kind === 'item');
    expect(itemDrops.some((l) => l.item.rarity === 'rare')).toBe(true);
    expect(itemDrops.some((l) => l.item.rarity === 'legendary')).toBe(true);

    const goldDrops = drops.filter((l): l is Extract<GroundLoot, { kind: 'gold' }> => l.kind === 'gold');
    // Wave 10 milestone gold: 60 + 10 × 4 = 100; wave 20: 60 + 20 × 4 = 140.
    expect(goldDrops.some((l) => l.amount === 100)).toBe(true);
    expect(goldDrops.some((l) => l.amount === 140)).toBe(true);

    const materialDrops = drops.filter(
      (l): l is Extract<GroundLoot, { kind: 'material' }> => l.kind === 'material',
    );
    expect(materialDrops.some((l) => l.material === 'emberDust' && l.amount === 5)).toBe(true);
    expect(materialDrops.some((l) => l.material === 'shard' && l.amount === 3)).toBe(true);
    expect(materialDrops.some((l) => l.material === 'emberDust' && l.amount === 6)).toBe(true);
    expect(materialDrops.some((l) => l.material === 'shard' && l.amount === 4)).toBe(true);
  });

  it('rolls the same trial sequence for the same seed and grants none outside the proving ground', () => {
    const a = new GameSim({ seed: 2026, autoWaves: false, firstWaveDelay: 999 });
    const b = new GameSim({ seed: 2026, autoWaves: false, firstWaveDelay: 999 });
    const seqA = clearWavesThrough(a, 15).filter((e) => e.type === 'proving-trial');
    const seqB = clearWavesThrough(b, 15).filter((e) => e.type === 'proving-trial');
    expect(seqA).toEqual(seqB);
    expect(seqA).toHaveLength(3);

    const chapter = new GameSim({ seed: 2026, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch1-a' });
    expect(chapter.getProvingTrialStacks()).toEqual([]);
    expect(chapter.getNextProvingMilestone()).toBeNull();
    chapter.provingTrials.push('stonehide' as ProvingTrialId);
    expect(chapter.provingMods).toEqual(emptyProvingTrialMods());
  });
});
