import { describe, expect, it } from 'vitest';
import { ELITE_AFFIX_IDS, ELITE_AFFIXES, ELITE_TUNING, EMBER_STREAK, emberStreakReward } from '../../content/elites';
import { WEATHER_BY_CHAPTER, WEATHER_KINDS, weatherForZone } from '../../content/weather';
import { GameSim } from './GameSim';
import type { FrameInput, SimEvent } from './types';

const DT = 1 / 60;

function makeSim(seed = 777): GameSim {
  return new GameSim({ seed, autoWaves: false, firstWaveDelay: 999 });
}

function input(overrides: Partial<FrameInput> = {}): FrameInput {
  return {
    move: { x: 0, y: 0 },
    aim: { x: 16, y: 18 },
    primaryHeld: false,
    secondaryHeld: false,
    actions: [],
    ...overrides,
  };
}

function stepFrames(sim: GameSim, frames: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < frames; i += 1) {
    sim.step(DT, input());
    events.push(...sim.drainEvents());
  }
  return events;
}

type Priv = {
  damageEnemy: (
    enemy: unknown,
    amount: number,
    kind: string,
    opts: { heavy: boolean; knockback: number; stun: number; canCrit: boolean },
  ) => boolean;
  spawnWaveKinds: (kinds: string[], wave: number, opts?: { forceElite?: boolean }) => void;
};

function priv(sim: GameSim): Priv {
  return sim as unknown as Priv;
}

