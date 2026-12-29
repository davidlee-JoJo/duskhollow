import { describe, expect, it } from 'vitest';
import { createDefaultBuild } from '../../content/build';
import { ENEMIES, PLAYER } from '../../content/combat';
import { CYCLE_MAX, cycleDef } from '../../content/difficulty';
import {
  RIFT_AFFIXES,
  RIFT_AFFIX_IDS,
  RIFT_ARENAS,
  RIFT_BOSS_ECHOES,
  RIFT_ELITE_POOL,
  RIFT_SUPPORT_POOL,
  RIFT_TIERS,
  RiftRunSchema,
  clampRiftTier,
  riftTierDef,
  riftTierRoman,
  type RiftRun,
} from '../../content/rift';
import { SAVE_VERSION, makeSaveData, migrateSave } from '../save/saveStore';
import {
  ARENA_RIFT_ECLIPSE,
  ARENA_RIFT_FORGE,
  ARENA_RIFT_TIDE,
  ARENA_RIFT_VOID,
  arenaForZone,
  collides,
} from './arena';
import {
  canReoath,
  createDefaultChapterState,
  normalizeChapterState,
  reoathChapter,
  type ChapterState,
} from './chapter';
import { GameSim } from './GameSim';
import { createDefaultHubState } from './hub';
import { addItemAuto, createDefaultProfile } from './inventory';
import { generateItem, type ItemInstance } from './items';
import { Rng, dist } from './math';
import {
  grantRiftClear,
  isRiftTierCleared,
  isRiftTierUnlocked,
  isRiftUnlocked,
  maxUnlockedRiftTier,
  riftModsFor,
  riftSeed,
  riftTotalWaves,
  rollRiftRun,
} from './rift';
import type { EnemyState, FrameInput, SimEvent } from './types';

const DT = 1 / 60;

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

function stepFrames(sim: GameSim, frames: number, frameInput: FrameInput = input()): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < frames; i += 1) {
    sim.step(DT, frameInput);
    events.push(...sim.drainEvents());
  }
  return events;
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

function chapterWith(overrides: Partial<ChapterState> = {}): ChapterState {
  return { ...createDefaultChapterState(), ch4Cleared: true, ch4Clears: 1, ...overrides };
}

function mkRun(overrides: Partial<RiftRun> = {}): RiftRun {
  const base: RiftRun = {
    tier: 1,
    seed: 12345,
    attempt: 0,
    arenaId: 'ch4-a',
    bossId: 'bellwarden',
    affixes: ['bloodless', 'emberdrought', 'fragileOath'],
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
  };
  return { ...base, ...overrides };
}

