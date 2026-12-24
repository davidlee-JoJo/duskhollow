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
  HOLLOW_SOVEREIGN,
  REGENT,
  bossDefForEnemyKind,
  bossDefForZone,
  chapterIdOfZone,
  isBossEnemyKind,
  isBossZone,
  isChapterZoneId,
} from '../../content/chapter';
import { ENEMIES } from '../../content/combat';
import { ENDINGS, ENDING_IDS, endingById, isEndingId, type EndingId } from '../../content/endings';
import { CODEX_MONSTERS, CODEX_STORY } from '../../content/hub';
import { translate } from '../../content/locales';
import { enemyXp } from '../../content/progression';
import { QUESTS, questById } from '../../content/quests';
import { SAVE_VERSION, makeSaveData, migrateSave, parseImport } from '../save/saveStore';
import {
  ARENA_CH4_A,
  ARENA_CH4_B,
  ARENA_CH4_BOSS,
  arenaForZone,
  collides,
} from './arena';
import {
  chapterClearCount,
  chapterZoneIndex,
  createDefaultChapterState,
  endingCount,
  grantChapterClear,
  hasEnding,
  isChapterCleared,
  isChapterUnlocked,
  nextChapterId,
  nextChapterStart,
  nextChapterZone,
  normalizeChapterState,
  recordEnding,
} from './chapter';
import { GameSim } from './GameSim';
import { createDefaultHubState, normalizeHubState, normalizeZoneId, ZONE_IDS } from './hub';
import { createDefaultProfile } from './inventory';
import { activeQuestsForContext, applyQuestEvent, createInitialQuestState, questProgress } from './quests';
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

