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
import { QUESTS, questChapterId, questById } from '../../content/quests';
import { SAVE_VERSION, makeSaveData, migrateSave, parseImport, serializeSave } from '../save/saveStore';
import {
  ARENA_CH2_A,
  ARENA_CH2_B,
  ARENA_CH2_BOSS,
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

describe('D-7 — Chapter 2 zones, arenas & save compatibility', () => {
  it('extends ZoneId with the three Chapter 2 zones and maps each to its own arena', () => {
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
    for (const zone of ['ch2-a', 'ch2-b', 'ch2-boss'] as const) {
      expect(normalizeZoneId(zone)).toBe(zone);
      expect(isChapterZoneId(zone)).toBe(true);
      expect(arenaForZone(zone)).not.toBe(arenaForZone('proving'));
      expect(chapterIdOfZone(zone)).toBe('ch2');
    }
    expect(arenaForZone('ch2-a')).toBe(ARENA_CH2_A);
    expect(arenaForZone('ch2-b')).toBe(ARENA_CH2_B);
    expect(arenaForZone('ch2-boss')).toBe(ARENA_CH2_BOSS);
    expect(arenaForZone('ch2-a')).not.toBe(arenaForZone('ch1-a'));
    expect(chapterIdOfZone('ch1-a')).toBe('ch1');
    expect(chapterIdOfZone('proving')).toBeNull();
    expect(isBossZone('ch2-boss')).toBe(true);
    expect(isBossZone('ch2-a')).toBe(false);
    expect(isBossEnemyKind('curator')).toBe(true);
    expect(isBossEnemyKind('drowned')).toBe(false);
    expect(bossDefForZone('ch2-boss')).toBe(CURATOR);
    expect(bossDefForZone('ch1-boss')).toBe(BELLWARDEN);
    expect(bossDefForZone('ch2-a')).toBeNull();
    expect(bossDefForEnemyKind('curator')).toBe(CURATOR);
  });

  it('chains Chapter 2 zones a → b → boss and exposes cross-chapter transitions', () => {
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
    expect(nextChapterZone('ch2-a')).toBe('ch2-b');
    expect(nextChapterZone('ch2-b')).toBe('ch2-boss');
    expect(nextChapterZone('ch2-boss')).toBeNull();
    expect(nextChapterZone('ch1-boss')).toBeNull();
    expect(nextChapterZone('proving')).toBeNull();
    expect(nextChapterId('ch1')).toBe('ch2');
    expect(nextChapterId('ch2')).toBe('ch3');
    expect(nextChapterId('ch3')).toBe('ch4');
    expect(nextChapterId('ch4')).toBeNull();
    // Clearing a boss zone points at the next chapter's start; the final chapter has no successor.
    expect(nextChapterStart('ch1-boss')).toBe('ch2-a');
    expect(nextChapterStart('ch2-boss')).toBe('ch3-a');
    expect(nextChapterStart('ch3-boss')).toBe('ch4-a');
    expect(nextChapterStart('ch4-boss')).toBeNull();
    expect(nextChapterStart('ch1-a')).toBeNull();
    expect(chapterZoneIndex('ch2-a')).toBe(0);
    expect(chapterZoneIndex('ch2-boss')).toBe(2);
    expect(chapterZoneIndex('proving')).toBe(-1);
    expect(CHAPTER_DEFS.ch2.zones).toEqual(['ch2-a', 'ch2-b', 'ch2-boss']);
    expect(CHAPTER_DEFS.ch1.requires).toBeNull();
    expect(CHAPTER_DEFS.ch2.requires).toBe('ch1');
  });

  it('keeps every Chapter 2 arena walkable at the start, spawns, chest, boss spawn and hazard points', () => {
    for (const arena of [ARENA_CH2_A, ARENA_CH2_B, ARENA_CH2_BOSS]) {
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
    expect(collides(ARENA_CH2_BOSS, CURATOR.spawnPos.x, CURATOR.spawnPos.y, 0.8)).toBe(false);
    for (const pt of CURATOR.hazards.points) {
      expect(collides(ARENA_CH2_BOSS, pt.x, pt.y, 0.4)).toBe(false);
    }
  });

  it('tracks per-chapter clear state additively inside v4 saves', () => {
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

    // D-5 saves only have ch1 fields: ch2 / ch3 default to uncleared, still version 4.
    const legacyBase = makeSaveData({ zoneId: 'ch1-b', hub: createDefaultHubState() });
    const legacy = migrateSave({ ...legacyBase, chapter: { ch1Cleared: true, ch1Clears: 2 } });
    expect(legacy?.version).toBe(SAVE_VERSION);
    expect(legacy?.chapter).toEqual({ ...fresh, ch1Cleared: true, ch1Clears: 2 });
    expect(legacy?.zoneId).toBe('ch1-b');
    const rawLegacy = JSON.parse(serializeSave(legacyBase)) as Record<string, unknown>;
    delete rawLegacy.chapter;
    const migratedLegacy = migrateSave(rawLegacy);
    expect(migratedLegacy?.version).toBe(SAVE_VERSION);
    expect(migratedLegacy?.chapter).toEqual(fresh);

    // Chapter 2 progress normalizes and round-trips through serialize → parseImport.
    expect(normalizeChapterState({ ch2Cleared: true, ch2Clears: 3.7 })).toEqual({
      ...fresh,
      ch2Cleared: true,
      ch2Clears: 3,
    });
    expect(normalizeChapterState({ ch2Clears: 2 })).toEqual({
      ...fresh,
      ch2Cleared: true,
      ch2Clears: 2,
    });
    const inCh2 = makeSaveData({
      zoneId: 'ch2-b',
      chapter: { ...fresh, ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 2 },
    });
    const parsed = parseImport(JSON.stringify(inCh2));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.save.zoneId).toBe('ch2-b');
      expect(parsed.save.chapter).toEqual({ ...fresh, ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 2 });
    }
    // A pre-D-5 v4 save (no chapter field at all) still migrates inside v4.
    const rawOld = JSON.parse(serializeSave(makeSaveData({ zoneId: 'proving', hub: createDefaultHubState() }))) as Record<
      string,
      unknown
    >;
    delete rawOld.chapter;
    expect(migrateSave(rawOld)?.chapter).toEqual(fresh);
  });

  it('unlocks Chapter 2 only after Chapter 1 is cleared', () => {
    const fresh = createDefaultChapterState();
    expect(isChapterUnlocked(fresh, 'ch1')).toBe(true);
    expect(isChapterUnlocked(fresh, 'ch2')).toBe(false);
    expect(isChapterCleared(fresh, 'ch2')).toBe(false);
    expect(chapterClearCount(fresh, 'ch2')).toBe(0);

    const afterCh1 = { ...fresh, ch1Cleared: true, ch1Clears: 1 };
    expect(isChapterUnlocked(afterCh1, 'ch2')).toBe(true);
    expect(isChapterCleared(afterCh1, 'ch2')).toBe(false);

    const afterCh2 = { ...afterCh1, ch2Cleared: true, ch2Clears: 1 };
    expect(isChapterCleared(afterCh2, 'ch2')).toBe(true);
    expect(chapterClearCount(afterCh2, 'ch2')).toBe(1);
  });

  it('registers the Chapter 2 codex monsters and stories as known ids', () => {
    const monsterIds = CODEX_MONSTERS.map((m) => m.id);
    expect(monsterIds).toEqual(expect.arrayContaining(['drowned', 'archivist', 'curator']));
    const storyIds = CODEX_STORY.map((s) => s.id);
    expect(storyIds).toEqual(expect.arrayContaining(['saltmere', 'tideindex']));
    const hub = normalizeHubState({
      codex: { monsters: ['drowned', 'archivist', 'curator', 'bogus'], legendaries: [], story: ['saltmere', 'tideindex', 'nope'] },
    });
    expect(hub.codex.monsters).toEqual(['drowned', 'archivist', 'curator']);
    expect(hub.codex.story).toEqual(['saltmere', 'tideindex']);
  });
});

