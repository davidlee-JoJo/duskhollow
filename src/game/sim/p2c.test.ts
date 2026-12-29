import { describe, expect, it } from 'vitest';
import {
  LEVEL_REWARDS,
  MAX_LEVEL,
  applyXpGain,
  enemyXp,
  totalXpForLevel,
  xpToNext,
} from '../../content/progression';
import { QUESTS } from '../../content/quests';
import {
  computeBuildMods,
  createDefaultBuild,
  respecBuild,
  spendAttribute,
  upgradeSkill,
} from '../../content/build';
import { GameSim } from './GameSim';
import { emptyEquipmentRecord } from './items';
import {
  activeQuests,
  applyQuestEvent,
  completedQuestCount,
  createInitialQuestState,
  normalizeQuests,
  questProgress,
} from './quests';
import { createMemoryBackend, makeSaveData, migrateSave, parseImport, serializeSave, SAVE_VERSION, summarizeSave } from '../save/saveStore';
import type { EnemyState, HitKind, SimEvent } from './types';

describe('P2C — XP curve and level-ups', () => {
  it('levels up with carry-over XP and caps at level 30', () => {
    expect(xpToNext(1)).toBe(60);
    expect(xpToNext(2)).toBe(105);
    expect(totalXpForLevel(3)).toBe(165);

    expect(applyXpGain(1, 0, 59)).toEqual({ level: 1, xp: 59, levelsGained: 0 });
    expect(applyXpGain(1, 50, 20)).toEqual({ level: 2, xp: 10, levelsGained: 1 });
    // 60 + 105 + 5 = two levels with 5 XP left over.
    expect(applyXpGain(1, 0, 60 + 105 + 5)).toEqual({ level: 3, xp: 5, levelsGained: 2 });

    const capped = applyXpGain(MAX_LEVEL, 0, 999999);
    expect(capped.level).toBe(MAX_LEVEL);
    expect(capped.levelsGained).toBe(0);
    expect(capped.xp).toBeLessThanOrEqual(xpToNext(MAX_LEVEL));

    expect(LEVEL_REWARDS).toEqual({ skillPoints: 1, talentPoints: 1, attributePoints: 2 });
  });

  it('enemy XP scales with kind and wave', () => {
    expect(enemyXp('thrall', 1)).toBe(14);
    expect(enemyXp('knight', 1)).toBe(38);
    expect(enemyXp('thrall', 5)).toBeGreaterThan(enemyXp('thrall', 1));
    expect(enemyXp('knight', 5)).toBeGreaterThan(enemyXp('thrall', 5));
  });

  it('killing an enemy emits xp-gain in the simulation', () => {
    const sim = new GameSim({ seed: 5, autoWaves: false, firstWaveDelay: 999 });
    sim.wave = 3;
    const knight = sim.spawnEnemy('knight', { x: 20, y: 18 }, 3, 0);
    const fn = (
      sim as unknown as {
        damageEnemy: (e: EnemyState, dmg: number, kind: HitKind, opts: Record<string, unknown>) => boolean;
      }
    ).damageEnemy.bind(sim);
    fn(knight, 99999, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
    const xp = sim.drainEvents().find((e): e is Extract<SimEvent, { type: 'xp-gain' }> => e.type === 'xp-gain');
    expect(xp).toBeDefined();
    expect(xp!.amount).toBe(enemyXp('knight', 3));
  });
});

describe('P2C — attributes', () => {
  it('spends attribute points and feeds Might / Finesse / Vigor / Will into the build modifiers', () => {
    let build = { ...createDefaultBuild(), attributePoints: 6 };
    expect(spendAttribute(createDefaultBuild(), 'might')).toEqual(createDefaultBuild());

    build = spendAttribute(build, 'might');
    build = spendAttribute(build, 'might');
    build = spendAttribute(build, 'finesse');
    build = spendAttribute(build, 'finesse');
    build = spendAttribute(build, 'vigor');
    build = spendAttribute(build, 'will');
    expect(build.attributePoints).toBe(0);
    expect(build.attributes).toEqual({ might: 2, finesse: 2, vigor: 1, will: 1 });

    const mods = computeBuildMods(build);
    expect(mods.damageMult).toBeCloseTo(1.04, 5);
    expect(mods.critChance).toBeCloseTo(0.01, 5);
    expect(mods.critMult).toBeCloseTo(1.62, 5);
    expect(mods.maxHpFlat).toBe(4);
    expect(mods.potionHealMult).toBeCloseTo(1.01, 5);
    expect(mods.maxResourceBonus).toBe(2);
    expect(mods.skillDamageMult).toBeCloseTo(1.01, 5);
  });

  it('respec refunds attributes but keeps level, XP and loadout', () => {
    let build = { ...createDefaultBuild(), level: 4, xp: 33, attributePoints: 3 };
    build = upgradeSkill(build, 'rivingArc');
    build = spendAttribute(build, 'might');
    build = spendAttribute(build, 'might');
    build = spendAttribute(build, 'vigor');
    expect(build.attributePoints).toBe(0);
    const fresh = respecBuild(build);
    expect(fresh.level).toBe(4);
    expect(fresh.xp).toBe(33);
    expect(fresh.attributePoints).toBe(3); // all three spent points refunded
    expect(fresh.attributes).toEqual({ might: 0, finesse: 0, vigor: 0, will: 0 });
    expect(fresh.skillPoints).toBe(6);
    expect(fresh.talentPoints).toBe(12);
  });
});

describe('P2C — quest state machine', () => {
  it('tracks kill / equip / chest / wave objectives and unlocks follow-up quests', () => {
    let state = createInitialQuestState();
    // 5 proving-ground quests + 4 per chapter main-chain quests + 4 hub talk quests (D-24).
    expect(QUESTS).toHaveLength(25);
    expect(activeQuests(state).map((q) => q.id)).toEqual([
      'q.firstBlood',
      'q.ironClad',
      'q.emberTrial',
      'q.ch1.enter',
      'q.ch2.enter',
      'q.ch3.enter',
      'q.ch4.enter',
      'q.talk.mara',
    ]);

    for (let i = 0; i < 7; i += 1) {
      const res = applyQuestEvent(state, 'kill');
      expect(res.completed).toHaveLength(0);
      state = res.quests;
    }
    expect(questProgress(state, 'q.firstBlood')).toEqual({ progress: 7, completed: false });

    // The 8th kill completes First Blood and unlocks the two follow-up quests.
    const eighth = applyQuestEvent(state, 'kill');
    expect(eighth.completed.map((q) => q.id)).toEqual(['q.firstBlood']);
    state = eighth.quests;
    expect(completedQuestCount(state)).toBe(1);
    expect(activeQuests(state).map((q) => q.id)).toEqual([
      'q.dustToDust',
      'q.ironClad',
      'q.emberTrial',
      'q.holdTheLine',
      'q.ch1.enter',
      'q.ch2.enter',
      'q.ch3.enter',
      'q.ch4.enter',
      'q.talk.mara',
    ]);

    // The same event must not double-count for a quest that just became active.
    expect(questProgress(state, 'q.dustToDust').progress).toBe(0);
    state = applyQuestEvent(state, 'kill').quests;
    expect(questProgress(state, 'q.dustToDust').progress).toBe(1);

    const equip = applyQuestEvent(state, 'equip');
    expect(equip.completed.map((q) => q.id)).toEqual(['q.ironClad']);
    state = equip.quests;
    // Completing an already-completed objective does nothing.
    expect(applyQuestEvent(state, 'equip').quests).toBe(state);

    const chest = applyQuestEvent(state, 'chest');
    expect(chest.completed.map((q) => q.id)).toEqual(['q.emberTrial']);
    state = chest.quests;

    expect(applyQuestEvent(state, 'wave').completed).toHaveLength(0);
    state = applyQuestEvent(state, 'wave').quests;
    state = applyQuestEvent(state, 'wave').quests;
    const thirdWave = applyQuestEvent(state, 'wave');
    expect(thirdWave.completed.map((q) => q.id)).toEqual(['q.holdTheLine']);
    state = thirdWave.quests;
    expect(completedQuestCount(state)).toBe(4);
    expect(questProgress(state, 'q.holdTheLine').completed).toBe(true);
  });

  it('normalizes persisted quest state safely', () => {
    expect(normalizeQuests(null)).toEqual(createInitialQuestState());
    const repaired = normalizeQuests({
      'q.firstBlood': { progress: 999, completed: false },
      'q.ironClad': { progress: -3, completed: false },
      bogus: { progress: 5, completed: true },
    });
    expect(repaired['q.firstBlood']).toEqual({ progress: 8, completed: true });
    expect(repaired['q.ironClad']).toEqual({ progress: 0, completed: false });
    expect(repaired.bogus).toBeUndefined();
  });
});

describe('P2C — versioned saves, migration and import/export', () => {
  it('migrates legacy v0 localStorage blobs into v2 saves with quest + attribute defaults', () => {
    const build = createDefaultBuild();
    const legacy = {
      build: { ...build, skillLevels: { ...build.skillLevels, rivingArc: 3 } },
      profile: { gold: 55, materials: { emberDust: 4, shard: 1, gloamResidue: 0, legendaryEssence: 0 }, inventory: { cols: 10, rows: 6, items: [] }, equipment: emptyEquipmentRecord() },
      bestWave: 4,
    };
    const migrated = migrateSave(legacy);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(SAVE_VERSION);
    expect(migrated!.bestWave).toBe(4);
    expect(migrated!.profile.gold).toBe(55);
    expect(migrated!.profile.materials.emberDust).toBe(4);
    expect(migrated!.build.skillLevels.rivingArc).toBe(3);
    expect(migrated!.build.level).toBe(1);
    expect(migrated!.build.attributes).toEqual({ might: 0, finesse: 0, vigor: 0, will: 0 });
    expect(Object.keys(migrated!.quests).length).toBe(QUESTS.length);
  });

  it('rejects garbage and saves from newer versions', () => {
    expect(migrateSave(null)).toBeNull();
    expect(migrateSave('nope')).toBeNull();
    expect(migrateSave({ hello: 'world' })).toBeNull();
    expect(migrateSave({ version: SAVE_VERSION + 5, build: createDefaultBuild() })).toBeNull();

    expect(parseImport('{not json')).toEqual({ ok: false, error: 'invalidJson' });
    expect(parseImport('"just a string"')).toEqual({ ok: false, error: 'invalidData' });
    expect(parseImport(JSON.stringify({ version: 99, build: {}, profile: {} }))).toEqual({ ok: false, error: 'newerVersion' });
  });

  it('round-trips through serializeSave → parseImport', () => {
    const save = makeSaveData(
      {
        build: { ...createDefaultBuild(), level: 3, xp: 12, attributePoints: 2 },
        profile: { gold: 120, materials: { emberDust: 9, shard: 2, gloamResidue: 0, legendaryEssence: 0 }, inventory: { cols: 10, rows: 6, items: [] }, equipment: emptyEquipmentRecord() },
        bestWave: 6,
        quests: { ...createInitialQuestState(), 'q.firstBlood': { progress: 8, completed: true } },
      },
      1_700_000_000_000,
    );
    const parsed = parseImport(serializeSave(save));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.save.version).toBe(SAVE_VERSION);
      expect(parsed.save.savedAt).toBe(1_700_000_000_000);
      expect(parsed.save.build.level).toBe(3);
      expect(parsed.save.build.attributePoints).toBe(2);
      expect(parsed.save.profile.gold).toBe(120);
      expect(parsed.save.bestWave).toBe(6);
      expect(parsed.save.quests['q.firstBlood']?.completed).toBe(true);
    }
    const summary = summarizeSave('slot1', save);
    expect(summary).toMatchObject({ slot: 'slot1', level: 3, gold: 120, bestWave: 6, completedQuests: 1 });
  });

  it('memory backend stores, lists and deletes slots across three profiles', async () => {
    const backend = createMemoryBackend();
    expect(await backend.load('slot1')).toBeNull();
    const make = (gold: number) =>
      makeSaveData(
        {
          build: createDefaultBuild(),
          profile: { gold, materials: { emberDust: 0, shard: 0, gloamResidue: 0, legendaryEssence: 0 }, inventory: { cols: 10, rows: 6, items: [] }, equipment: emptyEquipmentRecord() },
          bestWave: gold,
          quests: createInitialQuestState(),
        },
        1234,
      );
    await backend.save('slot1', make(10));
    await backend.save('slot3', make(30));
    const list = await backend.list();
    expect(Object.keys(list).sort()).toEqual(['slot1', 'slot3']);
    expect(list.slot3?.profile.gold).toBe(30);
    expect((await backend.load('slot1'))?.profile.gold).toBe(10);

    await backend.delete('slot1');
    expect(await backend.load('slot1')).toBeNull();
    expect(Object.keys(await backend.list())).toEqual(['slot3']);
  });
});