describe('D-10 — Gloam Rift content, run generation & unlock rules', () => {
  it('defines ten tiers, seven affixes with real effects and validates generated runs', () => {
    expect(RIFT_TIERS).toHaveLength(15);
    expect(clampRiftTier(-4)).toBe(1);
    expect(clampRiftTier(99)).toBe(15);
    expect(clampRiftTier('nope')).toBe(1);
    expect(riftTierRoman(1)).toBe('I');
    expect(riftTierRoman(10)).toBe('X');
    expect(riftTierRoman(15)).toBe('XV');

    const t1 = riftTierDef(1);
    expect(t1).toMatchObject({ tier: 1, enemyHpMult: 1, enemyDmgMult: 1, rewardMult: 1, affixCount: 3, eliteWaves: 2, itemIlvl: 24 });
    expect(riftTierDef(4).affixCount).toBe(4);
    expect(riftTierDef(5).eliteWaves).toBe(3);
    expect(riftTierDef(7).affixCount).toBe(5);
    const t10 = riftTierDef(10);
    expect(t10.tier).toBe(10);
    expect(t10.affixCount).toBe(5);
    expect(t10.eliteWaves).toBe(3);
    expect(t10.itemIlvl).toBe(30);
    const t11 = riftTierDef(11);
    expect(t11.affixCount).toBe(6);
    expect(t11.eliteWaves).toBe(4);
    for (const n of RIFT_TIERS) {
      const def = riftTierDef(n);
      expect(def.itemIlvl).toBeGreaterThanOrEqual(24);
      expect(def.itemIlvl).toBeLessThanOrEqual(30);
      expect(def.affixCount).toBeGreaterThanOrEqual(3);
      expect(def.affixCount).toBeLessThanOrEqual(6);
      expect(def.eliteWaves + 1).toBeGreaterThanOrEqual(3);
      expect(def.eliteWaves + 1).toBeLessThanOrEqual(5);
      if (n > 1) {
        const prev = riftTierDef(n - 1);
        expect(def.enemyHpMult).toBeGreaterThanOrEqual(prev.enemyHpMult);
        expect(def.itemIlvl).toBeGreaterThanOrEqual(prev.itemIlvl);
      }
    }

    expect(RIFT_AFFIX_IDS).toHaveLength(12);
    for (const id of RIFT_AFFIX_IDS) {
      const affix = RIFT_AFFIXES[id];
      expect(affix.nameKey).toBeTruthy();
      expect(affix.descKey).toBeTruthy();
      const keys = Object.keys(affix).filter((k) => k !== 'id' && k !== 'nameKey' && k !== 'descKey');
      expect(keys.length, id).toBeGreaterThan(0);
    }
    // D-15/D-20: thirteen arena modules — nine chapter modules plus four dedicated rift plates.
    expect(RIFT_ARENAS).toEqual([
      'ch1-a',
      'ch1-b',
      'ch2-a',
      'ch2-b',
      'ch3-a',
      'ch3-b',
      'ch4-a',
      'ch4-b',
      'ch4-boss',
      'rift-void',
      'rift-tide',
      'rift-forge',
      'rift-eclipse',
    ]);
    expect(RIFT_BOSS_ECHOES).toEqual(['bellwarden', 'curator', 'regent', 'sovereign']);

    const fresh = riftModsFor(null);
    expect(fresh).toMatchObject({
      enemyHpMult: 1,
      enemyDmgMult: 1,
      enemySpeedMult: 1,
      playerDmgMult: 1,
      playerTakenMult: 1,
      potionHealMult: 1,
      resourceRegenMult: 1,
      killHealPct: 0,
      rewardMult: 1,
      lootIlvlBonus: 0,
    });

    for (const n of [1, 4, 7, 10]) {
      const run = rollRiftRun({ characterSeed: 4242, attempt: 0, tier: n });
      expect(() => RiftRunSchema.parse(run)).not.toThrow();
      const def = riftTierDef(n);
      expect(run.affixes).toHaveLength(def.affixCount);
      expect(new Set(run.affixes).size).toBe(run.affixes.length);
      expect(run.waves).toHaveLength(def.eliteWaves);
      expect(run.itemIlvl).toBe(def.itemIlvl);
      expect(RIFT_ARENAS).toContain(run.arenaId);
      expect(RIFT_BOSS_ECHOES).toContain(run.bossId);
      for (const wave of run.waves) {
        const total = wave.enemies.reduce((sum, group) => sum + group.count, 0);
        expect(total).toBeGreaterThan(0);
        expect(total).toBeLessThanOrEqual(15);
        for (const group of wave.enemies) {
          expect([...RIFT_ELITE_POOL, ...RIFT_SUPPORT_POOL]).toContain(group.kind);
        }
      }
      expect(riftTotalWaves(run)).toBe(run.waves.length + 1);
    }
  });

  it('aggregates the D-11 affixes (Gilded Gloam / Gloam Veil) on top of the tier scaling', () => {
    const gilded = riftModsFor(mkRun({ tier: 1, affixes: ['gildedGloam'] }));
    expect(gilded.enemyHpMult).toBeCloseTo(1.15, 5);
    expect(gilded.rewardMult).toBeCloseTo(1.3, 5);
    expect(gilded.enemyDmgMult).toBeCloseTo(1, 5);

    const veil = riftModsFor(mkRun({ tier: 1, affixes: ['gloamVeil'] }));
    expect(veil.playerTakenMult).toBeCloseTo(0.85, 5);
    expect(veil.enemyHpMult).toBeCloseTo(1.25, 5);
    expect(veil.rewardMult).toBeCloseTo(1, 5);

    // Both stack multiplicatively with each other and with the tier multiplier.
    const combo = riftModsFor(mkRun({ tier: 3, affixes: ['gildedGloam', 'gloamVeil'] }));
    expect(combo.enemyHpMult).toBeCloseTo(1.4 * 1.15 * 1.25, 5);
    expect(combo.rewardMult).toBeCloseTo(1.28 * 1.3, 5);
    expect(combo.playerTakenMult).toBeCloseTo(0.85, 5);
  });

  it('rolls deterministic runs that vary by character seed, attempt and tier', () => {
    const a = rollRiftRun({ characterSeed: 100, attempt: 0, tier: 1 });
    const a2 = rollRiftRun({ characterSeed: 100, attempt: 0, tier: 1 });
    expect(a).toEqual(a2);
    expect(a.seed).toBe(riftSeed(100, 0, 1));
    const b = rollRiftRun({ characterSeed: 100, attempt: 1, tier: 1 });
    expect(b.seed).not.toBe(a.seed);
    const c = rollRiftRun({ characterSeed: 101, attempt: 0, tier: 1 });
    expect(c.seed).not.toBe(a.seed);
    const d = rollRiftRun({ characterSeed: 100, attempt: 0, tier: 2 });
    expect(d.seed).not.toBe(a.seed);
    expect(d.tier).toBe(2);
    // Tiers are clamped to I–XV.
    expect(rollRiftRun({ characterSeed: 1, attempt: 0, tier: 99 }).tier).toBe(15);
    expect(rollRiftRun({ characterSeed: 1, attempt: 0, tier: -3 }).tier).toBe(1);
  });

  it('supports the D-15 dedicated rift-void arena with a walkable ARENA_RIFT_VOID layout', () => {
    expect(arenaForZone('rift-void')).toBe(ARENA_RIFT_VOID);
    expect(arenaForZone('rift-void')).not.toBe(arenaForZone('proving'));
    expect(collides(ARENA_RIFT_VOID, ARENA_RIFT_VOID.playerStart.x, ARENA_RIFT_VOID.playerStart.y, 0.4)).toBe(false);
    expect(ARENA_RIFT_VOID.chestPos).toBeDefined();
    expect(collides(ARENA_RIFT_VOID, ARENA_RIFT_VOID.chestPos!.x, ARENA_RIFT_VOID.chestPos!.y, 0.3)).toBe(false);
    for (const spawn of ARENA_RIFT_VOID.spawnPoints) {
      expect(collides(ARENA_RIFT_VOID, spawn.x, spawn.y, 0.5)).toBe(false);
    }

    const run = mkRun({ arenaId: 'rift-void' });
    expect(() => RiftRunSchema.parse(run)).not.toThrow();
    const sim = new GameSim({ seed: 7, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
    expect(sim.arena).toBe(ARENA_RIFT_VOID);

    // The new arenas roll deterministically alongside the nine chapter modules.
    const arenas = new Set<string>();
    for (let attempt = 0; attempt < 200; attempt += 1) {
      arenas.add(rollRiftRun({ characterSeed: 4242, attempt, tier: 1 }).arenaId);
    }
    expect(arenas.has('rift-void')).toBe(true);
    expect(arenas.has('rift-tide')).toBe(true);
    expect(arenas.has('rift-forge')).toBe(true);
    expect(arenas.has('rift-eclipse')).toBe(true);
    expect(arenas.size).toBe(13);
  });

  it('supports the D-20 rift-tide / rift-forge / rift-eclipse arenas with walkable layouts', () => {
    const cases = [
      ['rift-tide', ARENA_RIFT_TIDE],
      ['rift-forge', ARENA_RIFT_FORGE],
      ['rift-eclipse', ARENA_RIFT_ECLIPSE],
    ] as const;
    for (const [id, arena] of cases) {
      expect(arenaForZone(id)).toBe(arena);
      expect(arenaForZone(id)).not.toBe(arenaForZone('proving'));
      expect(collides(arena, arena.playerStart.x, arena.playerStart.y, 0.4), id).toBe(false);
      expect(arena.chestPos, id).toBeDefined();
      expect(collides(arena, arena.chestPos!.x, arena.chestPos!.y, 0.3), id).toBe(false);
      for (const spawn of arena.spawnPoints) {
        expect(collides(arena, spawn.x, spawn.y, 0.5), `${id} spawn`).toBe(false);
      }
      const run = mkRun({ arenaId: id });
      expect(() => RiftRunSchema.parse(run)).not.toThrow();
      const sim = new GameSim({ seed: 7, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
      expect(sim.arena).toBe(arena);
    }
    const ids = new Set(cases.map(([, arena]) => arena));
    expect(ids.size).toBe(3);
  });

  it('unlocks tiers progressively once Chapter 4 is cleared', () => {
    const fresh = createDefaultChapterState();
    expect(isRiftUnlocked(fresh)).toBe(false);
    expect(maxUnlockedRiftTier(fresh)).toBe(0);
    expect(isRiftTierUnlocked(fresh, 1)).toBe(false);
    expect(isRiftTierCleared(fresh, 1)).toBe(false);

    const cleared = chapterWith();
    expect(isRiftUnlocked(cleared)).toBe(true);
    expect(maxUnlockedRiftTier(cleared)).toBe(1);
    expect(isRiftTierUnlocked(cleared, 1)).toBe(true);
    expect(isRiftTierUnlocked(cleared, 2)).toBe(false);
    expect(isRiftTierUnlocked(cleared, 0)).toBe(false);
    expect(isRiftTierUnlocked(cleared, 11)).toBe(false);
    expect(isRiftTierUnlocked(cleared, 1.5)).toBe(false);

    const afterTier3 = chapterWith({ riftBestTier: 3, riftClears: 4 });
    expect(maxUnlockedRiftTier(afterTier3)).toBe(4);
    expect(isRiftTierUnlocked(afterTier3, 4)).toBe(true);
    expect(isRiftTierUnlocked(afterTier3, 5)).toBe(false);
    expect(isRiftTierCleared(afterTier3, 3)).toBe(true);
    expect(isRiftTierCleared(afterTier3, 4)).toBe(false);

    // Cap at XV even with corrupted over-max best tier; re-oath cycles keep rifts unlocked.
    expect(maxUnlockedRiftTier(chapterWith({ riftBestTier: 99 }))).toBe(15);
    expect(isRiftUnlocked(chapterWith({ ch4Cleared: false, cycle: 2 }))).toBe(true);
  });

  it('normalizes cycle / rift progress fields inside v4 saves', () => {
    const fresh = createDefaultChapterState();
    expect(fresh.cycle).toBe(1);
    expect(fresh.riftBestTier).toBe(0);
    expect(fresh.riftClears).toBe(0);

    const clamped = normalizeChapterState({
      ch4Cleared: true,
      ch4Clears: 1,
      ending: 'rekindle',
      cycle: 9,
      riftBestTier: 99,
      riftClears: 4.9,
    });
    expect(clamped.cycle).toBe(CYCLE_MAX);
    expect(clamped.riftBestTier).toBe(15);
    expect(clamped.riftClears).toBe(4);
    expect(clamped.endings).toEqual(['rekindle']);

    const garbage = normalizeChapterState({ cycle: 'x', riftBestTier: -3, riftClears: -9 });
    expect(garbage.cycle).toBe(1);
    expect(garbage.riftBestTier).toBe(0);
    expect(garbage.riftClears).toBe(0);

    // A v4 save written before D-10 fills the new fields with defaults (still v4).
    const legacyBase = makeSaveData({ zoneId: 'hub', hub: createDefaultHubState(), chapter: clearedForLegacy() });
    const legacy = migrateSave({
      ...legacyBase,
      chapter: { ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 1, ch3Cleared: true, ch3Clears: 1, ch4Cleared: true, ch4Clears: 1 },
    });
    expect(legacy?.version).toBe(SAVE_VERSION);
    expect(legacy?.chapter.cycle).toBe(1);
    expect(legacy?.chapter.riftBestTier).toBe(0);
    expect(legacy?.chapter.riftClears).toBe(0);
    expect(legacy?.chapter.ch4Cleared).toBe(true);
  });

  it('re-oath advances the cycle, resets chapter gates and preserves collection & rift progress', () => {
    const fresh = createDefaultChapterState();
    expect(canReoath(fresh)).toBe(false);
    expect(reoathChapter(fresh)).toBeNull();

    const done = chapterWith({
      ch1Cleared: true,
      ch1Clears: 2,
      ch2Cleared: true,
      ch2Clears: 1,
      ch3Cleared: true,
      ch3Clears: 1,
      ending: 'bear',
      endings: ['rekindle', 'bear'],
      riftBestTier: 5,
      riftClears: 7,
    });
    expect(canReoath(done)).toBe(true);
    const next = reoathChapter(done);
    expect(next).not.toBeNull();
    expect(next!.cycle).toBe(2);
    expect(next!.ch1Cleared).toBe(false);
    expect(next!.ch1Clears).toBe(0);
    expect(next!.ch4Cleared).toBe(false);
    expect(next!.ch4Clears).toBe(0);
    expect(next!.ending).toBe('bear');
    expect(next!.endings).toEqual(['rekindle', 'bear']);
    expect(next!.riftBestTier).toBe(5);
    expect(next!.riftClears).toBe(7);
    // Rifts stay unlocked in the new cycle even before Chapter 4 is cleared again.
    expect(isRiftUnlocked(next!)).toBe(true);

    const maxed = chapterWith({ cycle: CYCLE_MAX });
    expect(canReoath(maxed)).toBe(false);
    expect(reoathChapter(maxed)).toBeNull();

    expect(cycleDef(1)).toMatchObject({ enemyHpMult: 1, enemyDmgMult: 1, rewardMult: 1, lootIlvlBonus: 0 });
    expect(cycleDef(2).enemyHpMult).toBeGreaterThan(1);
    expect(cycleDef(3).enemyHpMult).toBeGreaterThan(cycleDef(2).enemyHpMult);
    expect(cycleDef(99).cycle).toBe(CYCLE_MAX);
    expect(cycleDef(0).cycle).toBe(1);
  });

  it('grantRiftClear settles rewards deterministically, records best tier and handles a full bag', () => {
    const run = mkRun({ tier: 3, itemIlvl: 26 });
    const def = riftTierDef(3);
    const chapter = chapterWith();
    const build = createDefaultBuild();
    const profile = createDefaultProfile();
    const res = grantRiftClear(build, profile, chapter, run, 1.5, 1);
    expect(res.firstClear).toBe(true);
    expect(res.bestTier).toBe(3);
    expect(res.chapter.riftBestTier).toBe(3);
    expect(res.chapter.riftClears).toBe(1);
    expect(res.chapter.ch4Cleared).toBe(true);
    expect(res.chapter.endings).toEqual([]);
    expect(res.reward.gold).toBe(Math.round(def.gold * 1.5));
    expect(res.reward.xp).toBe(Math.round(def.xp * 1.5));
    expect(res.reward.emberDust).toBe(def.emberDust);
    expect(res.reward.shard).toBe(def.shard);
    expect(res.reward.gloamResidue).toBe(def.gloamResidue);
    expect(res.profile.materials.gloamResidue).toBe(profile.materials.gloamResidue + def.gloamResidue);
    expect(res.profile.gold).toBe(profile.gold + res.reward.gold);
    expect(res.reward.item).not.toBeNull();
    expect(res.reward.item!.rarity).toBe('rare');
    expect(res.reward.item!.ilvl).toBe(27); // itemIlvl 26 + cycle ilvl bonus 1

    // Same inputs → identical settlement (only the module-level item uid counter advances).
    const resAgain = grantRiftClear(build, profile, chapter, run, 1.5, 1);
    expect(resAgain.reward.gold).toBe(res.reward.gold);
    expect(resAgain.reward.xp).toBe(res.reward.xp);
    expect(resAgain.reward.item?.baseId).toBe(res.reward.item?.baseId);
    expect(resAgain.reward.item?.rarity).toBe(res.reward.item?.rarity);
    expect(resAgain.reward.item?.ilvl).toBe(res.reward.item?.ilvl);
    expect(resAgain.chapter).toEqual(res.chapter);

    // Repeat clear at the same tier: not first clear, still increments clears and keeps best tier.
    const repeat = grantRiftClear(res.build, res.profile, res.chapter, run, 1, 0);
    expect(repeat.firstClear).toBe(false);
    expect(repeat.chapter.riftBestTier).toBe(3);
    expect(repeat.chapter.riftClears).toBe(2);

    // A lower tier does not lower the best tier.
    const lower = grantRiftClear(res.build, res.profile, res.chapter, mkRun({ tier: 1 }), 1, 0);
    expect(lower.firstClear).toBe(false);
    expect(lower.chapter.riftBestTier).toBe(3);
    expect(lower.chapter.riftClears).toBe(2);

    // Full bag: guaranteed item converts to extra gold.
    let inv = createDefaultProfile().inventory;
    const fillRng = new Rng(7);
    for (let i = 0; i < 200; i += 1) {
      const next = addItemAuto(inv, generateItem(fillRng, 1, { baseId: 'copperBand', rarity: 'common' }));
      if (!next) break;
      inv = next;
    }
    const fullRes = grantRiftClear(build, { ...profile, inventory: inv }, chapter, run, 1, 0);
    expect(fullRes.reward.item).toBeNull();
    expect(fullRes.reward.convertedGold).toBe(def.convertedGold);
    expect(fullRes.reward.gold).toBe(def.gold + def.convertedGold);
  });
});

describe('D-10 — GameSim rift runs, affixes & re-oath cycle scaling', () => {
  it('runs elite waves then the echo boss and emits rift-cleared instead of boss-defeated', () => {
    const run = mkRun({
      tier: 2,
      bossId: 'sovereign',
      affixes: ['bloodless', 'emberdrought', 'fragileOath'],
      itemIlvl: 25,
    });
    expect(() => RiftRunSchema.parse(run)).not.toThrow();
    const sim = new GameSim({ seed: 11, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
    priv<{ autoWaves: boolean }>(sim).autoWaves = true;
    expect(sim.rift).toBe(run);
    expect(sim.arena).toBe(arenaForZone('ch4-a'));
    expect(sim.chapterWavesTotal).toBe(3);
    expect(sim.riftMods.enemyHpMult).toBeCloseTo(1.2, 5);
    expect(sim.riftMods.playerDmgMult).toBeCloseTo(1.2, 5);
    expect(sim.riftMods.playerTakenMult).toBeCloseTo(1.2, 5);

    // Wave 1: two thralls.
    priv<{ startWave(): void }>(sim).startWave();
    expect(sim.wave).toBe(1);
    expect(sim.enemies.map((e) => e.kind)).toEqual(['thrall', 'thrall']);
    expect(sim.enemies[0]!.hp).toBe(Math.round(ENEMIES.thrall.hp * 1.2));
    const ev1: SimEvent[] = [];
    for (const e of [...sim.enemies]) ev1.push(...killEnemy(sim, e));
    sim.step(DT, input());
    ev1.push(...sim.drainEvents());
    expect(ev1.some((e) => e.type === 'wave-clear' && e.wave === 1)).toBe(true);
    expect(sim.wave).toBe(2);
    expect(sim.waveState).toBe('intermission');

    // Wave 2: one knight + two briarhounds.
    priv<{ startWave(): void }>(sim).startWave();
    expect(sim.enemies.map((e) => e.kind).sort()).toEqual(['briarhound', 'briarhound', 'knight']);
    const ev2: SimEvent[] = [];
    for (const e of [...sim.enemies]) ev2.push(...killEnemy(sim, e));
    sim.step(DT, input());
    ev2.push(...sim.drainEvents());
    expect(ev2.some((e) => e.type === 'wave-clear' && e.wave === 2)).toBe(true);
    expect(sim.wave).toBe(3);

    // Wave 3: echo boss (Hollow Sovereign scaled by the tier).
    priv<{ startWave(): void }>(sim).startWave();
    const boss = sim.getBossEnemy();
    expect(boss?.kind).toBe('sovereign');
    expect(sim.boss?.bossId).toBe('sovereign');
    expect(sim.boss?.phase).toBe(1);
    expect(boss?.hp).toBe(Math.round(ENEMIES.sovereign.hp * 1.2));

    // Empty-wave checks never clear the echo wave; the boss death emits rift-cleared.
    sim.step(DT, input());
    expect(sim.encounterCleared).toBe(false);
    const killEvents = killEnemy(sim, boss as EnemyState);
    const cleared = killEvents.find((e) => e.type === 'rift-cleared');
    expect(cleared).toBeDefined();
    if (cleared && cleared.type === 'rift-cleared') {
      expect(cleared.boss).toBe('sovereign');
      expect(cleared.tier).toBe(2);
    }
    expect(killEvents.some((e) => e.type === 'boss-defeated')).toBe(false);
    expect(sim.boss).toBeNull();
    expect(sim.encounterCleared).toBe(true);
    const after = stepFrames(sim, 3);
    expect(after.some((e) => e.type === 'zone-clear')).toBe(false);
    expect(after.some((e) => e.type === 'rift-cleared')).toBe(false);
  });

  it('applies rift affixes: enemy health/speed, potion heal, kill heal, regen, damage dealt and taken', () => {
    // gloamRise: enemy health +18%, movement speed +8%.
    const riseSim = new GameSim({
      seed: 3,
      autoWaves: false,
      firstWaveDelay: 999,
      zoneId: 'rift',
      rift: mkRun({ affixes: ['gloamRise'] }),
    });
    const baseSim = new GameSim({
      seed: 3,
      autoWaves: false,
      firstWaveDelay: 999,
      zoneId: 'rift',
      rift: mkRun({ affixes: ['bloodless'] }),
    });
    const riseThrall = riseSim.spawnEnemy('thrall', { x: 16, y: 8 }, 1, 0, false);
    const baseThrall = baseSim.spawnEnemy('thrall', { x: 16, y: 8 }, 1, 0, false);
    expect(riseThrall.maxHp).toBe(Math.round(ENEMIES.thrall.hp * 1.18));
    expect(baseThrall.maxHp).toBe(ENEMIES.thrall.hp);
    riseSim.player.pos = { x: 16, y: 13 };
    baseSim.player.pos = { x: 16, y: 13 };
    const riseStart = { ...riseThrall.pos };
    const baseStart = { ...baseThrall.pos };
    stepFrames(riseSim, 30);
    stepFrames(baseSim, 30);
    const riseDist = dist(riseStart, riseThrall.pos);
    const baseDist = dist(baseStart, baseThrall.pos);
    expect(riseDist / baseDist).toBeCloseTo(1.08, 1);

    // bloodless (baseSim): potion heal -50% and kills heal 2% max HP.
    expect(baseSim.getPotionHeal()).toBe(Math.round(PLAYER.potion.heal * 0.5));
    baseSim.player.hp = 10;
    baseSim.player.potions = 4;
    priv<{ tryDrinkPotion(): void }>(baseSim).tryDrinkPotion();
    expect(baseSim.player.hp).toBe(10 + Math.round(PLAYER.potion.heal * 0.5));
    baseSim.player.hp = 40;
    const victim = baseSim.spawnEnemy('thrall', { x: 18, y: 14 }, 1, 0, false);
    killEnemy(baseSim, victim);
    expect(baseSim.player.hp).toBe(Math.min(baseSim.player.maxHp, 40 + Math.round(baseSim.player.maxHp * 0.02)));

    // emberdrought: player damage +20% & resource regen -50%.
    const droughtSim = new GameSim({
      seed: 5,
      build: createDefaultBuild('gloamhunter'),
      autoWaves: false,
      firstWaveDelay: 999,
      zoneId: 'rift',
      rift: mkRun({ affixes: ['emberdrought'] }),
    });
    const target = droughtSim.spawnEnemy('knight', { x: 18, y: 14 }, 1, 0, false);
    const hitEvents = killEnemy(droughtSim, target);
    // killEnemy deals 999999 → clamp aside, use a fresh low-damage hit for the +20% check:
    const target2 = droughtSim.spawnEnemy('knight', { x: 18, y: 14 }, 1, 0, false);
    target2.state = 'chase';
    priv<{ damageEnemy(e: EnemyState, dmg: number, kind: string, opts: object): boolean }>(droughtSim).damageEnemy(
      target2,
      100,
      'basic',
      { heavy: false, knockback: 0, stun: 0 },
    );
    const hit = droughtSim.drainEvents().find((e) => e.type === 'hit-enemy');
    expect(hit && hit.type === 'hit-enemy' && hit.amount).toBe(120);
    expect(hitEvents.length).toBeGreaterThan(0);

    const baseRegenSim = new GameSim({
      seed: 5,
      build: createDefaultBuild('gloamhunter'),
      autoWaves: false,
      firstWaveDelay: 999,
      zoneId: 'rift',
      rift: mkRun({ affixes: ['bloodless'] }),
    });
    const droughtStart = droughtSim.player.resource;
    const baseStartRes = baseRegenSim.player.resource;
    stepFrames(droughtSim, 120);
    stepFrames(baseRegenSim, 120);
    const droughtGain = droughtSim.player.resource - droughtStart;
    const baseGain = baseRegenSim.player.resource - baseStartRes;
    expect(baseGain).toBeGreaterThan(0);
    expect(droughtGain / baseGain).toBeCloseTo(0.5, 1);

    // fragileOath: damage taken +20%.
    const fragileSim = new GameSim({
      seed: 7,
      autoWaves: false,
      firstWaveDelay: 999,
      zoneId: 'rift',
      rift: mkRun({ affixes: ['fragileOath'] }),
    });
    const plainSim = new GameSim({
      seed: 7,
      autoWaves: false,
      firstWaveDelay: 999,
      zoneId: 'rift',
      rift: mkRun({ affixes: ['bloodless'] }),
    });
    const hitRaw = (sim: GameSim) => {
      sim.player.iframes = 0;
      priv<{ hitPlayer(d: number, p: { x: number; y: number }, kb: number, heavy: boolean): boolean }>(sim).hitPlayer(
        100,
        { x: 0, y: 0 },
        0,
        false,
      );
      const ev = sim.drainEvents().find((e) => e.type === 'hit-player');
      return ev && ev.type === 'hit-player' ? ev.amount : 0;
    };
    const fragileHit = hitRaw(fragileSim);
    const plainHit = hitRaw(plainSim);
    expect(plainHit).toBeGreaterThan(0);
    expect(fragileHit).toBeGreaterThan(plainHit);
    expect(fragileHit / plainHit).toBeCloseTo(1.2, 1);
  });

  it('drops rift loot at the run item level', () => {
    const run = mkRun({ tier: 3, itemIlvl: 26, affixes: ['bloodless', 'emberdrought', 'fragileOath'] });
    const sim = new GameSim({ seed: 777, autoWaves: false, firstWaveDelay: 999, zoneId: 'rift', rift: run });
    for (let i = 0; i < 24; i += 1) {
      const enemy = sim.spawnEnemy('knight', { x: 10 + (i % 6), y: 16 + Math.floor(i / 6) }, 1, 0, false);
      killEnemy(sim, enemy);
    }
    const items: ItemInstance[] = [];
    for (const loot of sim.loot) if (loot.kind === 'item') items.push(loot.item);
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.ilvl).toBeGreaterThanOrEqual(26);
      expect(item.ilvl).toBeLessThanOrEqual(30);
    }
  });

  it('applies re-oath cycle scaling to enemy health, damage and rewards outside rifts', () => {
    const sim1 = new GameSim({ seed: 21, autoWaves: false, firstWaveDelay: 999, zoneId: 'proving', cycle: 1 });
    const sim2 = new GameSim({ seed: 21, autoWaves: false, firstWaveDelay: 999, zoneId: 'proving', cycle: 2 });
    expect(sim1.cycleDef.cycle).toBe(1);
    expect(sim2.cycleDef.cycle).toBe(2);
    expect(sim1.rift).toBeNull();
    expect(sim2.rift).toBeNull();

    const e1 = sim1.spawnEnemy('thrall', { x: 16, y: 8 }, 1, 0, false);
    const e2 = sim2.spawnEnemy('thrall', { x: 16, y: 8 }, 1, 0, false);
    expect(e1.maxHp).toBe(ENEMIES.thrall.hp);
    expect(e2.maxHp).toBe(Math.round(ENEMIES.thrall.hp * 1.35));

    const xp1 = killEnemy(sim1, e1).find((e) => e.type === 'xp-gain');
    const xp2 = killEnemy(sim2, e2).find((e) => e.type === 'xp-gain');
    expect(xp1 && xp1.type === 'xp-gain' && xp1.amount).toBe(Math.round(14));
    expect(xp2 && xp2.type === 'xp-gain' && xp2.amount).toBe(Math.round(14 * 1.25));

    const hitRaw = (sim: GameSim) => {
      sim.player.iframes = 0;
      priv<{ hitPlayer(d: number, p: { x: number; y: number }, kb: number, heavy: boolean): boolean }>(sim).hitPlayer(
        100,
        { x: 0, y: 0 },
        0,
        false,
      );
      const ev = sim.drainEvents().find((e) => e.type === 'hit-player');
      return ev && ev.type === 'hit-player' ? ev.amount : 0;
    };
    const d1 = hitRaw(sim1);
    const d2 = hitRaw(sim2);
    expect(d2).toBeGreaterThan(d1);
    expect(d2 / d1).toBeCloseTo(1.25, 1);
  });
});

function clearedForLegacy(): ChapterState {
  return chapterWith();
}
