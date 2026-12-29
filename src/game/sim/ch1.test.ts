import { describe, expect, it } from 'vitest';
import { createDefaultBuild } from '../../content/build';
import {
  BELLWARDEN,
  CHAPTER_ENCOUNTERS,
  CHAPTER_ZONE_IDS,
  isChapterZoneId,
} from '../../content/chapter';
import { ENEMIES } from '../../content/combat';
import { enemyXp } from '../../content/progression';
import { QUESTS, questById } from '../../content/quests';
import { SAVE_VERSION, makeSaveData, migrateSave, parseImport, serializeSave } from '../save/saveStore';
import {
  ARENA_CH1_A,
  ARENA_CH1_B,
  ARENA_CH1_BOSS,
  arenaForZone,
  collides,
} from './arena';
import {
  chapterRewardSeed,
  createDefaultChapterState,
  grantChapterClear,
  nextChapterZone,
  normalizeChapterState,
} from './chapter';
import { GameSim } from './GameSim';
import { createDefaultHubState, normalizeZoneId, ZONE_IDS } from './hub';
import { createDefaultProfile } from './inventory';
import {
  activeQuestsForContext,
  applyQuestEvent,
  createInitialQuestState,
  questProgress,
} from './quests';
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

describe('D-5 — Chapter 1 zones, arenas & save compatibility', () => {
  it('extends ZoneId with the three chapter zones and keeps unknown ids falling back to the hub', () => {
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
    for (const zone of CHAPTER_ZONE_IDS) {
      expect(normalizeZoneId(zone)).toBe(zone);
      expect(isChapterZoneId(zone)).toBe(true);
      expect(arenaForZone(zone)).not.toBe(arenaForZone('proving'));
    }
    expect(normalizeZoneId('proving')).toBe('proving');
    expect(normalizeZoneId('nonsense')).toBe('hub');
    expect(normalizeZoneId(undefined)).toBe('hub');
    expect(nextChapterZone('ch1-a')).toBe('ch1-b');
    expect(nextChapterZone('ch1-b')).toBe('ch1-boss');
    expect(nextChapterZone('ch1-boss')).toBeNull();
    expect(nextChapterZone('proving')).toBeNull();
  });

  it('keeps every chapter arena walkable at the player start, spawn points, chest and boss spawn', () => {
    for (const arena of [ARENA_CH1_A, ARENA_CH1_B, ARENA_CH1_BOSS]) {
      expect(arena.cols).toBe(32);
      expect(arena.rows).toBe(26);
      expect(collides(arena, arena.playerStart.x, arena.playerStart.y, 0.34)).toBe(false);
      expect(arena.spawnPoints.length).toBeGreaterThanOrEqual(7);
      for (const pt of arena.spawnPoints) {
        expect(collides(arena, pt.x, pt.y, 0.42)).toBe(false);
      }
      expect(arena.chestPos).toBeDefined();
      expect(collides(arena, arena.chestPos!.x, arena.chestPos!.y, 0.3)).toBe(false);
      // No obstacle overlaps the player's start position.
      for (const ob of arena.obstacles) {
        expect(Math.hypot(ob.pos.x - arena.playerStart.x, ob.pos.y - arena.playerStart.y)).toBeGreaterThan(ob.radius + 0.6);
      }
    }
    expect(collides(ARENA_CH1_BOSS, BELLWARDEN.spawnPos.x, BELLWARDEN.spawnPos.y, 0.8)).toBe(false);
    for (const pt of BELLWARDEN.hazards.points) {
      expect(collides(ARENA_CH1_BOSS, pt.x, pt.y, 0.4)).toBe(false);
    }
  });

  it('normalizes chapter progress and migrates older saves additively inside v4', () => {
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
    expect(normalizeChapterState({ ch1Cleared: true, ch1Clears: 2.9 })).toEqual({ ...fresh, ch1Cleared: true, ch1Clears: 2 });
    expect(normalizeChapterState({ ch1Clears: 1 })).toEqual({ ...fresh, ch1Cleared: true, ch1Clears: 1 });
    expect(normalizeChapterState({ ch1Cleared: true })).toEqual({ ...fresh, ch1Cleared: true, ch1Clears: 1 });
    expect(normalizeChapterState('bad')).toEqual(fresh);

    // A v4 save written before D-5 has no `chapter` field: it migrates to defaults, still version 4.
    const legacy = makeSaveData({ zoneId: 'proving', hub: createDefaultHubState() });
    expect(legacy.version).toBe(SAVE_VERSION);
    expect(legacy.chapter).toEqual(fresh);
    const rawLegacy = JSON.parse(serializeSave(legacy)) as Record<string, unknown>;
    delete rawLegacy.chapter;
    const migrated = migrateSave(rawLegacy);
    expect(migrated?.version).toBe(4);
    expect(migrated?.chapter).toEqual(fresh);
    expect(migrated?.zoneId).toBe('proving');

    // A chapter-zone save keeps its zone + chapter progress through serialize → parseImport.
    const inChapter = makeSaveData({
      zoneId: 'ch1-b',
      chapter: { ...fresh, ch1Cleared: true, ch1Clears: 2 },
    });
    const parsed = parseImport(JSON.stringify(inChapter));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.save.zoneId).toBe('ch1-b');
      expect(parsed.save.chapter).toEqual({ ...fresh, ch1Cleared: true, ch1Clears: 2 });
    }
  });
});