describe('D-7 — Chapter 2 encounters & boss', () => {
  it('spawns the Chapter 2 wave tables and chains ch2-a → ch2-b → ch2-boss through zone-clear', () => {
    const simA = new GameSim({ seed: 17, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch2-a' });
    priv<{ autoWaves: boolean }>(simA).autoWaves = true;
    expect(simA.arena).toBe(ARENA_CH2_A);
    expect(simA.chapterWavesTotal).toBe(CHAPTER_ENCOUNTERS['ch2-a'].length);
    const eventsA: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(simA).startWave();
      expect(simA.waveState).toBe('active');
      const expected = CHAPTER_ENCOUNTERS['ch2-a'][wave - 1]!.enemies.reduce((n, g) => n + g.count, 0);
      expect(simA.enemies).toHaveLength(expected);
      expect(simA.enemies.some((e) => e.kind === 'drowned')).toBe(true);
      for (const e of [...simA.enemies]) eventsA.push(...killEnemy(simA, e));
      simA.step(DT, input());
      eventsA.push(...simA.drainEvents());
    }
    expect(eventsA.find((e) => e.type === 'zone-clear')).toEqual({ type: 'zone-clear', zone: 'ch2-a', next: 'ch2-b' });
    expect(simA.encounterCleared).toBe(true);
    stepFrames(simA, 30);
    expect(simA.enemies).toHaveLength(0);

    const simB = new GameSim({ seed: 19, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch2-b' });
    priv<{ autoWaves: boolean }>(simB).autoWaves = true;
    expect(simB.arena).toBe(ARENA_CH2_B);
    const eventsB: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(simB).startWave();
      if (wave >= 2) expect(simB.enemies.some((e) => e.kind === 'archivist')).toBe(true);
      else expect(simB.enemies.some((e) => e.kind === 'drowned')).toBe(true);
      for (const e of [...simB.enemies]) eventsB.push(...killEnemy(simB, e));
      simB.step(DT, input());
      eventsB.push(...simB.drainEvents());
    }
    expect(eventsB.find((e) => e.type === 'zone-clear')).toEqual({ type: 'zone-clear', zone: 'ch2-b', next: 'ch2-boss' });
  });

  it('spawns the Tidebound Curator in the abyss and never clears through an empty-wave check', () => {
    const sim = new GameSim({ seed: 23, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch2-boss' });
    expect(sim.arena).toBe(ARENA_CH2_BOSS);
    priv<{ startWave(): void }>(sim).startWave();
    const boss = sim.getBossEnemy();
    expect(boss?.kind).toBe('curator');
    expect(boss?.hp).toBe(Math.round(ENEMIES.curator.hp));
    expect(sim.boss?.bossId).toBe('curator');
    expect(sim.boss?.phase).toBe(1);
    expect(sim.chapterWavesTotal).toBe(1);
    stepFrames(sim, 5);
    expect(sim.encounterCleared).toBe(false);
    // Boss HP is not scaled by wave scaling in the boss arena.
    expect(ENEMIES.curator.hp).toBe(1680);
    expect(ENEMIES.curator.hp).toBeGreaterThan(ENEMIES.bellwarden.hp);
  });

  it('telegraphs, strikes, shifts phases, spawns tide hazards & p3 adds, and emits boss-defeated', () => {
    const sim = new GameSim({ seed: 29, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch2-boss' });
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
      expect(tele.boss).toBe('curator');
      expect(tele.phase).toBe(1);
      expect(tele.attack).toBe('slam');
    }
    expect(rt.zones.length).toBeGreaterThan(0);
    const hpBefore = sim.player.hp;
    const resolveEvents = stepFrames(sim, 80);
    const strike = resolveEvents.find((e) => e.type === 'boss-strike');
    expect(strike).toBeDefined();
    if (strike && strike.type === 'boss-strike') expect(strike.boss).toBe('curator');
    expect(sim.player.hp).toBeLessThan(hpBefore);

    // The Curator's volley is data-driven: 4 circles (Bellwarden has 3).
    priv<{ beginBossAttack(e: EnemyState, r: BossRuntime, attack: string): void }>(sim).beginBossAttack(boss, rt, 'volley');
    expect(rt.zones.filter((z) => z.kind === 'volley')).toHaveLength(4);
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
      expect(phaseEv.boss).toBe('curator');
      expect(phaseEv.phase).toBe(2);
    }
    expect(rt.phase).toBe(2);
    rt.phaseShift = 0;
    rt.hazardTimer = 0.01;
    rt.cooldown = 99;
    evs = stepFrames(sim, 3);
    const tideTele = evs.find((e) => e.type === 'boss-telegraph' && e.attack === 'tide');
    expect(tideTele).toBeDefined();
    if (tideTele && tideTele.type === 'boss-telegraph') {
      expect(tideTele.boss).toBe('curator');
      expect(tideTele.phase).toBe(2);
      expect(tideTele.pos).toEqual(CURATOR.hazards.points[0]);
    }
    expect(rt.zones.some((z) => z.kind === 'tide')).toBe(true);
    // Let the tide sigil resolve (no extra attacks: cooldown is parked at 99).
    const tideResolve = stepFrames(sim, 70);
    expect(tideResolve.some((e) => e.type === 'boss-strike' && e.attack === 'tide')).toBe(true);

    // Cross 33% → phase 3 + two tide-drowned reinforcements.
    helper.damageEnemy(boss, boss.maxHp * 0.36, 'basic', { heavy: false, knockback: 0, stun: 0 });
    evs = sim.drainEvents();
    phaseEv = evs.find((e) => e.type === 'boss-phase');
    expect(phaseEv && phaseEv.type === 'boss-phase' && phaseEv.phase).toBe(3);
    expect(rt.phase).toBe(3);
    const adds = sim.enemies.filter((e) => e.kind === 'drowned');
    expect(adds).toHaveLength(2);
    // Phase 3 hazards cycle through all four points.
    rt.phaseShift = 0;
    rt.zones = [];
    rt.hazardIndex = 0;
    const hazardPoints: (readonly [number, number])[] = [];
    for (let i = 0; i < 4; i += 1) {
      rt.hazardTimer = 0.01;
      const e = stepFrames(sim, 2).find((x) => x.type === 'boss-telegraph' && x.attack === 'tide');
      if (e && e.type === 'boss-telegraph') hazardPoints.push([e.pos.x, e.pos.y]);
    }
    expect(hazardPoints).toHaveLength(4);
    expect(new Set(hazardPoints.map((p) => p.join(','))).size).toBe(4);

    // Defeat: boss-defeated carries the boss id; runtime clears; no zone-clear is emitted.
    sim.player.iframes = 5;
    const defeat = killEnemy(sim, boss);
    const defeated = defeat.find((e) => e.type === 'boss-defeated');
    expect(defeated).toBeDefined();
    if (defeated && defeated.type === 'boss-defeated') expect(defeated.boss).toBe('curator');
    expect(sim.boss).toBeNull();
    expect(sim.encounterCleared).toBe(true);
    stepFrames(sim, 3);
    expect(sim.drainEvents().some((e) => e.type === 'zone-clear')).toBe(false);
  });

  it('gives the Chapter 2 enemies distinct attack patterns (cone vs telegraphed circle) and XP', () => {
    const sim = new GameSim({ seed: 31, autoWaves: false, firstWaveDelay: 999 });
    sim.player.pos = { x: 16, y: 13 };
    const drowned = sim.spawnEnemy('drowned', { x: 16, y: 14.3 }, 1, 0, false);
    const archivist = sim.spawnEnemy('archivist', { x: 16, y: 17.6 }, 1, 0, false);
    drowned.attackCooldown = 0;
    archivist.attackCooldown = 0;
    sim.step(DT, input());
    expect(drowned.attackKind).toBe('drownedSlash');
    expect(drowned.state).toBe('windup');
    expect(drowned.telegraph?.shape).toBe('cone');
    expect(archivist.attackKind).toBe('archivistSlam');
    expect(archivist.telegraph?.shape).toBe('circle');
    expect(archivist.telegraph?.radius).toBe(ENEMIES.archivist.slam.radius);
    const events = stepFrames(sim, 75);
    const strikes = events.filter((e) => e.type === 'enemy-strike');
    const drownedStrike = strikes.find((e) => e.type === 'enemy-strike' && e.kind === 'drownedSlash');
    const archivistStrike = strikes.find((e) => e.type === 'enemy-strike' && e.kind === 'archivistSlam');
    expect(drownedStrike).toBeDefined();
    expect(archivistStrike).toBeDefined();
    if (archivistStrike && archivistStrike.type === 'enemy-strike') {
      expect(archivistStrike.arcRad).toBe(0);
      expect(archivistStrike.radius).toBe(ENEMIES.archivist.slam.radius);
    }
    // Regular Chapter 2 enemies are not boss-capped by crowd control.
    priv<{ stunEnemy(e: EnemyState, d: number): void }>(sim).stunEnemy(drowned, 1.5);
    expect(drowned.state).toBe('stunned');
    expect(drowned.stateTimer).toBe(1.5);

    expect(enemyXp('drowned', 1)).toBe(26);
    expect(enemyXp('archivist', 1)).toBe(44);
    expect(enemyXp('curator', 1)).toBe(240);
    expect(ENEMIES.drowned.slash.windup).toBeLessThan(ENEMIES.archivist.slam.windup);
  });

  it('defines the Curator boss data separately from the Bellwarden', () => {
    expect(CURATOR.id).toBe('curator');
    expect(CURATOR.chapterId).toBe('ch2');
    expect(CURATOR.hazards.kind).toBe('tide');
    expect(BELLWARDEN.hazards.kind).toBe('toll');
    expect(CURATOR.volley.count).toBe(4);
    expect(BELLWARDEN.volley.count).toBe(3);
    expect(CURATOR.hazards.points.length).toBeGreaterThan(BELLWARDEN.hazards.points.length);
    expect(BOSSES.curator).toBe(CURATOR);
    expect(BOSSES.bellwarden).toBe(BELLWARDEN);
    expect(CURATOR.p3Adds).toEqual([{ kind: 'drowned', count: 2 }]);
    expect(CURATOR.subtitleKeys.hazard).not.toBe(BELLWARDEN.subtitleKeys.hazard);
  });
});

describe('D-7 — Chapter 2 quests & settlement', () => {
  it('tracks the Chapter 2 main chain separately from Chapter 1 and the proving ground', () => {
    let state = createInitialQuestState();
    expect(QUESTS.filter((q) => q.id.startsWith('q.ch2.'))).toHaveLength(4);
    expect(activeQuestsForContext(state, 'ch2').map((q) => q.id)).toEqual(['q.ch2.enter']);
    expect(activeQuestsForContext(state, 'ch1').map((q) => q.id)).toEqual(['q.ch1.enter']);
    expect(activeQuestsForContext(state, false).map((q) => q.id)).toEqual(['q.firstBlood', 'q.ironClad', 'q.emberTrial']);
    expect(activeQuestsForContext(state, true).map((q) => q.id)).toEqual(['q.ch1.enter', 'q.ch2.enter', 'q.ch3.enter', 'q.ch4.enter']);
    expect(questChapterId(questById('q.ch2.curator')!)).toBe('ch2');
    expect(questChapterId(questById('q.ch1.enter')!)).toBe('ch1');
    expect(questChapterId(questById('q.firstBlood')!)).toBeNull();

    // Chapter 1 progress never advances Chapter 2 quests.
    state = applyQuestEvent(state, 'enterZone', 'ch1-a').quests;
    expect(questProgress(state, 'q.ch2.enter').progress).toBe(0);

    // Entering Misttide Marsh completes the entry quest and unlocks the drowned + archive quests.
    const enter = applyQuestEvent(state, 'enterZone', 'ch2-a');
    expect(enter.completed.map((q) => q.id)).toEqual(['q.ch2.enter']);
    state = enter.quests;
    expect(activeQuestsForContext(state, 'ch2').map((q) => q.id)).toEqual(['q.ch2.drowned', 'q.ch2.archive']);

    // Only tide-drowned kills advance the drown quest.
    state = applyQuestEvent(state, 'kill', 'thrall').quests;
    expect(questProgress(state, 'q.ch2.drowned').progress).toBe(0);
    for (let i = 0; i < 3; i += 1) state = applyQuestEvent(state, 'kill', 'drowned').quests;
    expect(questProgress(state, 'q.ch2.drowned').progress).toBe(3);
    const drownedDone = applyQuestEvent(state, 'kill', 'drowned');
    expect(drownedDone.completed.map((q) => q.id)).toEqual(['q.ch2.drowned']);
    state = drownedDone.quests;

    // Reaching the Drowned Archive completes the archive quest and unlocks the Curator quest.
    const archive = applyQuestEvent(state, 'enterZone', 'ch2-b');
    expect(archive.completed.map((q) => q.id)).toEqual(['q.ch2.archive']);
    state = archive.quests;
    expect(activeQuestsForContext(state, 'ch2').map((q) => q.id)).toEqual(['q.ch2.curator']);

    // bossKill only counts for the matching boss.
    state = applyQuestEvent(state, 'bossKill', 'bellwarden').quests;
    expect(questProgress(state, 'q.ch2.curator').progress).toBe(0);
    const bossDone = applyQuestEvent(state, 'bossKill', 'curator');
    expect(bossDone.completed.map((q) => q.id)).toEqual(['q.ch2.curator']);
    expect(questById('q.ch2.curator')?.reward.shard).toBe(2);
    expect(activeQuestsForContext(bossDone.quests, 'ch2')).toHaveLength(0);
    // Finishing Chapter 2 never completes the rest of the Chapter 1 chain.
    expect(questProgress(bossDone.quests, 'q.ch1.bellwarden').completed).toBe(false);
    expect(questProgress(bossDone.quests, 'q.ch1.chapel').completed).toBe(false);
  });

  it('grants deterministic Chapter 2 clear rewards without touching Chapter 1 progress', () => {
    const build = createDefaultBuild('cinderweaver');
    const profile = createDefaultProfile();
    const chapter = { ...createDefaultChapterState(), ch1Cleared: true, ch1Clears: 2 };
    const bagBefore = profile.inventory.items.length;
    const goldBefore = profile.gold;
    const dustBefore = profile.materials.emberDust;
    const shardBefore = profile.materials.shard;

    expect(CHAPTER_REWARDS.ch2).toEqual({ gold: 240, xp: 420, emberDust: 9, shard: 4, itemIlvl: 12, convertedGold: 160 });
    expect(CHAPTER_CLEAR_REWARD.gold).toBe(150);

    const first = grantChapterClear(build, profile, chapter, 654321, 1, 'ch2');
    expect(first.chapterId).toBe('ch2');
    expect(first.chapter).toEqual({ ...chapter, ch2Cleared: true, ch2Clears: 1 });
    expect(first.reward.gold).toBe(240);
    expect(first.reward.xp).toBe(420);
    expect(first.reward.emberDust).toBe(9);
    expect(first.reward.shard).toBe(4);
    expect(first.reward.item?.rarity).toBe('rare');
    expect(first.reward.item?.ilvl).toBeGreaterThanOrEqual(12);
    expect(first.reward.convertedGold).toBe(0);
    expect(first.profile.inventory.items).toHaveLength(bagBefore + 1);
    expect(first.profile.gold).toBe(goldBefore + 240);
    expect(first.profile.materials.emberDust).toBe(dustBefore + 9);
    expect(first.profile.materials.shard).toBe(shardBefore + 4);
    // 420 XP from level 1: 60 → Lv 2, 105 → Lv 3, 150 → Lv 4 (105 XP left).
    expect(first.build.level).toBe(4);
    expect(first.reward.levelsGained).toBe(3);

    const second = grantChapterClear(first.build, first.profile, first.chapter, 654321, 1, 'ch2');
    expect(second.chapter.ch2Clears).toBe(2);
    expect(second.chapter.ch1Clears).toBe(2);
    expect(second.reward.item?.rarity).toBe('magic');
    expect(second.profile.inventory.items).toHaveLength(bagBefore + 2);

    // Deterministic roll for the same seed / clear count, and different from the Chapter 1 roll.
    const replay = grantChapterClear(build, profile, chapter, 654321, 1, 'ch2');
    expect(replay.reward.item?.baseId).toBe(first.reward.item?.baseId);
    const asCh1 = grantChapterClear(build, profile, chapter, 654321, 1, 'ch1');
    expect(asCh1.reward.item?.baseId).not.toBe(first.reward.item?.baseId);
    expect(asCh1.chapter.ch2Clears).toBe(0);

    // Difficulty reward multiplier scales gold + XP.
    const hard = grantChapterClear(build, profile, chapter, 654321, 1.35, 'ch2');
    expect(hard.reward.gold).toBe(Math.round(240 * 1.35));
    expect(hard.reward.xp).toBe(Math.round(420 * 1.35));
  });
});
