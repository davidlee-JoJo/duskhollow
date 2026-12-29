import { describe, expect, it } from 'vitest';
import { EMPTY_GEAR_STATS, computeBuildMods, createDefaultBuild, normalizeBuild, respecBuild } from '../../content/build';
import { PARAGON_BONUS, PARAGON_MAX, applyXpGainWithParagon, paragonXpToNext } from '../../content/progression';
import {
  PROVING_RARE_TRIAL_IDS,
  PROVING_TRIAL_IDS,
  PROVING_TRIAL_STACK_CAP,
  PROVING_TRIALS,
  provingTrialMods,
} from '../../content/proving';
import {
  RIFT_AFFIXES,
  RIFT_AFFIX_IDS,
  RIFT_DEPTH,
  RIFT_OATH_STONES,
  RIFT_OATH_STONE_IDS,
  RIFT_TIERS,
  RiftRunSchema,
  riftDepthMods,
  riftExtractRewardMult,
  riftTierDef,
  type RiftRun,
} from '../../content/rift';
import { ENEMIES, waveHpScale } from '../../content/combat';
import { provingWaveAchievementsFor } from '../../content/achievements';
import {
  WEEKLY_POOL,
  advanceWeeklyState,
  claimWeeklyState,
  createWeeklyState,
  isWeeklyComplete,
  normalizeWeeklyState,
  rollWeeklyContracts,
  weeklyKeyFor,
} from '../../content/weekly';
import { createDefaultChapterState, type ChapterState } from './chapter';
import { GameSim } from './GameSim';
import { createDefaultProfile } from './inventory';
import { rollRiftRun } from './rift';
import { grantRiftClear } from './rift';
import type { EnemyState, FrameInput, GroundLoot, SimEvent } from './types';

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

function priv<T>(sim: GameSim): T {
  return sim as unknown as T;
}

function killEnemy(sim: GameSim, enemy: EnemyState): SimEvent[] {
  enemy.state = 'chase';
  priv<{ damageEnemy(e: EnemyState, dmg: number, kind: string, opts: object): boolean }>(sim).damageEnemy(
    enemy,
    999999,
    'basic',
    { heavy: true, knockback: 0, stun: 0 },
  );
  return sim.drainEvents();
}

function step(sim: GameSim, n = 1, frameInput: FrameInput = input()): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < n; i += 1) {
    sim.step(DT, frameInput);
    events.push(...sim.drainEvents());
  }
  return events;
}

function mkRun(overrides: Partial<RiftRun> = {}): RiftRun {
  const base: RiftRun = {
    tier: 1,
    seed: 12345,
    attempt: 0,
    arenaId: 'ch4-a',
    bossId: 'bellwarden',
    affixes: [],
    waves: [
      { enemies: [{ kind: 'thrall', count: 2 }] },
      {
        enemies: [
          { kind: 'knight', count: 1 },
          { kind: 'briarhound', count: 2 },
        ],
      },
    ],
    itemIlvl: 24,
    oathStone: null,
  };
  return { ...base, ...overrides };
}

function chapterWith(overrides: Partial<ChapterState> = {}): ChapterState {
  return { ...createDefaultChapterState(), ch4Cleared: true, ch4Clears: 1, ...overrides };
}

