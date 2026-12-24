import { describe, expect, it } from 'vitest';
import { createDefaultBuild } from '../../content/build';
import {
  BELLWARDEN,
  BOSSES,
  CHAPTER_CLEAR_REWARD,
  CHAPTER_DEFS,
  CHAPTER_ENCOUNTERS,
  CHAPTER_REWARDS,
  CHAPTER_ZONE_IDS,
  CURATOR,
  REGENT,
  bossDefForEnemyKind,
  bossDefForZone,
  chapterIdOfZone,
  isBossEnemyKind,
  isBossZone,
  isChapterZoneId,
} from '../../content/chapter';
import { ENEMIES } from '../../content/combat';
import { CODEX_MONSTERS, CODEX_STORY } from '../../content/hub';
import { enemyXp } from '../../content/progression';
import { QUESTS, questById } from '../../content/quests';
import { SAVE_VERSION, makeSaveData, migrateSave, parseImport, serializeSave } from '../save/saveStore';
import {
  ARENA_CH3_A,
  ARENA_CH3_B,
  ARENA_CH3_BOSS,
  arenaForZone,
  collides,
} from './arena';
import {
  chapterClearCount,
  chapterZoneIndex,
  createDefaultChapterState,
  grantChapterClear,
  isChapterCleared,
  isChapterUnlocked,
  nextChapterId,
  nextChapterStart,
  nextChapterZone,
  normalizeChapterState,
} from './chapter';
import { GameSim } from './GameSim';
import { createDefaultHubState, normalizeHubState, normalizeZoneId, ZONE_IDS } from './hub';
import { createDefaultProfile } from './inventory';
import {
  activeQuestsForContext,
  applyQuestEvent,
  createInitialQuestState,
  questProgress,
} from './quests';
import type { BossRuntime, EnemyState, FrameInput, SimEvent } from './types';

const DT = 1 / 60;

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