describe('D-5 — Chapter 1 encounters & zone transitions', () => {
  it('spawns the scripted wave tables and emits zone-clear after the final wave', () => {
    const sim = new GameSim({ seed: 7, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch1-a' });
    // Waves are started manually below; enabling autoWaves lets checkWaveClear advance the encounter.
    (sim as unknown as { autoWaves: boolean }).autoWaves = true;
    expect(sim.arena).toBe(ARENA_CH1_A);
    expect(sim.zoneId).toBe('ch1-a');
    expect(sim.chapterWavesTotal).toBe(CHAPTER_ENCOUNTERS['ch1-a'].length);

    const events: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(sim).startWave();
      expect(sim.waveState).toBe('active');
      const expected = CHAPTER_ENCOUNTERS['ch1-a'][wave - 1]!.enemies.reduce((n, g) => n + g.count, 0);
      expect(sim.enemies).toHaveLength(expected);
      for (const e of [...sim.enemies]) events.push(...killEnemy(sim, e));
      sim.step(DT, input());
      events.push(...sim.drainEvents());
    }
    const clear = events.find((e) => e.type === 'zone-clear');
    expect(clear).toEqual({ type: 'zone-clear', zone: 'ch1-a', next: 'ch1-b' });
    expect(sim.encounterCleared).toBe(true);
    // Once cleared, no further waves spawn.
    stepFrames(sim, 30);
    expect(sim.enemies).toHaveLength(0);
  });

  it('chains ch1-b → ch1-boss and spawns the Bellwarden in the spire', () => {
    const simB = new GameSim({ seed: 9, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch1-b' });
    (simB as unknown as { autoWaves: boolean }).autoWaves = true;
    expect(simB.arena).toBe(ARENA_CH1_B);
    const events: SimEvent[] = [];
    for (let wave = 1; wave <= 3; wave += 1) {
      priv<{ startWave(): void }>(simB).startWave();
      for (const e of [...simB.enemies]) events.push(...killEnemy(simB, e));
      simB.step(DT, input());
      events.push(...simB.drainEvents());
    }
    expect(events.find((e) => e.type === 'zone-clear')).toEqual({ type: 'zone-clear', zone: 'ch1-b', next: 'ch1-boss' });

    const simBoss = new GameSim({ seed: 11, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch1-boss' });
    expect(simBoss.arena).toBe(ARENA_CH1_BOSS);
    priv<{ startWave(): void }>(simBoss).startWave();
    const boss = simBoss.getBossEnemy();
    expect(boss?.kind).toBe('bellwarden');
    expect(boss?.hp).toBe(Math.round(ENEMIES.bellwarden.hp));
    expect(simBoss.boss?.phase).toBe(1);
    expect(simBoss.chapterWavesTotal).toBe(1);
    // D-20: spawning a boss emits a one-shot boss-spawn intro event (voice + subtitle).
    const spawn = simBoss.drainEvents().find((e) => e.type === 'boss-spawn');
    expect(spawn).toBeDefined();
    if (spawn && spawn.type === 'boss-spawn') expect(spawn.boss).toBe('bellwarden');
    // A live boss never emits zone-clear through an empty-wave check.
    stepFrames(simBoss, 5);
    expect(simBoss.encounterCleared).toBe(false);
  });

  it('telegraphs, strikes and exposes phase transitions + defeat events', () => {
    const sim = new GameSim({ seed: 21, autoWaves: false, firstWaveDelay: 999, zoneId: 'ch1-boss' });
    priv<{ startWave(): void }>(sim).startWave();
    const boss = sim.getBossEnemy() as EnemyState;
    const rt = sim.boss!;
    // Let the spawn delay finish.
    stepFrames(sim, 70);
    expect(boss.state).toBe('chase');

    // Put the hero in slam range and force an immediate attack decision.
    sim.player.pos = { x: boss.pos.x, y: boss.pos.y + 3.2 };
    rt.cooldown = 0;
    const firstEvents = stepFrames(sim, 2);
    const tele = firstEvents.find((e) => e.type === 'boss-telegraph');
    expect(tele).toBeDefined();
    if (tele && tele.type === 'boss-telegraph') {
      expect(tele.phase).toBe(1);
      expect(['slam', 'volley', 'nova']).toContain(tele.attack);
    }
    expect(rt.zones.length).toBeGreaterThan(0);
    const hpBefore = sim.player.hp;
    // Wait for the wind-up to resolve and damage the hero standing in the circle.
    const resolveEvents = stepFrames(sim, 80);
    const strike = resolveEvents.find((e) => e.type === 'boss-strike');
    expect(strike).toBeDefined();
    expect(sim.player.hp).toBeLessThan(hpBefore);

    // Cross 66% → phase 2.
    const helper = priv<{ damageEnemy(e: EnemyState, dmg: number, kind: string, opts: object): boolean }>(sim);
    helper.damageEnemy(boss, boss.maxHp * 0.36, 'basic', { heavy: false, knockback: 0, stun: 0 });
    let evs = sim.drainEvents();
    let phase = evs.find((e) => e.type === 'boss-phase');
    expect(phase).toBeDefined();
    if (phase && phase.type === 'boss-phase') expect(phase.phase).toBe(2);
    expect(rt.phase).toBe(2);
    // Phase shift pauses new attacks; then hazards can toll.
    rt.phaseShift = 0;
    rt.hazardTimer = 0.01;
    rt.cooldown = 99;
    evs = stepFrames(sim, 3);
    const tollTele = evs.find((e) => e.type === 'boss-telegraph' && e.attack === 'toll');
    expect(tollTele).toBeDefined();

    // Cross 33% → phase 3 + shrike reinforcements.
    helper.damageEnemy(boss, boss.maxHp * 0.36, 'basic', { heavy: false, knockback: 0, stun: 0 });
    evs = sim.drainEvents();
    phase = evs.find((e) => e.type === 'boss-phase');
    expect(phase && phase.type === 'boss-phase' && phase.phase).toBe(3);
    expect(rt.phase).toBe(3);
    const adds = sim.enemies.filter((e) => e.kind === 'shrike');
    expect(adds).toHaveLength(2);

    // Defeat: boss-defeated fires once, runtime clears and encounter is marked cleared.
    sim.player.iframes = 5;
    const defeat = killEnemy(sim, boss);
    expect(defeat.some((e) => e.type === 'boss-defeated')).toBe(true);
    expect(sim.boss).toBeNull();
    expect(sim.encounterCleared).toBe(true);
    stepFrames(sim, 3);
    expect(sim.drainEvents().some((e) => e.type === 'zone-clear')).toBe(false);
  });

  it('gives the new enemies distinct attack patterns and XP values', () => {
    const sim = new GameSim({ seed: 31, autoWaves: false, firstWaveDelay: 999 });
    sim.player.pos = { x: 16, y: 13 };
    const hound = sim.spawnEnemy('briarhound', { x: 16, y: 14.2 }, 1, 0, false);
    const shrike = sim.spawnEnemy('shrike', { x: 16, y: 15.6 }, 1, 0, false);
    hound.attackCooldown = 0;
    shrike.attackCooldown = 0;
    sim.step(DT, input());
    expect(hound.attackKind).toBe('briarSlash');
    expect(hound.state).toBe('windup');
    expect(shrike.attackKind).toBe('shrikeCry');
    const events = stepFrames(sim, 45);
    const strikes = events.filter((e) => e.type === 'enemy-strike');
    expect(strikes.some((e) => e.type === 'enemy-strike' && e.kind === 'briarSlash')).toBe(true);
    expect(strikes.some((e) => e.type === 'enemy-strike' && e.kind === 'shrikeCry')).toBe(true);
    expect(enemyXp('briarhound', 1)).toBe(20);
    expect(enemyXp('shrike', 1)).toBe(18);
    expect(enemyXp('bellwarden', 1)).toBe(160);
    expect(ENEMIES.shrike.cry.windup).toBeGreaterThan(ENEMIES.briarhound.bite.windup);
  });
});

describe('D-5 — Chapter 1 quests & settlement', () => {
  it('filters matched quests by event detail and tracks the chapter chain', () => {
    let state = createInitialQuestState();
    expect(QUESTS.filter((q) => q.id.startsWith('q.ch1.'))).toHaveLength(4);
    expect(activeQuestsForContext(state, 'ch1').map((q) => q.id)).toEqual(['q.ch1.enter']);
    expect(activeQuestsForContext(state, false).map((q) => q.id)).toEqual(['q.firstBlood', 'q.ironClad', 'q.emberTrial', 'q.talk.mara']);

    // Entering the proving ground does not advance the chapter quest.
    state = applyQuestEvent(state, 'enterZone', 'proving').quests;
    expect(questProgress(state, 'q.ch1.enter').progress).toBe(0);
    // Entering Weeping Pines completes "enter" and unlocks briar + chapel.
    const enter = applyQuestEvent(state, 'enterZone', 'ch1-a');
    expect(enter.completed.map((q) => q.id)).toEqual(['q.ch1.enter']);
    state = enter.quests;
    expect(activeQuestsForContext(state, 'ch1').map((q) => q.id)).toEqual(['q.ch1.briar', 'q.ch1.chapel']);

    // Only briarhound kills advance the briar quest.
    state = applyQuestEvent(state, 'kill', 'thrall').quests;
    expect(questProgress(state, 'q.ch1.briar').progress).toBe(0);
    for (let i = 0; i < 2; i += 1) state = applyQuestEvent(state, 'kill', 'briarhound').quests;
    expect(questProgress(state, 'q.ch1.briar').progress).toBe(2);
    const briarDone = applyQuestEvent(state, 'kill', 'briarhound');
    expect(briarDone.completed.map((q) => q.id)).toEqual(['q.ch1.briar']);
    state = briarDone.quests;

    // Reaching the chapel completes the chapel quest and unlocks the boss quest.
    const chapel = applyQuestEvent(state, 'enterZone', 'ch1-b');
    expect(chapel.completed.map((q) => q.id)).toEqual(['q.ch1.chapel']);
    state = chapel.quests;
    expect(activeQuestsForContext(state, 'ch1').map((q) => q.id)).toEqual(['q.ch1.bellwarden']);

    // bossKill only counts for the matching boss.
    state = applyQuestEvent(state, 'bossKill', 'knight').quests;
    expect(questProgress(state, 'q.ch1.bellwarden').progress).toBe(0);
    const bossDone = applyQuestEvent(state, 'bossKill', 'bellwarden');
    expect(bossDone.completed.map((q) => q.id)).toEqual(['q.ch1.bellwarden']);
    expect(questById('q.ch1.bellwarden')?.reward.shard).toBe(1);
    expect(activeQuestsForContext(bossDone.quests, 'ch1')).toHaveLength(0);
  });

  it('grants deterministic chapter clear rewards (rare on first clear, magic on replays)', () => {
    const build = createDefaultBuild('gloamhunter');
    const profile = createDefaultProfile();
    const chapter = createDefaultChapterState();
    const bagBefore = profile.inventory.items.length;
    const goldBefore = profile.gold;
    const dustBefore = profile.materials.emberDust;
    const shardBefore = profile.materials.shard;
    const first = grantChapterClear(build, profile, chapter, 123456, 1);
    expect(first.chapter).toEqual({ ...chapter, ch1Cleared: true, ch1Clears: 1 });
    expect(first.reward.gold).toBe(150);
    expect(first.reward.xp).toBe(260);
    expect(first.reward.emberDust).toBe(6);
    expect(first.reward.shard).toBe(2);
    expect(first.reward.item?.rarity).toBe('rare');
    // Rarity bonuses can nudge the rolled item level above the base ilvl (8).
    expect(first.reward.item?.ilvl).toBeGreaterThanOrEqual(8);
    expect(first.reward.convertedGold).toBe(0);
    expect(first.profile.inventory.items).toHaveLength(bagBefore + 1);
    expect(first.profile.gold).toBe(goldBefore + 150);
    expect(first.profile.materials.emberDust).toBe(dustBefore + 6);
    expect(first.profile.materials.shard).toBe(shardBefore + 2);
    // 260 XP from level 1: 60 → level 2, 105 → level 3 (95 XP left; level 4 needs 150).
    expect(first.build.level).toBe(3);
    expect(first.reward.levelsGained).toBe(2);
    expect(first.build.skillPoints).toBe(build.skillPoints + 2);

    const second = grantChapterClear(first.build, first.profile, first.chapter, 123456, 1);
    expect(second.chapter).toEqual({ ...chapter, ch1Cleared: true, ch1Clears: 2 });
    expect(second.reward.item?.rarity).toBe('magic');
    expect(second.profile.inventory.items).toHaveLength(bagBefore + 2);
    // Deterministic: re-running with the same seed & clear count yields the same item base.
    const replay = grantChapterClear(build, profile, chapter, 123456, 1);
    expect(replay.reward.item?.baseId).toBe(first.reward.item?.baseId);
    expect(chapterRewardSeed(123456, 0)).toBe(chapterRewardSeed(123456, 0));
    expect(chapterRewardSeed(123456, 0)).not.toBe(chapterRewardSeed(123456, 1));

    // Difficulty reward multiplier scales gold + XP.
    const hard = grantChapterClear(build, profile, chapter, 123456, 1.35);
    expect(hard.reward.gold).toBe(Math.round(150 * 1.35));
    expect(hard.reward.xp).toBe(Math.round(260 * 1.35));
  });
});