function kill(sim: GameSim, enemy: unknown, amount = 9999): SimEvent[] {
  priv(sim).damageEnemy(enemy, amount, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
  return sim.drainEvents();
}

describe('D-22 (A1) — elite affixes content and spawning', () => {
  it('defines exactly six elite affixes with localized name/description keys', () => {
    expect(ELITE_AFFIX_IDS).toHaveLength(6);
    expect(new Set(ELITE_AFFIX_IDS).size).toBe(6);
    for (const id of ELITE_AFFIX_IDS) {
      const def = ELITE_AFFIXES[id];
      expect(def.id).toBe(id);
      expect(def.nameKey).toMatch(/^elite\.affix\./);
      expect(def.descKey).toMatch(/^elite\.affix\./);
    }
    expect(ELITE_TUNING.spawnChance).toBeGreaterThanOrEqual(0.15);
    expect(ELITE_TUNING.spawnChance).toBeLessThanOrEqual(0.25);
  });

  it('spawns an elite with boosted HP/radius and emits both spawn and elite-spawn', () => {
    const sim = makeSim();
    const normal = sim.spawnEnemy('thrall', { x: 12, y: 8 }, 1, 0, false);
    const elite = sim.spawnEnemy('thrall', { x: 12, y: 8 }, 1, 0, true, { elite: true, affix: 'thorns' });
    expect(normal.elite).toBe(false);
    expect(normal.affix).toBeNull();
    expect(elite.elite).toBe(true);
    expect(elite.affix).toBe('thorns');
    expect(elite.maxHp).toBe(Math.round(normal.maxHp * ELITE_TUNING.hpMult));
    expect(elite.radius).toBeGreaterThan(normal.radius);
    const events = sim.drainEvents();
    expect(events.some((e) => e.type === 'spawn' && e.enemyId === elite.id)).toBe(true);
    expect(events.some((e) => e.type === 'elite-spawn' && e.enemyId === elite.id && e.affix === 'thorns')).toBe(true);
  });

  it('forced elite waves promote exactly one enemy and emit elite-spawn', () => {
    const sim = makeSim();
    priv(sim).spawnWaveKinds(['thrall', 'thrall', 'knight'], 2, { forceElite: true });
    expect(sim.enemies).toHaveLength(3);
    const elites = sim.enemies.filter((e) => e.elite);
    expect(elites).toHaveLength(1);
    expect(elites[0]!.kind).toBe('knight');
    expect(elites[0]!.affix).not.toBeNull();
    const events = sim.drainEvents();
    expect(events.filter((e) => e.type === 'elite-spawn')).toHaveLength(1);
  });
});

describe('D-22 (A1) — elite affix mechanics', () => {
  it('thorns reflects direct hits but ignores damage-over-time ticks', () => {
    const sim = makeSim();
    const elite = sim.spawnEnemy('thrall', { x: 17, y: 13 }, 1, 0, true, { elite: true, affix: 'thorns' });
    elite.state = 'stunned';
    elite.stateTimer = 999;
    const before = sim.player.hp;
    priv(sim).damageEnemy(elite, 10, 'burn', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    expect(sim.player.hp).toBe(before);
    const events = priv(sim).damageEnemy(elite, 10, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false })
      ? sim.drainEvents()
      : sim.drainEvents();
    expect(sim.player.hp).toBeLessThan(before);
    expect(events.some((e) => e.type === 'hit-player')).toBe(true);
    // Cooldown prevents every multi-hit tick from reflecting immediately.
    const afterFirst = sim.player.hp;
    priv(sim).damageEnemy(elite, 10, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    expect(sim.player.hp).toBe(afterFirst);
  });

  it('wardOrbit reduces incoming damage by the configured fraction', () => {
    const sim = makeSim();
    const normal = sim.spawnEnemy('thrall', { x: 12, y: 8 }, 1, 0, false);
    const warded = sim.spawnEnemy('thrall', { x: 12, y: 8 }, 1, 0, false, { elite: true, affix: 'wardOrbit' });
    priv(sim).damageEnemy(normal, 100, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    priv(sim).damageEnemy(warded, 100, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    const events = sim.drainEvents().filter(
      (e): e is Extract<SimEvent, { type: 'hit-enemy' }> => e.type === 'hit-enemy',
    );
    const normalHit = events.find((e) => e.enemyId === normal.id)!;
    const eliteHit = events.find((e) => e.enemyId === warded.id)!;
    expect(eliteHit.amount).toBe(Math.round(normalHit.amount * (1 - ELITE_TUNING.wardDamageReduction)));
  });

  it('volatile explodes on death and damages a nearby hero', () => {
    const sim = makeSim();
    const elite = sim.spawnEnemy('thrall', { x: sim.player.pos.x + 0.6, y: sim.player.pos.y }, 1, 0, false, {
      elite: true,
      affix: 'volatile',
    });
    const before = sim.player.hp;
    const events = kill(sim, elite);
    expect(events.some((e) => e.type === 'elite-burst' && e.affix === 'volatile')).toBe(true);
    expect(sim.player.hp).toBeLessThan(before);
  });

  it('gloamPool telegraphs and then ticks damage while the hero stands inside', () => {
    const sim = makeSim();
    const elite = sim.spawnEnemy('thrall', { x: 17, y: 13 }, 1, 0, false, {
      elite: true,
      affix: 'gloamPool',
    });
    elite.state = 'stunned';
    elite.stateTimer = 999;
    const events = stepFrames(sim, Math.ceil(2.6 / DT));
    expect(events.some((e) => e.type === 'elite-pool')).toBe(true);
    expect(sim.eliteHazards.length).toBe(1);
    const before = sim.player.hp;
    stepFrames(sim, Math.ceil((ELITE_TUNING.poolWarn + ELITE_TUNING.poolTickInterval + 0.1) / DT));
    expect(sim.player.hp).toBeLessThan(before);
  });

  it('summon calls thralls near the elite', () => {
    const sim = makeSim();
    const elite = sim.spawnEnemy('knight', { x: 10, y: 8 }, 2, 0, false, { elite: true, affix: 'summon' });
    elite.state = 'stunned';
    elite.stateTimer = 999;
    const events = stepFrames(sim, Math.ceil(2.6 / DT));
    expect(sim.enemies.length).toBeGreaterThanOrEqual(1 + ELITE_TUNING.summonCount);
    expect(sim.enemies.filter((e) => e.kind === 'thrall').length).toBeGreaterThanOrEqual(
      ELITE_TUNING.summonCount,
    );
    expect(events.some((e) => e.type === 'elite-cast' && e.affix === 'summon')).toBe(true);
  });

  it('frenzy triggers at half HP', () => {
    const sim = makeSim();
    const elite = sim.spawnEnemy('knight', { x: 12, y: 8 }, 1, 0, false, { elite: true, affix: 'frenzy' });
    elite.state = 'stunned';
    elite.stateTimer = 999;
    priv(sim).damageEnemy(elite, Math.ceil(elite.maxHp * 0.55), 'basic', {
      heavy: false,
      knockback: 0,
      stun: 0,
      canCrit: false,
    });
    const events = stepFrames(sim, 3);
    expect(elite.affixTriggered).toBe(true);
    expect(events.some((e) => e.type === 'elite-cast' && e.affix === 'frenzy')).toBe(true);
  });

  it('elite kills guarantee a rare-or-better item plus extra materials and boosted XP', () => {
    const sim = makeSim();
    const elite = sim.spawnEnemy('thrall', { x: 12, y: 8 }, 1, 0, false, { elite: true, affix: 'frenzy' });
    const events = kill(sim, elite);
    const items = sim.loot.filter((l) => l.kind === 'item');
    const materials = sim.loot.filter((l) => l.kind === 'material');
    expect(items).toHaveLength(1);
    if (items[0]!.kind === 'item') {
      expect(['rare', 'legendary']).toContain(items[0]!.item.rarity);
    }
    expect(materials.length).toBeGreaterThanOrEqual(2);
    const xp = events.find((e) => e.type === 'xp-gain');
    expect(xp && xp.type === 'xp-gain' ? xp.amount : 0).toBeGreaterThan(26);
  });
});

describe('D-22 (A3) — Ember Streak', () => {
  it('rewards 5 / 10 / 15 streaks and resets after the 2.5 s window', () => {
    expect(emberStreakReward(4)).toBeNull();
    expect(emberStreakReward(5)).toBe('heal');
    expect(emberStreakReward(10)).toBe('resource');
    expect(emberStreakReward(15)).toBe('gold');
    expect(emberStreakReward(30)).toBe('gold');

    const sim = makeSim();
    sim.player.hp = 50;
    let lastEvents: SimEvent[] = [];
    for (let i = 1; i <= 15; i += 1) {
      const enemy = sim.spawnEnemy('thrall', { x: 12, y: 8 }, 1, 0, false);
      priv(sim).damageEnemy(enemy, 9999, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
      lastEvents = sim.drainEvents();
      if (i === 5) {
        expect(sim.emberStreak).toBe(5);
        expect(sim.player.hp).toBeGreaterThan(50);
        expect(lastEvents.some((e) => e.type === 'ember-streak' && e.reward === 'heal')).toBe(true);
      }
      if (i === 10) {
        expect(sim.emberStreak).toBe(10);
        expect(lastEvents.some((e) => e.type === 'ember-streak' && e.reward === 'resource')).toBe(true);
      }
    }
    expect(sim.emberStreak).toBe(15);
    expect(sim.emberStreakBest).toBe(15);
    expect(lastEvents.some((e) => e.type === 'ember-streak' && e.reward === 'gold')).toBe(true);
    expect(sim.loot.some((l) => l.kind === 'gold' && l.amount === EMBER_STREAK.goldAmount)).toBe(true);

    stepFrames(sim, Math.ceil((EMBER_STREAK.window + 0.1) / DT));
    expect(sim.emberStreak).toBe(0);
    expect(sim.emberStreakTimer).toBe(0);
  });
});

describe('D-22 (A4) — chapter weather data', () => {
  it('maps all four chapters to distinct weather kinds and leaves other zones clear', () => {
    expect(WEATHER_KINDS).toHaveLength(4);
    expect(weatherForZone('ch1-a')?.id).toBe('pineMist');
    expect(weatherForZone('ch2-boss')?.id).toBe('rain');
    expect(weatherForZone('ch3-b')?.id).toBe('emberHaze');
    expect(weatherForZone('ch4-boss')?.id).toBe('ashEclipse');
    expect(weatherForZone('proving')).toBeNull();
    expect(weatherForZone('hub')).toBeNull();
    expect(new Set(Object.values(WEATHER_BY_CHAPTER).map((w) => w.id)).size).toBe(4);
    for (const def of Object.values(WEATHER_BY_CHAPTER)) {
      expect(def.primaryCount).toBeGreaterThan(0);
      expect(def.secondaryCount).toBeGreaterThan(0);
      expect(def.colors.length).toBeGreaterThan(0);
      expect(def.tintAlpha).toBeGreaterThan(0);
      expect(def.tintAlpha).toBeLessThanOrEqual(0.12);
    }
  });
});