describe('D-8 — Chapter 3 zones, arenas & save compatibility', () => {
  it('extends ZoneId with the three Chapter 3 zones and maps each to its own arena', () => {
    expect(ZONE_IDS).toEqual([
      'hub',
      'proving',
      'ch1-a',
      'ch1-b',
      'ch1-boss',
      'ch2-a',
      'ch2-b',
      'ch2-boss',
      'ch3-a',
      'ch3-b',
      'ch3-boss',
      'ch4-a',
      'ch4-b',
      'ch4-boss',
      'rift',
    ]);
    for (const zone of ['ch3-a', 'ch3-b', 'ch3-boss'] as const) {
      expect(normalizeZoneId(zone)).toBe(zone);
      expect(isChapterZoneId(zone)).toBe(true);
      expect(arenaForZone(zone)).not.toBe(arenaForZone('proving'));
      expect(chapterIdOfZone(zone)).toBe('ch3');
    }
    expect(arenaForZone('ch3-a')).toBe(ARENA_CH3_A);
    expect(arenaForZone('ch3-b')).toBe(ARENA_CH3_B);
    expect(arenaForZone('ch3-boss')).toBe(ARENA_CH3_BOSS);
    expect(arenaForZone('ch3-a')).not.toBe(arenaForZone('ch2-a'));
    expect(isBossZone('ch3-boss')).toBe(true);
    expect(isBossZone('ch3-a')).toBe(false);
    expect(isBossEnemyKind('regent')).toBe(true);
    expect(isBossEnemyKind('slaghusk')).toBe(false);
    expect(isBossEnemyKind('furnaceKnight')).toBe(false);
    expect(bossDefForZone('ch3-boss')).toBe(REGENT);
    expect(bossDefForZone('ch3-a')).toBeNull();
    expect(bossDefForEnemyKind('regent')).toBe(REGENT);
    expect(bossDefForEnemyKind('furnaceKnight')).toBeNull();
  });

  it('chains Chapter 3 zones a → b → boss and exposes cross-chapter transitions', () => {
    expect(CHAPTER_ZONE_IDS).toEqual([
      'ch1-a',
      'ch1-b',
      'ch1-boss',
      'ch2-a',
      'ch2-b',
      'ch2-boss',
      'ch3-a',
      'ch3-b',
      'ch3-boss',
      'ch4-a',
      'ch4-b',
      'ch4-boss',
    ]);
    expect(nextChapterZone('ch3-a')).toBe('ch3-b');
    expect(nextChapterZone('ch3-b')).toBe('ch3-boss');
    expect(nextChapterZone('ch3-boss')).toBeNull();
    expect(nextChapterId('ch2')).toBe('ch3');
    expect(nextChapterId('ch3')).toBe('ch4');
    expect(nextChapterId('ch4')).toBeNull();
    // Clearing the Chapter 2 boss points at the Chapter 3 start; clearing Chapter 3 opens Chapter 4.
    expect(nextChapterStart('ch2-boss')).toBe('ch3-a');
    expect(nextChapterStart('ch3-boss')).toBe('ch4-a');
    expect(nextChapterStart('ch4-boss')).toBeNull();
    expect(nextChapterStart('ch3-a')).toBeNull();
    expect(chapterZoneIndex('ch3-a')).toBe(0);
    expect(chapterZoneIndex('ch3-boss')).toBe(2);
    expect(CHAPTER_DEFS.ch3.zones).toEqual(['ch3-a', 'ch3-b', 'ch3-boss']);
    expect(CHAPTER_DEFS.ch3.requires).toBe('ch2');
    expect(CHAPTER_DEFS.ch3.boss).toBe(REGENT);
    expect(CHAPTER_DEFS.ch3.reward).toBe(CHAPTER_REWARDS.ch3);
  });

  it('keeps every Chapter 3 arena walkable at the start, spawns, chest, boss spawn and hazard points', () => {
    for (const arena of [ARENA_CH3_A, ARENA_CH3_B, ARENA_CH3_BOSS]) {
      expect(arena.cols).toBe(32);
      expect(arena.rows).toBe(26);
      expect(collides(arena, arena.playerStart.x, arena.playerStart.y, 0.34)).toBe(false);
      expect(arena.spawnPoints.length).toBeGreaterThanOrEqual(7);
      for (const pt of arena.spawnPoints) {
        expect(collides(arena, pt.x, pt.y, 0.42)).toBe(false);
      }
      expect(arena.chestPos).toBeDefined();
      expect(collides(arena, arena.chestPos!.x, arena.chestPos!.y, 0.3)).toBe(false);
      for (const ob of arena.obstacles) {
        expect(Math.hypot(ob.pos.x - arena.playerStart.x, ob.pos.y - arena.playerStart.y)).toBeGreaterThan(ob.radius + 0.6);
      }
    }
    expect(collides(ARENA_CH3_BOSS, REGENT.spawnPos.x, REGENT.spawnPos.y, 0.8)).toBe(false);
    for (const pt of REGENT.hazards.points) {
      expect(collides(ARENA_CH3_BOSS, pt.x, pt.y, 0.4)).toBe(false);
    }
  });

  it('tracks Chapter 3 clear state additively inside v4 saves and keeps older saves compatible', () => {
    const fresh = createDefaultChapterState();
    expect(fresh).toEqual({
      ch1Cleared: false,
      ch1Clears: 0,
      ch2Cleared: false,
      ch2Clears: 0,
      ch3Cleared: false,
      ch3Clears: 0,
      ch4Cleared: false,
      ch4Clears: 0,
      ending: null,
      endings: [],
      cycle: 1,
      riftBestTier: 0,
      riftClears: 0,
    });
    expect(normalizeChapterState(null)).toEqual(fresh);
    expect(normalizeChapterState('bad')).toEqual(fresh);

    // A D-7 save that only has ch1 / ch2 fields migrates inside v4 with ch3 defaults.
    const legacyBase = makeSaveData({ zoneId: 'ch2-b', hub: createDefaultHubState() });
    const legacy = migrateSave({
      ...legacyBase,
      chapter: { ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 2 },
    });
    expect(legacy?.version).toBe(SAVE_VERSION);
    expect(legacy?.chapter).toEqual({ ...fresh, ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 2 });
    expect(legacy?.zoneId).toBe('ch2-b');

    // Chapter 3 progress normalizes and round-trips through serialize → parseImport.
    expect(normalizeChapterState({ ch3Cleared: true, ch3Clears: 2.9 })).toEqual({
      ...fresh,
      ch3Cleared: true,
      ch3Clears: 2,
    });
    expect(normalizeChapterState({ ch3Clears: 1 })).toEqual({ ...fresh, ch3Cleared: true, ch3Clears: 1 });
    const inCh3 = makeSaveData({
      zoneId: 'ch3-b',
      chapter: { ...fresh, ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 1, ch3Cleared: true, ch3Clears: 3 },
    });
    const parsed = parseImport(JSON.stringify(inCh3));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.save.zoneId).toBe('ch3-b');
      expect(parsed.save.chapter).toEqual({
        ...fresh,
        ch1Cleared: true,
        ch1Clears: 1,
        ch2Cleared: true,
        ch2Clears: 1,
        ch3Cleared: true,
        ch3Clears: 3,
      });
    }
    // A pre-D-5 save (no chapter field) still migrates inside v4.
    const rawOld = JSON.parse(serializeSave(makeSaveData({ zoneId: 'proving', hub: createDefaultHubState() }))) as Record<
      string,
      unknown
    >;
    delete rawOld.chapter;
    expect(migrateSave(rawOld)?.chapter).toEqual(fresh);
  });

  it('unlocks Chapter 3 only after Chapter 2 is cleared', () => {
    const fresh = createDefaultChapterState();
    expect(isChapterUnlocked(fresh, 'ch3')).toBe(false);
    // Clearing only Chapter 1 is not enough for Chapter 3 (it requires ch2Cleared).
    const afterCh1 = { ...fresh, ch1Cleared: true, ch1Clears: 1 };
    expect(isChapterUnlocked(afterCh1, 'ch2')).toBe(true);
    expect(isChapterUnlocked(afterCh1, 'ch3')).toBe(false);
    const afterCh2 = { ...afterCh1, ch2Cleared: true, ch2Clears: 1 };
    expect(isChapterUnlocked(afterCh2, 'ch3')).toBe(true);
    expect(isChapterCleared(afterCh2, 'ch3')).toBe(false);
    expect(chapterClearCount(afterCh2, 'ch3')).toBe(0);
    const afterCh3 = { ...afterCh2, ch3Cleared: true, ch3Clears: 2 };
    expect(isChapterCleared(afterCh3, 'ch3')).toBe(true);
    expect(chapterClearCount(afterCh3, 'ch3')).toBe(2);
  });

  it('registers the Chapter 3 codex monsters and stories as known ids', () => {
    expect(CODEX_MONSTERS).toHaveLength(14);
    expect(CODEX_STORY).toHaveLength(9);
    const monsterIds = CODEX_MONSTERS.map((m) => m.id);
    expect(monsterIds).toEqual(expect.arrayContaining(['slaghusk', 'furnaceKnight', 'regent']));
    const storyIds = CODEX_STORY.map((s) => s.id);
    expect(storyIds).toEqual(expect.arrayContaining(['embergate', 'heartforge']));
    const hub = normalizeHubState({
      codex: { monsters: ['slaghusk', 'furnaceKnight', 'regent', 'nope'], legendaries: [], story: ['embergate', 'heartforge', 'x'] },
    });
    expect(hub.codex.monsters).toEqual(['slaghusk', 'furnaceKnight', 'regent']);
    expect(hub.codex.story).toEqual(['embergate', 'heartforge']);
  });
});