describe('D-9 — Chapter 4 zones, arenas & save compatibility', () => {
  it('extends ZoneId with the three Chapter 4 zones and maps each to its own arena', () => {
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
    expect(ZONE_IDS).toHaveLength(15);
    for (const zone of ['ch4-a', 'ch4-b', 'ch4-boss'] as const) {
      expect(normalizeZoneId(zone)).toBe(zone);
      expect(isChapterZoneId(zone)).toBe(true);
      expect(arenaForZone(zone)).not.toBe(arenaForZone('proving'));
      expect(chapterIdOfZone(zone)).toBe('ch4');
    }
    expect(arenaForZone('ch4-a')).toBe(ARENA_CH4_A);
    expect(arenaForZone('ch4-b')).toBe(ARENA_CH4_B);
    expect(arenaForZone('ch4-boss')).toBe(ARENA_CH4_BOSS);
    expect(arenaForZone('ch4-a')).not.toBe(arenaForZone('ch3-a'));
    expect(isBossZone('ch4-boss')).toBe(true);
    expect(isBossZone('ch4-a')).toBe(false);
    expect(isBossEnemyKind('sovereign')).toBe(true);
    expect(isBossEnemyKind('hollowSentinel')).toBe(false);
    expect(isBossEnemyKind('eclipseAcolyte')).toBe(false);
    expect(bossDefForZone('ch4-boss')).toBe(HOLLOW_SOVEREIGN);
    expect(bossDefForZone('ch4-a')).toBeNull();
    expect(bossDefForEnemyKind('sovereign')).toBe(HOLLOW_SOVEREIGN);
    expect(bossDefForEnemyKind('hollowSentinel')).toBeNull();
    expect(bossDefForEnemyKind('eclipseAcolyte')).toBeNull();
  });

  it('chains Chapter 4 zones a → b → boss and closes the campaign chapter sequence', () => {
    expect(CHAPTER_ZONE_IDS).toHaveLength(12);
    expect(CHAPTER_ZONE_IDS.slice(9)).toEqual(['ch4-a', 'ch4-b', 'ch4-boss']);
    expect(nextChapterZone('ch4-a')).toBe('ch4-b');
    expect(nextChapterZone('ch4-b')).toBe('ch4-boss');
    expect(nextChapterZone('ch4-boss')).toBeNull();
    expect(nextChapterId('ch3')).toBe('ch4');
    expect(nextChapterId('ch4')).toBeNull();
    // Clearing Chapter 3's boss points at the Chapter 4 start; Chapter 4 is the final chapter.
    expect(nextChapterStart('ch3-boss')).toBe('ch4-a');
    expect(nextChapterStart('ch4-boss')).toBeNull();
    expect(nextChapterStart('ch4-a')).toBeNull();
    expect(chapterZoneIndex('ch4-a')).toBe(0);
    expect(chapterZoneIndex('ch4-boss')).toBe(2);
    expect(CHAPTER_DEFS.ch4.zones).toEqual(['ch4-a', 'ch4-b', 'ch4-boss']);
    expect(CHAPTER_DEFS.ch4.requires).toBe('ch3');
    expect(CHAPTER_DEFS.ch4.boss).toBe(HOLLOW_SOVEREIGN);
    expect(CHAPTER_DEFS.ch4.reward).toBe(CHAPTER_REWARDS.ch4);
    expect(CHAPTER_DEFS.ch4.bannerKey).toBe('banner.ch4Complete');
    expect(CHAPTER_DEFS.ch4.codexStory).toEqual(['lastbastion', 'firstflame']);
    expect(CHAPTER_DEFS.ch4.gateKeys).toEqual({ label: 'hub.gate.ch4', sub: 'hub.gate.ch4Sub' });
    expect(CHAPTER_DEFS.ch1.requires).toBeNull();
    expect(CHAPTER_DEFS.ch4.order).toBe(3);
  });

  it('keeps every Chapter 4 arena walkable at the start, spawns, chest, boss spawn and hazard points', () => {
    for (const arena of [ARENA_CH4_A, ARENA_CH4_B, ARENA_CH4_BOSS]) {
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
    expect(collides(ARENA_CH4_BOSS, HOLLOW_SOVEREIGN.spawnPos.x, HOLLOW_SOVEREIGN.spawnPos.y, 0.8)).toBe(false);
    for (const pt of HOLLOW_SOVEREIGN.hazards.points) {
      expect(collides(ARENA_CH4_BOSS, pt.x, pt.y, 0.4)).toBe(false);
    }
  });

  it('tracks Chapter 4 clears and ending fields additively inside v4 saves', () => {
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

    // A D-8 save that only has ch1–ch3 fields migrates inside v4 with ch4 + ending defaults.
    const legacyBase = makeSaveData({ zoneId: 'ch3-boss', hub: createDefaultHubState() });
    const legacy = migrateSave({
      ...legacyBase,
      chapter: { ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 1, ch3Cleared: true, ch3Clears: 2 },
    });
    expect(legacy?.version).toBe(SAVE_VERSION);
    expect(legacy?.zoneId).toBe('ch3-boss');
    expect(legacy?.chapter).toEqual({
      ...fresh,
      ch1Cleared: true,
      ch1Clears: 1,
      ch2Cleared: true,
      ch2Clears: 1,
      ch3Cleared: true,
      ch3Clears: 2,
    });

    // Chapter 4 clears normalize and round-trip through serialize → parseImport.
    expect(normalizeChapterState({ ch4Cleared: true, ch4Clears: 2.8 })).toEqual({
      ...fresh,
      ch4Cleared: true,
      ch4Clears: 2,
    });
    expect(normalizeChapterState({ ch4Clears: 1 })).toEqual({ ...fresh, ch4Cleared: true, ch4Clears: 1 });
    const inCh4 = makeSaveData({
      zoneId: 'ch4-boss',
      chapter: { ...fresh, ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 1, ch3Cleared: true, ch3Clears: 1, ch4Cleared: true, ch4Clears: 1 },
    });
    const parsed = parseImport(JSON.stringify(inCh4));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.save.zoneId).toBe('ch4-boss');
      expect(parsed.save.chapter.ch4Cleared).toBe(true);
      expect(parsed.save.chapter.ch4Clears).toBe(1);
      expect(parsed.save.version).toBe(4);
    }
  });

  it('unlocks Chapter 4 only after Chapter 3 is cleared', () => {
    const fresh = createDefaultChapterState();
    expect(isChapterUnlocked(fresh, 'ch4')).toBe(false);
    expect(isChapterCleared(fresh, 'ch4')).toBe(false);
    expect(chapterClearCount(fresh, 'ch4')).toBe(0);

    const afterCh2 = { ...fresh, ch1Cleared: true, ch1Clears: 1, ch2Cleared: true, ch2Clears: 1 };
    expect(isChapterUnlocked(afterCh2, 'ch4')).toBe(false);
    const afterCh3 = { ...afterCh2, ch3Cleared: true, ch3Clears: 1 };
    expect(isChapterUnlocked(afterCh3, 'ch4')).toBe(true);
    expect(isChapterCleared(afterCh3, 'ch4')).toBe(false);

    const afterCh4 = { ...afterCh3, ch4Cleared: true, ch4Clears: 1 };
    expect(isChapterCleared(afterCh4, 'ch4')).toBe(true);
    expect(chapterClearCount(afterCh4, 'ch4')).toBe(1);
  });

  it('records ending choices in ChapterState (latest + collected set) and normalizes them safely', () => {
    const fresh = createDefaultChapterState();
    expect(endingCount(fresh)).toBe(0);
    expect(hasEnding(fresh, 'rekindle')).toBe(false);
    expect(recordEnding(fresh, 'rekindle')).toEqual({ ...fresh, ending: 'rekindle', endings: ['rekindle'] });

    const once = recordEnding(fresh, 'rekindle');
    expect(recordEnding(once, 'rekindle')).toBe(once); // idempotent
    const twice = recordEnding(once, 'shatter');
    expect(twice.ending).toBe('shatter');
    expect(twice.endings).toEqual(['rekindle', 'shatter']);
    expect(endingCount(twice)).toBe(2);
    expect(hasEnding(twice, 'rekindle')).toBe(true);
    expect(hasEnding(twice, 'bear')).toBe(false);

    const all = recordEnding(twice, 'bear');
    expect(all.endings).toEqual(['rekindle', 'shatter', 'bear']);
    // Re-picking an old ending updates `ending` without duplicating the collection entry.
    const repick = recordEnding(all, 'rekindle');
    expect(repick.ending).toBe('rekindle');
    expect(repick.endings).toEqual(['rekindle', 'shatter', 'bear']);

    // Persistence normalization: drops unknown ids, de-dupes, keeps canonical order, adds ending to endings.
    expect(normalizeChapterState({ ending: 'shatter', endings: ['bear', 'shatter', 'bear', 'nope'] })).toEqual({
      ...fresh,
      ending: 'shatter',
      endings: ['shatter', 'bear'],
    });
    expect(normalizeChapterState({ ending: 'bogus', endings: ['rekindle', 42] })).toEqual({
      ...fresh,
      ending: null,
      endings: ['rekindle'],
    });
    expect(normalizeChapterState({ ending: 'bear', endings: [] })).toEqual({
      ...fresh,
      ending: 'bear',
      endings: ['bear'],
    });
  });

  it('registers the Chapter 4 content, codex ids and ending definitions', () => {
    expect(CODEX_MONSTERS).toHaveLength(14);
    expect(CODEX_STORY).toHaveLength(9);
    const monsterIds = CODEX_MONSTERS.map((m) => m.id);
    expect(monsterIds).toEqual(expect.arrayContaining(['hollowSentinel', 'eclipseAcolyte', 'sovereign']));
    const storyIds = CODEX_STORY.map((s) => s.id);
    expect(storyIds).toEqual(expect.arrayContaining(['lastbastion', 'firstflame']));
    const hub = normalizeHubState({
      codex: {
        monsters: ['hollowSentinel', 'eclipseAcolyte', 'sovereign', 'nope'],
        legendaries: [],
        story: ['lastbastion', 'firstflame', 'x'],
      },
    });
    expect(hub.codex.monsters).toEqual(['hollowSentinel', 'eclipseAcolyte', 'sovereign']);
    expect(hub.codex.story).toEqual(['lastbastion', 'firstflame']);

    expect(ENDING_IDS).toEqual(['rekindle', 'shatter', 'bear']);
    for (const id of ENDING_IDS) {
      const def = ENDINGS[id];
      expect(def.id).toBe(id);
      expect(def.art).toBe(`ending-${id}.jpg`);
      expect(endingById(id)).toBe(def);
      // Every locale key exists in zh-TW and en (translate falls back only when a key is missing).
      for (const locale of ['zh-TW', 'en'] as const) {
        for (const key of [def.nameKey, def.titleKey, def.summaryKey, def.bodyKey]) {
          expect(translate(locale, key)).not.toBe(key);
        }
      }
    }
    expect(isEndingId('rekindle')).toBe(true);
    expect(isEndingId('bear')).toBe(true);
    expect(isEndingId('ascend')).toBe(false);
    expect(isEndingId(null)).toBe(false);
    expect(endingById('nope')).toBeNull();
  });
});