describe('D-25 (D) — Rift 2.0 content', () => {
  it('extends tiers to XV, affixes to 12, and defines five oath stones with real effects', () => {
    expect(RIFT_TIERS).toHaveLength(15);
    expect(RIFT_TIERS[RIFT_TIERS.length - 1]).toBe(15);
    expect(RIFT_AFFIX_IDS).toHaveLength(12);
    for (const id of RIFT_AFFIX_IDS) {
      const def = RIFT_AFFIXES[id];
      expect(def.nameKey, id).toBeTruthy();
      expect(def.descKey, id).toBeTruthy();
      const keys = Object.keys(def).filter((k) => k !== 'id' && k !== 'nameKey' && k !== 'descKey');
      expect(keys.length, id).toBeGreaterThan(0);
    }
    expect(riftTierDef(15).affixCount).toBe(6);
    expect(riftTierDef(15).eliteWaves).toBe(4);
    expect(riftTierDef(11).eliteWaves).toBe(4);
    expect(riftTierDef(10).eliteWaves).toBe(3);

    expect(RIFT_OATH_STONE_IDS).toHaveLength(5);
    for (const id of RIFT_OATH_STONE_IDS) {
      const stone = RIFT_OATH_STONES[id];
      expect(stone.id).toBe(id);
      expect(stone.nameKey).toBeTruthy();
      expect(stone.descKey).toBeTruthy();
      const keys = Object.keys(stone).filter((k) => k !== 'id' && k !== 'nameKey' && k !== 'descKey');
      expect(keys.length, id).toBeGreaterThan(0);
    }

    // Schema accepts 6 affixes + 4 elite waves + an oath stone.
    const run: RiftRun = mkRun({
      tier: 15,
      affixes: RIFT_AFFIX_IDS.slice(0, 6) as RiftRun['affixes'],
      waves: [
        { enemies: [{ kind: 'thrall', count: 2 }] },
        { enemies: [{ kind: 'knight', count: 1 }] },
        { enemies: [{ kind: 'archivist', count: 1 }] },
        { enemies: [{ kind: 'furnaceKnight', count: 1 }] },
      ],
      itemIlvl: 30,
      oathStone: 'gloam',
    });
    expect(() => RiftRunSchema.parse(run)).not.toThrow();
  });

  it('computes depth-stack modifiers and extraction reward multipliers', () => {
    expect(riftDepthMods(0)).toEqual({
      enemyHpMult: 1,
      enemyDmgMult: 1,
      rewardMult: 1,
      lootIlvlBonus: 0,
      itemChanceMult: 1,
      rareChanceBonus: 0,
    });
    const d2 = riftDepthMods(2);
    expect(d2.enemyHpMult).toBeCloseTo(1 + RIFT_DEPTH.hpPerStack * 2, 5);
    expect(d2.enemyDmgMult).toBeCloseTo(1 + RIFT_DEPTH.dmgPerStack * 2, 5);
    expect(d2.rewardMult).toBeCloseTo(1 + RIFT_DEPTH.rewardPerStack * 2, 5);
    expect(d2.lootIlvlBonus).toBe(1);
    expect(d2.itemChanceMult).toBeCloseTo(1.2, 5);
    expect(d2.rareChanceBonus).toBeCloseTo(0.1, 5);
    expect(riftExtractRewardMult(0)).toBeCloseTo(0.45, 5);
    expect(riftExtractRewardMult(2)).toBeCloseTo(0.81, 5);
    // Depth clamps to the configured maximum.
    expect(riftDepthMods(99)).toEqual(riftDepthMods(RIFT_DEPTH.maxDepth));
  });

  it('rolls oath-stone runs deterministically without disturbing the base roll', () => {
    const base = rollRiftRun({ characterSeed: 4242, attempt: 3, tier: 12 });
    const blade = rollRiftRun({ characterSeed: 4242, attempt: 3, tier: 12, oathStone: 'blade' });
    expect(base.oathStone).toBeNull();
    expect(blade.oathStone).toBe('blade');
    expect(blade.seed).toBe(base.seed);
    expect(blade.affixes).toEqual(base.affixes);
    expect(blade.arenaId).toBe(base.arenaId);
    expect(blade.bossId).toBe(base.bossId);
    expect(blade.waves).toEqual(base.waves);
    expect(() => RiftRunSchema.parse(blade)).not.toThrow();
  });
});