describe('D-8 — Chapter 3 encounters & boss', () => {
  it('spawns the Chapter 3 wave tables and chains ch3-a → ch3-b → ch3-boss through zone-clear', () => {
    const simA = new GameSim({ seed: 41, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch3-a' });
    priv<{ autoWaves: boolean }>(simA).autoWaves = true;
    expect(simA.arena).toBe(ARENA_CH3_A);
    expect(simA.chapterWavesTotal).toBe(CHAPTER_ENCOUNTERS['ch3-a'].length);
    const eventsA: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(simA).startWave();
      expect(simA.waveState).toBe('active');
      const expected = CHAPTER_ENCOUNTERS['ch3-a'][wave - 1]!.enemies.reduce((n, g) => n + g.count, 0);
      expect(simA.enemies).toHaveLength(expected);
      expect(simA.enemies.some((e) => e.kind === 'slaghusk')).toBe(true);
      if (wave >= 2) expect(simA.enemies.some((e) => e.kind === 'furnaceKnight')).toBe(true);
      for (const e of [...simA.enemies]) eventsA.push(...killEnemy(simA, e));
      simA.step(DT, input());
      eventsA.push(...simA.drainEvents());
    }
    expect(eventsA.find((e) => e.type === 'zone-clear')).toEqual({ type: 'zone-clear', zone: 'ch3-a', next: 'ch3-b' });
    expect(simA.encounterCleared).toBe(true);
    stepFrames(simA, 30);
    expect(simA.enemies).toHaveLength(0);

    const simB = new GameSim({ seed: 43, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch3-b' });
    priv<{ autoWaves: boolean }>(simB).autoWaves = true;
    expect(simB.arena).toBe(ARENA_CH3_B);
    const eventsB: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(simB).startWave();
      expect(simB.enemies.some((e) => e.kind === 'furnaceKnight')).toBe(true);
      expect(simB.enemies.some((e) => e.kind === 'slaghusk')).toBe(true);
      for (const e of [...simB.enemies]) eventsB.push(...killEnemy(simB, e));
      simB.step(DT, input());
      eventsB.push(...simB.drainEvents());
    }
    expect(eventsB.find((e) => e.type === 'zone-clear')).toEqual({ type: 'zone-clear', zone: 'ch3-b', next: 'ch3-boss' });
  });

  it('spawns the Molten Regent in the Heartforge Throne and never clears through an empty-wave check', () => {
    const sim = new GameSim({ seed: 47, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch3-boss' });
    expect(sim.arena).toBe(ARENA_CH3_BOSS);
    priv<{ startWave(): void }>(sim).startWave();
    const boss = sim.getBossEnemy();
    expect(boss?.kind).toBe('regent');
    expect(boss?.hp).toBe(Math.round(ENEMIES.regent.hp));
    expect(boss?.hp).toBe(2200);
    expect(sim.boss?.bossId).toBe('regent');
    expect(sim.boss?.phase).toBe(1);
    expect(sim.chapterWavesTotal).toBe(1);
    stepFrames(sim, 5);
    expect(sim.encounterCleared).toBe(false);
    expect(ENEMIES.regent.hp).toBeGreaterThan(ENEMIES.curator.hp);
  });

  it('telegraphs, strikes, shifts phases, spawns forge vents & p3 adds, and emits boss-defeated', () => {
    const sim = new GameSim({ seed: 53, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch3-boss' });
    priv<{ startWave(): void }>(sim).startWave();
    const boss = sim.getBossEnemy() as EnemyState;
    const rt = sim.boss as BossRuntime;
    stepFrames(sim, 70);
    expect(boss.state).toBe('chase');

    // Put the hero inside slam range and force an immediate attack decision.
    sim.player.pos = { x: boss.pos.x, y: boss.pos.y + 3.2 };
    rt.cooldown = 0;
    const firstEvents = stepFrames(sim, 2);
    const tele = firstEvents.find((e) => e.type === 'boss-telegraph');
    expect(tele).toBeDefined();
    if (tele && tele.type === 'boss-telegraph') {
      expect(tele.boss).toBe('regent');
      expect(tele.phase).toBe(1);
      expect(tele.attack).toBe('slam');
    }
    expect(rt.zones.length).toBeGreaterThan(0);
    const hpBefore = sim.player.hp;
    const resolveEvents = stepFrames(sim, 80);
    const strike = resolveEvents.find((e) => e.type === 'boss-strike');
    expect(strike).toBeDefined();
    if (strike && strike.type === 'boss-strike') expect(strike.boss).toBe('regent');
    expect(sim.player.hp).toBeLessThan(hpBefore);

    // The Regent's volley is data-driven: 5 circles (Bellwarden 3, Curator 4).
    priv<{ beginBossAttack(e: EnemyState, r: BossRuntime, attack: string): void }>(sim).beginBossAttack(boss, rt, 'volley');
    expect(rt.zones.filter((z) => z.kind === 'volley')).toHaveLength(5);
    rt.zones = [];
    rt.action = null;
    rt.actionTimer = 0;
    rt.phaseShift = 0;

    // Cross 66% → phase 2.
    const helper = priv<{ damageEnemy(e: EnemyState, dmg: number, kind: string, opts: object): boolean }>(sim);
    helper.damageEnemy(boss, boss.maxHp * 0.36, 'basic', { heavy: false, knockback: 0, stun: 0 });
    let evs = sim.drainEvents();
    let phaseEv = evs.find((e) => e.type === 'boss-phase');
    expect(phaseEv).toBeDefined();
    if (phaseEv && phaseEv.type === 'boss-phase') {
      expect(phaseEv.boss).toBe('regent');
      expect(phaseEv.phase).toBe(2);
    }
    expect(rt.phase).toBe(2);
    rt.phaseShift = 0;
    rt.hazardTimer = 0.01;
    rt.cooldown = 99;
    evs = stepFrames(sim, 3);
    const forgeTele = evs.find((e) => e.type === 'boss-telegraph' && e.attack === 'forge');
    expect(forgeTele).toBeDefined();
    if (forgeTele && forgeTele.type === 'boss-telegraph') {
      expect(forgeTele.boss).toBe('regent');
      expect(forgeTele.phase).toBe(2);
      expect(forgeTele.pos).toEqual(REGENT.hazards.points[0]);
      expect(forgeTele.radius).toBe(REGENT.hazards.radius);
    }
    expect(rt.zones.some((z) => z.kind === 'forge')).toBe(true);
    const forgeResolve = stepFrames(sim, 70);
    expect(forgeResolve.some((e) => e.type === 'boss-strike' && e.attack === 'forge')).toBe(true);

    // Cross 33% → phase 3 + two slagbound reinforcements.
    helper.damageEnemy(boss, boss.maxHp * 0.36, 'basic', { heavy: false, knockback: 0, stun: 0 });
    evs = sim.drainEvents();
    phaseEv = evs.find((e) => e.type === 'boss-phase');
    expect(phaseEv && phaseEv.type === 'boss-phase' && phaseEv.phase).toBe(3);
    expect(rt.phase).toBe(3);
    const adds = sim.enemies.filter((e) => e.kind === 'slaghusk');
    expect(adds).toHaveLength(2);
    // Phase 3 hazards cycle through all five points.
    rt.phaseShift = 0;
    rt.zones = [];
    rt.hazardIndex = 0;
    const hazardPoints: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      rt.hazardTimer = 0.01;
      const e = stepFrames(sim, 2).find((x) => x.type === 'boss-telegraph' && x.attack === 'forge');
      if (e && e.type === 'boss-telegraph') hazardPoints.push(`${e.pos.x},${e.pos.y}`);
    }
    expect(hazardPoints).toHaveLength(5);
    expect(new Set(hazardPoints).size).toBe(5);

    // Defeat: boss-defeated carries the boss id; runtime clears; no zone-clear is emitted.
    sim.player.iframes = 5;
    const defeat = killEnemy(sim, boss);
    const defeated = defeat.find((e) => e.type === 'boss-defeated');
    expect(defeated).toBeDefined();
    if (defeated && defeated.type === 'boss-defeated') expect(defeated.boss).toBe('regent');
    expect(sim.boss).toBeNull();
    expect(sim.encounterCleared).toBe(true);
    stepFrames(sim, 3);
    expect(sim.drainEvents().some((e) => e.type === 'zone-clear')).toBe(false);
  });

  it('gives the Chapter 3 enemies distinct attack patterns (cone vs telegraphed circle) and XP', () => {
    const sim = new GameSim({ seed: 59, autoWaves: false, firstWaveDelay: 999 });
    sim.player.pos = { x: 16, y: 13 };
    const slag = sim.spawnEnemy('slaghusk', { x: 16, y: 14.3 }, 1, 0, false);
    const knight = sim.spawnEnemy('furnaceKnight', { x: 16, y: 17.6 }, 1, 0, false);
    slag.attackCooldown = 0;
    knight.attackCooldown = 0;
    sim.step(DT, input());
    expect(slag.attackKind).toBe('slagSlash');
    expect(slag.state).toBe('windup');
    expect(slag.telegraph?.shape).toBe('cone');
    expect(knight.attackKind).toBe('anvilSlam');
    expect(knight.state).toBe('windup');
    expect(knight.telegraph?.shape).toBe('circle');
    expect(knight.telegraph?.radius).toBe(ENEMIES.furnaceKnight.slam.radius);
    const events = stepFrames(sim, 75);
    const strikes = events.filter((e) => e.type === 'enemy-strike');
    expect(strikes.some((e) => e.type === 'enemy-strike' && e.kind === 'slagSlash')).toBe(true);
    const knightStrike = strikes.find((e) => e.type === 'enemy-strike' && e.kind === 'anvilSlam');
    expect(knightStrike).toBeDefined();
    if (knightStrike && knightStrike.type === 'enemy-strike') {
      expect(knightStrike.arcRad).toBe(0);
      expect(knightStrike.radius).toBe(ENEMIES.furnaceKnight.slam.radius);
    }
    // Regular Chapter 3 enemies are not boss-capped by crowd control.
    priv<{ stunEnemy(e: EnemyState, d: number): void }>(sim).stunEnemy(slag, 1.5);
    expect(slag.state).toBe('stunned');
    expect(slag.stateTimer).toBe(1.5);

    expect(enemyXp('slaghusk', 1)).toBe(34);
    expect(enemyXp('furnaceKnight', 1)).toBe(56);
    expect(enemyXp('regent', 1)).toBe(320);
    expect(ENEMIES.slaghusk.slash.windup).toBeLessThan(ENEMIES.furnaceKnight.slam.windup);
  });

  it('defines the Regent boss data separately from the earlier bosses', () => {
    expect(REGENT.id).toBe('regent');
    expect(REGENT.chapterId).toBe('ch3');
    expect(REGENT.hazards.kind).toBe('forge');
    expect(CURATOR.hazards.kind).toBe('tide');
    expect(BELLWARDEN.hazards.kind).toBe('toll');
    expect(REGENT.volley.count).toBe(5);
    expect(CURATOR.volley.count).toBe(4);
    expect(REGENT.hazards.points).toHaveLength(5);
    expect(REGENT.p3Adds).toEqual([{ kind: 'slaghusk', count: 2 }]);
    expect(REGENT.subtitleKeys.hazard).toBe('subtitle.regent.forge');
    expect(BOSSES.regent).toBe(REGENT);
    expect(ENEMIES.slaghusk.hp).toBe(112);
    expect(ENEMIES.furnaceKnight.hp).toBe(220);
    expect(ENEMIES.regent.hp).toBe(2200);
  });
});

describe('D-8 — Chapter 3 quests & settlement', () => {
  it('tracks the Chapter 3 main chain separately from earlier chapters and the proving ground', () => {
    let state = createInitialQuestState();
    expect(QUESTS.filter((q) => q.id.startsWith('q.ch3.'))).toHaveLength(4);
    expect(activeQuestsForContext(state, 'ch3').map((q) => q.id)).toEqual(['q.ch3.enter']);
    expect(activeQuestsForContext(state, true).map((q) => q.id)).toEqual([
      'q.ch1.enter',
      'q.ch2.enter',
      'q.ch3.enter',
      'q.ch4.enter',
    ]);

    // Chapter 2 progress never advances Chapter 3 quests.
    state = applyQuestEvent(state, 'enterZone', 'ch2-a').quests;
    expect(questProgress(state, 'q.ch3.enter').progress).toBe(0);

    // Entering Cindervein Mines completes the entry quest and unlocks the slag + forge quests.
    const enter = applyQuestEvent(state, 'enterZone', 'ch3-a');
    expect(enter.completed.map((q) => q.id)).toEqual(['q.ch3.enter']);
    state = enter.quests;
    expect(activeQuestsForContext(state, 'ch3').map((q) => q.id)).toEqual(['q.ch3.slag', 'q.ch3.forge']);

    // Only slagbound kills advance the slag quest.
    state = applyQuestEvent(state, 'kill', 'drowned').quests;
    expect(questProgress(state, 'q.ch3.slag').progress).toBe(0);
    for (let i = 0; i < 3; i += 1) state = applyQuestEvent(state, 'kill', 'slaghusk').quests;
    expect(questProgress(state, 'q.ch3.slag').progress).toBe(3);
    const slagDone = applyQuestEvent(state, 'kill', 'slaghusk');
    expect(slagDone.completed.map((q) => q.id)).toEqual(['q.ch3.slag']);
    state = slagDone.quests;

    // Reaching the Undermount Forge completes the forge quest and unlocks the Regent quest.
    const forge = applyQuestEvent(state, 'enterZone', 'ch3-b');
    expect(forge.completed.map((q) => q.id)).toEqual(['q.ch3.forge']);
    state = forge.quests;
    expect(activeQuestsForContext(state, 'ch3').map((q) => q.id)).toEqual(['q.ch3.regent']);

    // bossKill only counts for the matching boss.
    state = applyQuestEvent(state, 'bossKill', 'curator').quests;
    expect(questProgress(state, 'q.ch3.regent').progress).toBe(0);
    const bossDone = applyQuestEvent(state, 'bossKill', 'regent');
    expect(bossDone.completed.map((q) => q.id)).toEqual(['q.ch3.regent']);
    expect(questById('q.ch3.regent')?.reward.shard).toBe(2);
    expect(activeQuestsForContext(bossDone.quests, 'ch3')).toHaveLength(0);
    // Finishing Chapter 3 never completes the earlier chapter chains.
    expect(questProgress(bossDone.quests, 'q.ch1.bellwarden').completed).toBe(false);
    expect(questProgress(bossDone.quests, 'q.ch2.curator').completed).toBe(false);
  });

  it('grants deterministic Chapter 3 clear rewards without touching earlier chapter progress', () => {
    const build = createDefaultBuild('gloamhunter');
    const profile = createDefaultProfile();
    const chapter = { ...createDefaultChapterState(), ch1Cleared: true, ch1Clears: 2, ch2Cleared: true, ch2Clears: 1 };
    const bagBefore = profile.inventory.items.length;
    const goldBefore = profile.gold;
    const dustBefore = profile.materials.emberDust;
    const shardBefore = profile.materials.shard;

    expect(CHAPTER_REWARDS.ch3).toEqual({ gold: 360, xp: 640, emberDust: 12, shard: 6, itemIlvl: 16, convertedGold: 220 });
    expect(CHAPTER_CLEAR_REWARD.gold).toBe(150);

    const first = grantChapterClear(build, profile, chapter, 246813, 1, 'ch3');
    expect(first.chapterId).toBe('ch3');
    expect(first.chapter).toEqual({ ...chapter, ch3Cleared: true, ch3Clears: 1 });
    expect(first.chapter.ch1Clears).toBe(2);
    expect(first.chapter.ch2Clears).toBe(1);
    expect(first.reward.gold).toBe(360);
    expect(first.reward.xp).toBe(640);
    expect(first.reward.emberDust).toBe(12);
    expect(first.reward.shard).toBe(6);
    expect(first.reward.item?.rarity).toBe('rare');
    expect(first.reward.item?.ilvl).toBeGreaterThanOrEqual(16);
    expect(first.reward.convertedGold).toBe(0);
    expect(first.profile.inventory.items).toHaveLength(bagBefore + 1);
    expect(first.profile.gold).toBe(goldBefore + 360);
    expect(first.profile.materials.emberDust).toBe(dustBefore + 12);
    expect(first.profile.materials.shard).toBe(shardBefore + 6);
    // 640 XP from level 1: 60 + 105 + 150 + 195 = 510 (Lv 5, 130 XP left; level 6 needs 240).
    expect(first.build.level).toBe(5);
    expect(first.reward.levelsGained).toBe(4);

    const second = grantChapterClear(first.build, first.profile, first.chapter, 246813, 1, 'ch3');
    expect(second.chapter.ch3Clears).toBe(2);
    expect(second.chapter.ch2Clears).toBe(1);
    expect(second.reward.item?.rarity).toBe('magic');
    expect(second.profile.inventory.items).toHaveLength(bagBefore + 2);

    // Deterministic roll for the same seed / clear count, and different from the Chapter 2 roll.
    const replay = grantChapterClear(build, profile, chapter, 246813, 1, 'ch3');
    expect(replay.reward.item?.baseId).toBe(first.reward.item?.baseId);
    const asCh2 = grantChapterClear(build, profile, chapter, 246813, 1, 'ch2');
    expect(asCh2.reward.item?.baseId).not.toBe(first.reward.item?.baseId);
    expect(asCh2.chapter.ch3Clears).toBe(0);

    // Difficulty reward multiplier scales gold + XP.
    const hard = grantChapterClear(build, profile, chapter, 246813, 1.35, 'ch3');
    expect(hard.reward.gold).toBe(Math.round(360 * 1.35));
    expect(hard.reward.xp).toBe(Math.round(640 * 1.35));
  });
});