describe('D-9 — Chapter 4 encounters & boss', () => {
  it('spawns the Chapter 4 wave tables and chains ch4-a → ch4-b → ch4-boss through zone-clear', () => {
    const simA = new GameSim({ seed: 61, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch4-a' });
    priv<{ autoWaves: boolean }>(simA).autoWaves = true;
    expect(simA.arena).toBe(ARENA_CH4_A);
    expect(simA.chapterWavesTotal).toBe(CHAPTER_ENCOUNTERS['ch4-a'].length);
    const eventsA: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(simA).startWave();
      expect(simA.waveState).toBe('active');
      const expected = CHAPTER_ENCOUNTERS['ch4-a'][wave - 1]!.enemies.reduce((n, g) => n + g.count, 0);
      expect(simA.enemies).toHaveLength(expected);
      expect(simA.enemies.some((e) => e.kind === 'hollowSentinel')).toBe(true);
      if (wave >= 2) expect(simA.enemies.some((e) => e.kind === 'eclipseAcolyte')).toBe(true);
      for (const e of [...simA.enemies]) eventsA.push(...killEnemy(simA, e));
      simA.step(DT, input());
      eventsA.push(...simA.drainEvents());
    }
    expect(eventsA.find((e) => e.type === 'zone-clear')).toEqual({ type: 'zone-clear', zone: 'ch4-a', next: 'ch4-b' });
    expect(simA.encounterCleared).toBe(true);
    stepFrames(simA, 30);
    expect(simA.enemies).toHaveLength(0);

    const simB = new GameSim({ seed: 63, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch4-b' });
    priv<{ autoWaves: boolean }>(simB).autoWaves = true;
    expect(simB.arena).toBe(ARENA_CH4_B);
    const eventsB: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(simB).startWave();
      expect(simB.enemies.some((e) => e.kind === 'eclipseAcolyte')).toBe(true);
      expect(simB.enemies.some((e) => e.kind === 'hollowSentinel')).toBe(true);
      for (const e of [...simB.enemies]) eventsB.push(...killEnemy(simB, e));
      simB.step(DT, input());
      eventsB.push(...simB.drainEvents());
    }
    expect(eventsB.find((e) => e.type === 'zone-clear')).toEqual({ type: 'zone-clear', zone: 'ch4-b', next: 'ch4-boss' });
  });

  it('spawns the Hollow Sovereign in the Ashen Throne and never clears through an empty-wave check', () => {
    const sim = new GameSim({ seed: 67, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch4-boss' });
    expect(sim.arena).toBe(ARENA_CH4_BOSS);
    priv<{ startWave(): void }>(sim).startWave();
    const boss = sim.getBossEnemy();
    expect(boss?.kind).toBe('sovereign');
    expect(boss?.hp).toBe(Math.round(ENEMIES.sovereign.hp));
    expect(boss?.hp).toBe(2800);
    expect(sim.boss?.bossId).toBe('sovereign');
    expect(sim.boss?.phase).toBe(1);
    expect(sim.chapterWavesTotal).toBe(1);
    stepFrames(sim, 5);
    expect(sim.encounterCleared).toBe(false);
    expect(ENEMIES.sovereign.hp).toBeGreaterThan(ENEMIES.regent.hp);
  });

  it('telegraphs, strikes, shifts phases, spawns eclipse marks & p3 adds, and emits boss-defeated', () => {
    const sim = new GameSim({ seed: 71, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch4-boss' });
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
      expect(tele.boss).toBe('sovereign');
      expect(tele.phase).toBe(1);
      expect(tele.attack).toBe('slam');
    }
    expect(rt.zones.length).toBeGreaterThan(0);
    const hpBefore = sim.player.hp;
    const resolveEvents = stepFrames(sim, 80);
    const strike = resolveEvents.find((e) => e.type === 'boss-strike');
    expect(strike).toBeDefined();
    if (strike && strike.type === 'boss-strike') expect(strike.boss).toBe('sovereign');
    expect(sim.player.hp).toBeLessThan(hpBefore);

    // The Sovereign's volley is data-driven: 6 circles (Bellwarden 3, Curator 4, Regent 5).
    priv<{ beginBossAttack(e: EnemyState, r: BossRuntime, attack: string): void }>(sim).beginBossAttack(boss, rt, 'volley');
    expect(rt.zones.filter((z) => z.kind === 'volley')).toHaveLength(6);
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
      expect(phaseEv.boss).toBe('sovereign');
      expect(phaseEv.phase).toBe(2);
    }
    expect(rt.phase).toBe(2);
    rt.phaseShift = 0;
    rt.hazardTimer = 0.01;
    rt.cooldown = 99;
    evs = stepFrames(sim, 3);
    const eclipseTele = evs.find((e) => e.type === 'boss-telegraph' && e.attack === 'eclipse');
    expect(eclipseTele).toBeDefined();
    if (eclipseTele && eclipseTele.type === 'boss-telegraph') {
      expect(eclipseTele.boss).toBe('sovereign');
      expect(eclipseTele.phase).toBe(2);
      expect(eclipseTele.pos).toEqual(HOLLOW_SOVEREIGN.hazards.points[0]);
      expect(eclipseTele.radius).toBe(HOLLOW_SOVEREIGN.hazards.radius);
    }
    expect(rt.zones.some((z) => z.kind === 'eclipse')).toBe(true);
    const eclipseResolve = stepFrames(sim, 70);
    expect(eclipseResolve.some((e) => e.type === 'boss-strike' && e.attack === 'eclipse')).toBe(true);

    // Cross 33% → phase 3 + two hollow sentinel reinforcements.
    helper.damageEnemy(boss, boss.maxHp * 0.36, 'basic', { heavy: false, knockback: 0, stun: 0 });
    evs = sim.drainEvents();
    phaseEv = evs.find((e) => e.type === 'boss-phase');
    expect(phaseEv && phaseEv.type === 'boss-phase' && phaseEv.phase).toBe(3);
    expect(rt.phase).toBe(3);
    const adds = sim.enemies.filter((e) => e.kind === 'hollowSentinel');
    expect(adds).toHaveLength(2);
    // Phase 3 hazards cycle through all five eclipse points.
    rt.phaseShift = 0;
    rt.zones = [];
    rt.hazardIndex = 0;
    const hazardPoints: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      rt.hazardTimer = 0.01;
      const e = stepFrames(sim, 2).find((x) => x.type === 'boss-telegraph' && x.attack === 'eclipse');
      if (e && e.type === 'boss-telegraph') hazardPoints.push(`${e.pos.x},${e.pos.y}`);
    }
    expect(hazardPoints).toHaveLength(5);
    expect(new Set(hazardPoints).size).toBe(5);

    // Defeat: boss-defeated carries the boss id; runtime clears; no zone-clear is emitted.
    sim.player.iframes = 5;
    const defeat = killEnemy(sim, boss);
    const defeated = defeat.find((e) => e.type === 'boss-defeated');
    expect(defeated).toBeDefined();
    if (defeated && defeated.type === 'boss-defeated') expect(defeated.boss).toBe('sovereign');
    expect(sim.boss).toBeNull();
    expect(sim.encounterCleared).toBe(true);
    stepFrames(sim, 3);
    expect(sim.drainEvents().some((e) => e.type === 'zone-clear')).toBe(false);
  });

  it('gives the Chapter 4 enemies distinct attack patterns (cone vs telegraphed circle) and XP', () => {
    const sim = new GameSim({ seed: 73, autoWaves: false, firstWaveDelay: 999 });
    sim.player.pos = { x: 16, y: 13 };
    const sentinel = sim.spawnEnemy('hollowSentinel', { x: 16, y: 14.3 }, 1, 0, false);
    const acolyte = sim.spawnEnemy('eclipseAcolyte', { x: 16, y: 17.6 }, 1, 0, false);
    sentinel.attackCooldown = 0;
    acolyte.attackCooldown = 0;
    sim.step(DT, input());
    expect(sentinel.attackKind).toBe('sentinelSlash');
    expect(sentinel.state).toBe('windup');
    expect(sentinel.telegraph?.shape).toBe('cone');
    expect(acolyte.attackKind).toBe('eclipseSlam');
    expect(acolyte.state).toBe('windup');
    expect(acolyte.telegraph?.shape).toBe('circle');
    expect(acolyte.telegraph?.radius).toBe(ENEMIES.eclipseAcolyte.slam.radius);
    const events = stepFrames(sim, 80);
    const strikes = events.filter((e) => e.type === 'enemy-strike');
    expect(strikes.some((e) => e.type === 'enemy-strike' && e.kind === 'sentinelSlash')).toBe(true);
    const acolyteStrike = strikes.find((e) => e.type === 'enemy-strike' && e.kind === 'eclipseSlam');
    expect(acolyteStrike).toBeDefined();
    if (acolyteStrike && acolyteStrike.type === 'enemy-strike') {
      expect(acolyteStrike.arcRad).toBe(0);
      expect(acolyteStrike.radius).toBe(ENEMIES.eclipseAcolyte.slam.radius);
    }
    // Regular Chapter 4 enemies are not boss-capped by crowd control.
    priv<{ stunEnemy(e: EnemyState, d: number): void }>(sim).stunEnemy(sentinel, 1.5);
    expect(sentinel.state).toBe('stunned');
    expect(sentinel.stateTimer).toBe(1.5);

    expect(enemyXp('hollowSentinel', 1)).toBe(46);
    expect(enemyXp('eclipseAcolyte', 1)).toBe(64);
    expect(enemyXp('sovereign', 1)).toBe(420);
    expect(ENEMIES.hollowSentinel.slash.windup).toBeLessThan(ENEMIES.eclipseAcolyte.slam.windup);
  });

  it('defines the Hollow Sovereign boss data separately from the earlier bosses', () => {
    expect(HOLLOW_SOVEREIGN.id).toBe('sovereign');
    expect(HOLLOW_SOVEREIGN.chapterId).toBe('ch4');
    expect(HOLLOW_SOVEREIGN.hazards.kind).toBe('eclipse');
    expect(REGENT.hazards.kind).toBe('forge');
    expect(CURATOR.hazards.kind).toBe('tide');
    expect(BELLWARDEN.hazards.kind).toBe('toll');
    expect(HOLLOW_SOVEREIGN.volley.count).toBe(6);
    expect(REGENT.volley.count).toBe(5);
    expect(HOLLOW_SOVEREIGN.hazards.points).toHaveLength(5);
    expect(HOLLOW_SOVEREIGN.hazards.interval).toEqual([0, 4.8, 3.6]);
    expect(HOLLOW_SOVEREIGN.p3Adds).toEqual([{ kind: 'hollowSentinel', count: 2 }]);
    expect(HOLLOW_SOVEREIGN.subtitleKeys.hazard).toBe('subtitle.sovereign.eclipse');
    expect(HOLLOW_SOVEREIGN.nameKey).toBe('boss.sovereign.name');
    expect(HOLLOW_SOVEREIGN.titleKey).toBe('boss.sovereign.title');
    expect(BOSSES.sovereign).toBe(HOLLOW_SOVEREIGN);
    expect(Object.keys(BOSSES)).toHaveLength(4);
    expect(ENEMIES.hollowSentinel.hp).toBe(150);
    expect(ENEMIES.eclipseAcolyte.hp).toBe(250);
    expect(ENEMIES.sovereign.hp).toBe(2800);
  });
});

describe('D-9 — Chapter 4 quests, endings & settlement', () => {
  it('tracks the Chapter 4 main chain separately from earlier chapters and the proving ground', () => {
    let state = createInitialQuestState();
    expect(QUESTS).toHaveLength(21);
    expect(QUESTS.filter((q) => q.id.startsWith('q.ch4.'))).toHaveLength(4);
    expect(activeQuestsForContext(state, 'ch4').map((q) => q.id)).toEqual(['q.ch4.enter']);
    expect(activeQuestsForContext(state, true).map((q) => q.id)).toEqual([
      'q.ch1.enter',
      'q.ch2.enter',
      'q.ch3.enter',
      'q.ch4.enter',
    ]);

    // Chapter 3 progress never advances Chapter 4 quests.
    state = applyQuestEvent(state, 'enterZone', 'ch3-a').quests;
    expect(questProgress(state, 'q.ch4.enter').progress).toBe(0);

    // Entering the Silent Causeway completes the entry quest and unlocks the sentinel + cathedral quests.
    const enter = applyQuestEvent(state, 'enterZone', 'ch4-a');
    expect(enter.completed.map((q) => q.id)).toEqual(['q.ch4.enter']);
    state = enter.quests;
    expect(activeQuestsForContext(state, 'ch4').map((q) => q.id)).toEqual(['q.ch4.sentinel', 'q.ch4.cathedral']);

    // Only hollow sentinel kills advance the sentinel quest.
    state = applyQuestEvent(state, 'kill', 'slaghusk').quests;
    expect(questProgress(state, 'q.ch4.sentinel').progress).toBe(0);
    for (let i = 0; i < 3; i += 1) state = applyQuestEvent(state, 'kill', 'hollowSentinel').quests;
    expect(questProgress(state, 'q.ch4.sentinel').progress).toBe(3);
    const sentinelDone = applyQuestEvent(state, 'kill', 'hollowSentinel');
    expect(sentinelDone.completed.map((q) => q.id)).toEqual(['q.ch4.sentinel']);
    state = sentinelDone.quests;

    // Reaching the Hollow Cathedral completes the cathedral quest and unlocks the Sovereign quest.
    const cathedral = applyQuestEvent(state, 'enterZone', 'ch4-b');
    expect(cathedral.completed.map((q) => q.id)).toEqual(['q.ch4.cathedral']);
    state = cathedral.quests;
    expect(activeQuestsForContext(state, 'ch4').map((q) => q.id)).toEqual(['q.ch4.sovereign']);

    // bossKill only counts for the matching boss.
    state = applyQuestEvent(state, 'bossKill', 'regent').quests;
    expect(questProgress(state, 'q.ch4.sovereign').progress).toBe(0);
    const bossDone = applyQuestEvent(state, 'bossKill', 'sovereign');
    expect(bossDone.completed.map((q) => q.id)).toEqual(['q.ch4.sovereign']);
    expect(questById('q.ch4.sovereign')?.reward.shard).toBe(3);
    expect(activeQuestsForContext(bossDone.quests, 'ch4')).toHaveLength(0);
    // Finishing Chapter 4 never completes the earlier chapter chains.
    expect(questProgress(bossDone.quests, 'q.ch1.bellwarden').completed).toBe(false);
    expect(questProgress(bossDone.quests, 'q.ch2.curator').completed).toBe(false);
    expect(questProgress(bossDone.quests, 'q.ch3.regent').completed).toBe(false);
  });

  it('grants deterministic Chapter 4 clear rewards and keeps endings intact', () => {
    const build = createDefaultBuild('gloamhunter');
    const profile = createDefaultProfile();
    const base = {
      ...createDefaultChapterState(),
      ch1Cleared: true,
      ch1Clears: 2,
      ch2Cleared: true,
      ch2Clears: 1,
      ch3Cleared: true,
      ch3Clears: 1,
    };
    const chapter = recordEnding(base, 'rekindle' as EndingId);
    const bagBefore = profile.inventory.items.length;
    const goldBefore = profile.gold;
    const dustBefore = profile.materials.emberDust;
    const shardBefore = profile.materials.shard;

    expect(CHAPTER_REWARDS.ch4).toEqual({ gold: 520, xp: 920, emberDust: 16, shard: 9, itemIlvl: 22, convertedGold: 300 });
    expect(CHAPTER_CLEAR_REWARD.gold).toBe(150);

    const first = grantChapterClear(build, profile, chapter, 246813, 1, 'ch4');
    expect(first.chapterId).toBe('ch4');
    expect(first.chapter).toEqual({ ...chapter, ch4Cleared: true, ch4Clears: 1 });
    // Endings are untouched by settlement and earlier clears stay put.
    expect(first.chapter.ending).toBe('rekindle');
    expect(first.chapter.endings).toEqual(['rekindle']);
    expect(first.chapter.ch1Clears).toBe(2);
    expect(first.chapter.ch3Clears).toBe(1);
    expect(first.reward.gold).toBe(520);
    expect(first.reward.xp).toBe(920);
    expect(first.reward.emberDust).toBe(16);
    expect(first.reward.shard).toBe(9);
    expect(first.reward.item?.rarity).toBe('rare');
    expect(first.reward.item?.ilvl).toBeGreaterThanOrEqual(22);
    expect(first.reward.convertedGold).toBe(0);
    expect(first.profile.inventory.items).toHaveLength(bagBefore + 1);
    expect(first.profile.gold).toBe(goldBefore + 520);
    expect(first.profile.materials.emberDust).toBe(dustBefore + 16);
    expect(first.profile.materials.shard).toBe(shardBefore + 9);
    // 920 XP from level 1: 60 + 105 + 150 + 195 + 240 = 750 (Lv 6, 170 XP left; level 7 needs 285).
    expect(first.build.level).toBe(6);
    expect(first.reward.levelsGained).toBe(5);

    const second = grantChapterClear(first.build, first.profile, first.chapter, 246813, 1, 'ch4');
    expect(second.chapter.ch4Clears).toBe(2);
    expect(second.chapter.ch3Clears).toBe(1);
    expect(second.chapter.endings).toEqual(['rekindle']);
    expect(second.reward.item?.rarity).toBe('magic');
    expect(second.profile.inventory.items).toHaveLength(bagBefore + 2);

    // Deterministic roll for the same seed / clear count, and different from the Chapter 3 roll.
    const replay = grantChapterClear(build, profile, chapter, 246813, 1, 'ch4');
    expect(replay.reward.item?.baseId).toBe(first.reward.item?.baseId);
    const asCh3 = grantChapterClear(build, profile, chapter, 246813, 1, 'ch3');
    expect(JSON.stringify(asCh3.reward.item)).not.toBe(JSON.stringify(first.reward.item));
    expect(asCh3.chapter.ch4Clears).toBe(0);
    expect(asCh3.chapter.ch4Cleared).toBe(false);

    // Difficulty reward multiplier scales gold + XP.
    const hard = grantChapterClear(build, profile, chapter, 246813, 1.35, 'ch4');
    expect(hard.reward.gold).toBe(Math.round(520 * 1.35));
    expect(hard.reward.xp).toBe(Math.round(920 * 1.35));
  });

  it('can collect all three endings across replays without duplicates', () => {
    let chapter = createDefaultChapterState();
    expect(endingCount(chapter)).toBe(0);
    chapter = recordEnding(chapter, 'shatter');
    chapter = recordEnding(chapter, 'bear');
    chapter = recordEnding(chapter, 'rekindle');
    chapter = recordEnding(chapter, 'bear');
    expect(endingCount(chapter)).toBe(3);
    expect(chapter.ending).toBe('bear');
    expect(chapter.endings).toEqual(['shatter', 'bear', 'rekindle']);
    for (const id of ENDING_IDS) expect(hasEnding(chapter, id)).toBe(true);
    // Persisted form normalizes to canonical order and keeps the latest choice.
    const normalized = normalizeChapterState(JSON.parse(JSON.stringify(chapter)));
    expect(normalized.ending).toBe('bear');
    expect(normalized.endings).toEqual(['rekindle', 'shatter', 'bear']);
    expect(endingCount(normalized)).toBe(3);
  });
});