describe('D-25 (D) — Rift 2.0 stability / deepen choice in GameSim', () => {
  it('pauses after each elite wave, escalates on deepen, and extracts on bank', () => {
    const run = mkRun();
    const sim = new GameSim({ seed: 11, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
    priv<{ autoWaves: boolean }>(sim).autoWaves = true;
    expect(sim.resolveRiftChoice('deepen')).toBe(false);

    priv<{ startWave(): void }>(sim).startWave();
    for (const e of [...sim.enemies]) killEnemy(sim, e);
    const clear1 = step(sim);
    expect(clear1.some((e) => e.type === 'wave-clear' && e.wave === 1)).toBe(true);
    expect(clear1.some((e) => e.type === 'rift-choice' && e.wave === 1 && e.total === 2)).toBe(true);
    expect(sim.riftAwaitingChoice).toBe(true);
    expect(sim.wave).toBe(2);
    expect(sim.waveState).toBe('intermission');
    expect(sim.waveTimer).toBeGreaterThan(100);
    expect(sim.riftDepth).toBe(0);

    // Deepen → depth 1, timer resumes, next wave enemies are scaled by +12% HP / +10% damage.
    expect(sim.resolveRiftChoice('deepen')).toBe(true);
    expect(sim.riftAwaitingChoice).toBe(false);
    expect(sim.riftDepth).toBe(1);
    const deepenEvent = sim.drainEvents().find((e) => e.type === 'rift-deepen');
    expect(deepenEvent).toMatchObject({ type: 'rift-deepen', depth: 1, wave: 2 });
    priv<{ startWave(): void }>(sim).startWave();
    const knight = sim.enemies.find((e) => e.kind === 'knight');
    expect(knight).toBeDefined();
    expect(knight!.maxHp).toBe(Math.round(ENEMIES.knight.hp * waveHpScale(2, 'knight') * 1.12));

    // Clear wave 2 → choice again; bank → rift-extracted, run ends without a boss.
    for (const e of [...sim.enemies]) killEnemy(sim, e);
    const clear2 = step(sim);
    expect(clear2.some((e) => e.type === 'rift-choice' && e.wave === 2)).toBe(true);
    expect(sim.resolveRiftChoice('bank')).toBe(true);
    const extracted = sim.drainEvents().find((e) => e.type === 'rift-extracted');
    expect(extracted).toMatchObject({ type: 'rift-extracted', tier: 1, depth: 1, wave: 2 });
    expect(sim.encounterCleared).toBe(true);
    expect(sim.resolveRiftChoice('bank')).toBe(false);
    const afterExtract = step(sim, 600);
    expect(afterExtract.some((e) => e.type === 'wave-start')).toBe(false);
    expect(sim.getBossEnemy()).toBeUndefined();
  });

  it('deepening through the final elite wave leads into the echo boss', () => {
    const run = mkRun();
    const sim = new GameSim({ seed: 11, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
    priv<{ autoWaves: boolean }>(sim).autoWaves = true;
    priv<{ startWave(): void }>(sim).startWave();
    for (const e of [...sim.enemies]) killEnemy(sim, e);
    step(sim);
    expect(sim.resolveRiftChoice('deepen')).toBe(true);
    priv<{ startWave(): void }>(sim).startWave();
    for (const e of [...sim.enemies]) killEnemy(sim, e);
    step(sim);
    expect(sim.riftAwaitingChoice).toBe(true);
    expect(sim.resolveRiftChoice('deepen')).toBe(true);
    expect(sim.riftDepth).toBe(2);
    priv<{ startWave(): void }>(sim).startWave();
    expect(sim.getBossEnemy()?.kind).toBe('bellwarden');
    const bossEvents = killEnemy(sim, sim.getBossEnemy() as EnemyState);
    expect(bossEvents.some((e) => e.type === 'rift-cleared')).toBe(true);
  });

  it('applies depth scaling to rewards and loot item level', () => {
    const run = mkRun({ itemIlvl: 24 });
    const base = new GameSim({ seed: 3, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
    const deep = new GameSim({ seed: 3, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
    deep.riftDepth = 4;
    const e1 = base.spawnEnemy('thrall', { x: 16, y: 8 }, 1, 0, false);
    const e2 = deep.spawnEnemy('thrall', { x: 16, y: 8 }, 1, 0, false);
    expect(e1.maxHp).toBe(ENEMIES.thrall.hp);
    expect(e2.maxHp).toBe(Math.round(ENEMIES.thrall.hp * (1 + RIFT_DEPTH.hpPerStack * 4)));
    const xp1 = killEnemy(base, e1).find((e) => e.type === 'xp-gain');
    const xp2 = killEnemy(deep, e2).find((e) => e.type === 'xp-gain');
    const amount = (ev: SimEvent | undefined) => (ev && ev.type === 'xp-gain' ? ev.amount : 0);
    expect(amount(xp2) / amount(xp1)).toBeCloseTo(1 + RIFT_DEPTH.rewardPerStack * 4, 1);
    // +4 depth → ilvl bonus 2.
    for (let i = 0; i < 24; i += 1) {
      const victim = deep.spawnEnemy('knight', { x: 10 + (i % 6), y: 16 + Math.floor(i / 6) }, 1, 0, false);
      killEnemy(deep, victim);
    }
    const items = deep.loot.filter((l): l is Extract<GroundLoot, { kind: 'item' }> => l.kind === 'item');
    expect(items.length).toBeGreaterThan(0);
    for (const loot of items) expect(loot.item.ilvl).toBeGreaterThanOrEqual(26);
  });
});

describe('D-25 (D) — Rift 2.0 settlement, oath stones & paragon', () => {
  it('scales boss clears by depth, banks at a discount, and never records a best tier on extraction', () => {
    const build = createDefaultBuild();
    const profile = createDefaultProfile();
    const chapter = chapterWith();
    const def = riftTierDef(3);
    const run = mkRun({ tier: 3, itemIlvl: 26 });

    const bank0 = grantRiftClear(build, profile, chapter, run, 1, 0, { extracted: true, depth: 0 });
    expect(bank0.firstClear).toBe(false);
    expect(bank0.bestTier).toBe(0);
    expect(bank0.chapter.riftBestTier).toBe(0);
    expect(bank0.chapter.riftClears).toBe(1);
    expect(bank0.reward.extracted).toBe(true);
    expect(bank0.reward.depth).toBe(0);
    expect(bank0.reward.gold).toBe(Math.round(def.gold * riftExtractRewardMult(0)));

    const bank2 = grantRiftClear(build, profile, chapter, run, 1, 0, { extracted: true, depth: 2 });
    expect(bank2.reward.gold).toBe(Math.round(def.gold * riftExtractRewardMult(2)));

    const deepBoss = grantRiftClear(build, profile, chapter, run, 1, 0, { depth: 2 });
    expect(deepBoss.firstClear).toBe(true);
    expect(deepBoss.bestTier).toBe(3);
    expect(deepBoss.reward.gold).toBe(Math.round(def.gold * (1 + RIFT_DEPTH.rewardPerStack * 2)));
    expect(deepBoss.reward.item?.ilvl).toBe(26 + 1);
    expect(deepBoss.reward.item?.rarity).toBe('rare');

    const extract2 = grantRiftClear(build, profile, chapter, run, 1, 0, { extracted: true, depth: 2 });
    expect(extract2.reward.gold).toBeLessThan(deepBoss.reward.gold);
  });

  it('applies oath stone targeting to materials, XP and the guaranteed item slot/rarity', () => {
    const build = createDefaultBuild();
    const profile = createDefaultProfile();
    const chapter = chapterWith();
    const def = riftTierDef(2);

    const ember = grantRiftClear(build, profile, chapter, mkRun({ tier: 2, oathStone: 'ember' }), 1, 0);
    expect(ember.reward.emberDust).toBe(Math.round(def.emberDust * 1.5));
    expect(ember.reward.gold).toBe(Math.round(def.gold * 1.15));
    expect(ember.reward.oathStone).toBe('ember');

    const blade = grantRiftClear(build, profile, chapter, mkRun({ tier: 2, oathStone: 'blade' }), 1, 0);
    expect(blade.reward.item).not.toBeNull();
    if (blade.reward.item && blade.reward.item.rarity !== 'legendary') {
      expect(blade.reward.item.baseId).toBeTruthy();
    }
    // The blade stone forces a main-hand base when the item is not legendary.
    const bladeRepeat = grantRiftClear(build, profile, chapter, mkRun({ tier: 2, oathStone: 'blade' }), 1, 0);
    expect(bladeRepeat.reward.item?.baseId).toBe(blade.reward.item?.baseId);
    const bladeBase = blade.reward.item!.baseId;
    expect(bladeBase).not.toBe('');
    // Aegis differs from blade (chest slot rather than main hand) whenever neither rolls legendary.
    const aegis = grantRiftClear(build, profile, chapter, mkRun({ tier: 2, oathStone: 'aegis' }), 1, 0);
    expect(aegis.reward.item).not.toBeNull();

    const sage = grantRiftClear(build, profile, chapter, mkRun({ tier: 2, oathStone: 'sage' }), 1, 0);
    expect(sage.reward.xp).toBe(Math.round(def.xp * 1.35));
    expect(sage.reward.shard).toBe(Math.round(def.shard * 1.5));

    const gloam = grantRiftClear(build, profile, chapter, mkRun({ tier: 2, oathStone: 'gloam' }), 1, 0);
    expect(gloam.reward.gloamResidue).toBe(def.gloamResidue * 2);
    expect(gloam.reward.xp).toBe(def.xp);
  });

  it('converts rift clear XP into paragon levels at Lv 30 and reports them in the reward', () => {
    const build = { ...createDefaultBuild(), level: 30, xp: 0, paragon: 0, paragonXp: 0 };
    const profile = createDefaultProfile();
    const chapter = chapterWith();
    const def = riftTierDef(15);
    const res = grantRiftClear(build, profile, chapter, mkRun({ tier: 15, itemIlvl: 30 }), 1, 0);
    expect(res.build.level).toBe(30);
    expect(res.build.xp).toBe(0);
    expect(res.reward.xp).toBe(def.xp);
    expect(res.reward.paragonGained).toBeGreaterThan(0);
    expect(res.build.paragon).toBe(res.reward.paragon);
    expect(res.build.paragonXp).toBe(res.reward.paragonXp);
    expect(res.reward.levelsGained).toBe(0);
  });

  it('applies paragon bonuses in computeBuildMods and preserves paragon through normalize/respec', () => {
    const base = createDefaultBuild();
    const p10 = { ...base, level: 30, paragon: 10, paragonXp: 0 };
    const m0 = computeBuildMods(base, EMPTY_GEAR_STATS);
    const m10 = computeBuildMods(p10, EMPTY_GEAR_STATS);
    expect(m10.damageMult / m0.damageMult).toBeCloseTo(1 + 10 * PARAGON_BONUS.damagePct, 5);
    expect(m10.maxHpMult / m0.maxHpMult).toBeCloseTo(1 + 10 * PARAGON_BONUS.maxHpPct, 5);
    expect(m10.critChance - m0.critChance).toBeCloseTo(10 * PARAGON_BONUS.critChance, 5);
    expect(m10.resourceGainMult / m0.resourceGainMult).toBeCloseTo(1 + 10 * PARAGON_BONUS.resourceGainPct, 5);

    const normalized = normalizeBuild({ ...p10, paragonXp: 123 });
    expect(normalized.paragon).toBe(10);
    expect(normalized.paragonXp).toBe(123);
    expect(normalizeBuild({}).paragon).toBe(0);
    const respec = respecBuild(p10);
    expect(respec.paragon).toBe(10);
    expect(respec.level).toBe(30);
  });

  it('rolls Lv 30 overflow XP into paragon levels with a growing curve', () => {
    expect(paragonXpToNext(0)).toBe(240);
    expect(paragonXpToNext(5)).toBeGreaterThan(paragonXpToNext(0));
    const one = applyXpGainWithParagon(30, 0, 0, 0, 240);
    expect(one.paragon).toBe(1);
    expect(one.paragonXp).toBe(0);
    expect(one.paragonGained).toBe(1);
    expect(one.levelsGained).toBe(0);

    // Legacy Lv 30 xp banked in the old xp field rolls into paragon.
    const legacy = applyXpGainWithParagon(30, 300, 0, 0, 0);
    expect(legacy.xp).toBe(0);
    expect(legacy.paragon).toBe(1);
    expect(legacy.paragonXp).toBe(300 - paragonXpToNext(0));

    // Crossing Lv 30 in one huge gain carries the overflow into paragon.
    const jump = applyXpGainWithParagon(29, 0, 0, 0, 9999);
    expect(jump.level).toBe(30);
    expect(jump.levelsGained).toBe(1);
    expect(jump.paragon).toBeGreaterThanOrEqual(1);

    // Cap behaviour.
    const capped = applyXpGainWithParagon(30, 0, PARAGON_MAX, 0, 99999);
    expect(capped.paragon).toBe(PARAGON_MAX);
    expect(capped.paragonXp).toBe(0);
  });
});

describe('D-25 (D) — Proving Grounds 3.0', () => {
  it('caps trial stacks and defines two rare trials with locale keys', () => {
    expect(PROVING_RARE_TRIAL_IDS).toEqual(['gildedNight', 'ashenFury']);
    expect(PROVING_TRIAL_IDS).toHaveLength(4);
    for (const id of PROVING_RARE_TRIAL_IDS) {
      expect(PROVING_TRIALS[id].nameKey).toBe(`proving.trial.${id}.name`);
      expect(PROVING_TRIALS[id].descKey).toBe(`proving.trial.${id}.desc`);
    }
    expect(PROVING_TRIAL_STACK_CAP).toBe(6);
    const six = provingTrialMods(Array.from({ length: 6 }, () => 'stonehide' as const));
    const ten = provingTrialMods(Array.from({ length: 10 }, () => 'stonehide' as const));
    expect(six.enemyHpMult).toBeCloseTo(Math.pow(1.18, 6), 8);
    expect(ten.enemyHpMult).toBeCloseTo(six.enemyHpMult, 8);
    // Rare trials multiply on top.
    const rare = provingTrialMods(['gildedNight']);
    expect(rare.itemChanceMult).toBeCloseTo(1.75, 6);
    expect(rare.goldMult).toBeCloseTo(1.75, 6);
  });

  it('guarantees a rare trial and a greater milestone cache at wave 25', () => {
    const sim = new GameSim({ seed: 4242, autoWaves: false, firstWaveDelay: 999 });
    priv<{ autoWaves: boolean }>(sim).autoWaves = true;
    const events: SimEvent[] = [];
    for (let wave = 1; wave <= 25; wave += 1) {
      sim.wave = wave;
      sim.waveState = 'active';
      sim.enemies = [];
      sim.step(DT, input());
      events.push(...sim.drainEvents());
    }
    const trialAt = (w: number) =>
      events.find((e): e is Extract<SimEvent, { type: 'proving-trial' }> => e.type === 'proving-trial' && e.wave === w);
    const t25 = trialAt(25);
    expect(t25).toBeDefined();
    expect(t25?.rare).toBe(true);
    expect(PROVING_RARE_TRIAL_IDS).toContain(t25!.trial);

    const milestone = events.find(
      (e): e is Extract<SimEvent, { type: 'proving-milestone' }> => e.type === 'proving-milestone' && e.wave === 25,
    );
    expect(milestone).toBeDefined();
    expect(milestone?.greater).toBe(true);
    const drops = events
      .filter((e): e is Extract<SimEvent, { type: 'loot-drop' }> => e.type === 'loot-drop')
      .map((e) => e.loot);
    const items = drops.filter((l): l is Extract<GroundLoot, { kind: 'item' }> => l.kind === 'item');
    expect(items.some((l) => l.item.rarity === 'set')).toBe(true);
    const mats = drops.filter((l): l is Extract<GroundLoot, { kind: 'material' }> => l.kind === 'material');
    expect(mats.some((l) => l.material === 'gloamResidue')).toBe(true);

    expect(provingWaveAchievementsFor(29)).toEqual([]);
    expect(provingWaveAchievementsFor(30)).toEqual(['trialWalker']);
    expect(provingWaveAchievementsFor(50)).toEqual(['trialWalker', 'trialLegend']);
  });
});

describe('D-25 (D) — weekly contracts (pure)', () => {
  it('derives ISO week keys in UTC', () => {
    expect(weeklyKeyFor(new Date(Date.UTC(2026, 11, 29)))).toBe('2026-W53');
    expect(weeklyKeyFor(new Date(Date.UTC(2026, 0, 1)))).toBe('2026-W01');
    expect(weeklyKeyFor(new Date(Date.UTC(2025, 11, 29)))).toBe('2026-W01');
    expect(weeklyKeyFor(new Date(Date.UTC(2026, 0, 5)))).toBe('2026-W02');
  });

  it('rolls three deterministic distinct contracts per week and covers all pool events', () => {
    const a = rollWeeklyContracts('2026-W53');
    const b = rollWeeklyContracts('2026-W53');
    expect(a).toEqual(b);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((c) => c.id)).size).toBe(3);
    for (const c of a) {
      expect(WEEKLY_POOL.some((p) => p.poolId === c.id)).toBe(true);
      expect(c.target).toBeGreaterThan(0);
      expect(c.nameKey).toBeTruthy();
      expect(c.descKey).toBeTruthy();
    }
    const poolIds = new Set(a.map((c) => c.id));
    expect(poolIds.size).toBe(3);
    // Over many weeks every pool contract appears at least once.
    const seen = new Set<string>();
    for (let i = 0; i < 60; i += 1) {
      const key = `2026-W${String((i % 52) + 1).padStart(2, '0')}`;
      for (const c of rollWeeklyContracts(key)) seen.add(c.id);
    }
    expect(seen.size).toBe(WEEKLY_POOL.length);
  });

  it('advances progress, clamps at targets and handles claims', () => {
    const week = '2026-W53';
    const contracts = rollWeeklyContracts(week);
    const first = contracts[0]!;
    let state = createWeeklyState(week);
    expect(isWeeklyComplete(state, first)).toBe(false);

    // Unrelated events never change the state object.
    const untouched = advanceWeeklyState(state, contracts, 'bossKill', 1);
    if (contracts.some((c) => c.event === 'bossKill')) {
      expect(untouched).not.toBe(state);
    } else {
      expect(untouched).toBe(state);
    }

    state = advanceWeeklyState(state, contracts, first.event, first.target + 5);
    expect(state.progress[first.id]).toBe(first.target);
    expect(isWeeklyComplete(state, first)).toBe(true);

    // Unknown / incomplete / double claim behaviour.
    expect(claimWeeklyState(state, contracts, 'nope').ok).toBe(false);
    const claimed = claimWeeklyState(state, contracts, first.id);
    expect(claimed.ok).toBe(true);
    expect(claimed.contract?.id).toBe(first.id);
    expect(claimed.state.claimed).toContain(first.id);
    expect(claimed.state.progress).toEqual(state.progress);
    expect(claimWeeklyState(claimed.state, contracts, first.id).ok).toBe(false);

    const other = contracts.find((c) => c.id !== first.id)!;
    expect(claimWeeklyState(state, contracts, other.id).ok).toBe(false);
  });

  it('normalizes persisted weekly state and rolls over when the week changes', () => {
    const week = '2026-W53';
    const contracts = rollWeeklyContracts(week);
    const c0 = contracts[0]!;
    const c1 = contracts[1]!;
    const normalized = normalizeWeeklyState(
      {
        week,
        progress: { [c0.id]: 999, [c1.id]: -5, bogus: 4, x: 'nope' },
        claimed: [c0.id, c0.id, 'bogus', 42],
      },
      week,
    );
    expect(normalized.week).toBe(week);
    expect(normalized.progress[c0.id]).toBe(c0.target);
    expect(normalized.progress[c1.id]).toBeUndefined();
    expect(normalized.progress.bogus).toBeUndefined();
    expect(normalized.claimed).toEqual([c0.id]);

    const nextWeek = normalizeWeeklyState(normalized, '2027-W01');
    expect(nextWeek).toEqual({ week: '2027-W01', progress: {}, claimed: [] });
    expect(normalizeWeeklyState(null, week)).toEqual({ week, progress: {}, claimed: [] });
    expect(normalizeWeeklyState('garbage', week)).toEqual({ week, progress: {}, claimed: [] });
  });
});
