import { describe, expect, it } from 'vitest';
import { AFFIXES } from '../../content/affixes';
import { EMPTY_GEAR_STATS, computeBuildMods, createDefaultBuild, type BuildMods } from '../../content/build';
import { ITEM_BASES, LEGENDARIES, baseById, legendaryById } from '../../content/items';
import { ITEM_SETS, SET_IDS, SET_LIST, SET_PIECES, setById, setForPiece } from '../../content/sets';
import { itemName } from '../../app/format';
import { ACHIEVEMENTS, ACHIEVEMENT_IDS, ACHIEVEMENT_LIST, achievementById, eliteKillAchievementsFor } from '../../content/achievements';
import { itemArtUrl } from '../../app/assets';
import { makeT } from '../../content/locales';
import { GameSim } from './GameSim';
import {
  emptyEquipmentRecord,
  equippedSetCounts,
  equipmentToGear,
  generateItem,
  normalizeItem,
  statTotalsFromEquipment,
  type ItemInstance,
} from './items';
import { Rng } from './math';
import type { EquipSlot } from '../../content/items';

describe('D-23 (B) — content expansion', () => {
  it('expands to 40 bases, 40 affixes, 18 legendaries and 6 sets × 4 pieces', () => {
    expect(ITEM_BASES).toHaveLength(40);
    expect(AFFIXES).toHaveLength(40);
    expect(LEGENDARIES).toHaveLength(18);
    expect(SET_IDS).toHaveLength(6);
    expect(SET_LIST).toHaveLength(6);
    expect(SET_PIECES).toHaveLength(24);

    const newBases = ['dawnReaver', 'gloamfang', 'bulwarkAegis', 'stormCrown', 'ashenMantle', 'gamblersWraps', 'riftstalkersTreads', 'cinderheart', 'sovereignSignet'];
    for (const id of newBases) expect(baseById(id), id).toBeDefined();

    const newAffixes = ['stalwart', 'colossal', 'ruthless', 'echoing', 'blazing', 'arcane', 'fortified', 'barbed'];
    for (const id of newAffixes) expect(AFFIXES.some((a) => a.id === id), id).toBe(true);

    for (const def of SET_LIST) {
      expect(def.baseIds).toHaveLength(4);
      expect(new Set(def.baseIds).size).toBe(4);
      for (const baseId of def.baseIds) {
        expect(baseById(baseId), `${def.id}:${baseId}`).toBeDefined();
        expect(setForPiece(def.id, baseId)?.id).toBe(def.id);
      }
      expect(Object.keys(def.bonus.two).length).toBeGreaterThan(0);
      expect(Object.keys(def.bonus.four).length).toBeGreaterThan(0);
    }
    expect(setById('nope')).toBeUndefined();
    expect(setForPiece('oathforged', 'copperBand')).toBeUndefined();
  });

  it('all 12 new legendary definitions reference valid bases and have unique powers', () => {
    const powers = new Set(LEGENDARIES.map((l) => l.powerId));
    expect(powers.size).toBe(18);
    const newIds = [
      'stormLantern', 'gravecallerMaul', 'huntersTalisman', 'windstepBoots', 'ironVowCuirass', 'emberheartLocket',
      'kindlingWraps', 'dawnwardSallet', 'gloamstrideTreads', 'thornboundMail', 'aegisOfDusk', 'oathbreakersCharm',
    ];
    for (const id of newIds) {
      const def = legendaryById(id);
      expect(def, id).toBeDefined();
      expect(baseById(def!.baseId)).toBeDefined();
    }
  });
});

describe('D-23 (B) — set items and 2/4 piece bonuses', () => {
  function equip(partial: Partial<Record<EquipSlot, ItemInstance>>): Record<EquipSlot, ItemInstance | null> {
    return { ...emptyEquipmentRecord(), ...partial };
  }

  it('generates set pieces with setId, 2 affixes and normalized persistence', () => {
    const rng = new Rng(4242);
    const piece = generateItem(rng, 12, { rarity: 'set', setId: 'oathforged', baseId: 'ironCuirass' });
    expect(piece.rarity).toBe('set');
    expect(piece.setId).toBe('oathforged');
    expect(piece.baseId).toBe('ironCuirass');
    expect(piece.affixes).toHaveLength(2);
    expect(normalizeItem(piece)?.setId).toBe('oathforged');

    const bad = normalizeItem({ ...piece, baseId: 'copperBand' });
    expect(bad?.setId).toBeUndefined();

    const randomSet = generateItem(new Rng(9), 14, { rarity: 'set' });
    expect(randomSet.rarity).toBe('set');
    expect(setById(randomSet.setId)).toBeDefined();
    expect(randomSet.affixes).toHaveLength(2);

    const t = makeT('zh-TW');
    expect(itemName(t, piece)).toContain(t('set.oathforged.name'));
  });

  it('applies 2-piece and 4-piece bonuses only when enough pieces are equipped', () => {
    const rng = new Rng(123);
    const pieces = ITEM_SETS.oathforged.baseIds.map((baseId) =>
      generateItem(rng, 12, { rarity: 'set', setId: 'oathforged', baseId }),
    ) as [ItemInstance, ItemInstance, ItemInstance, ItemInstance];
    const slots: EquipSlot[] = ['head', 'chest', 'hands', 'feet'];

    const one = statTotalsFromEquipment(equip({ [slots[0]]: pieces[0] }));
    expect(one.powers.some((p) => p.startsWith('set:oathforged'))).toBe(false);

    const two = statTotalsFromEquipment(equip({ [slots[0]]: pieces[0], [slots[1]]: pieces[1] }));
    expect(two.powers).toContain('set:oathforged:2');
    expect(two.powers).not.toContain('set:oathforged:4');
    expect(equippedSetCounts(equip({ [slots[0]]: pieces[0], [slots[1]]: pieces[1] }))).toEqual([
      { setId: 'oathforged', pieces: 2 },
    ]);

    const baseOnly = statTotalsFromEquipment(equip({}));
    const four = statTotalsFromEquipment(
      equip({ [slots[0]]: pieces[0], [slots[1]]: pieces[1], [slots[2]]: pieces[2], [slots[3]]: pieces[3] }),
    );
    expect(four.powers).toContain('set:oathforged:2');
    expect(four.powers).toContain('set:oathforged:4');
    // 2pc armor +30 and 4pc damage reduction +4 on top of the item rolls.
    expect(four.stats.armor).toBeGreaterThanOrEqual(baseOnly.stats.armor + 30);
    const gear = equipmentToGear(
      equip({ [slots[0]]: pieces[0], [slots[1]]: pieces[1], [slots[2]]: pieces[2], [slots[3]]: pieces[3] }),
    );
    expect(gear.powers).toEqual(expect.arrayContaining(['set:oathforged:2', 'set:oathforged:4']));
  });
});

describe('D-23 (B) — legendary powers wired into build mods', () => {
  const numericKeys: (keyof BuildMods)[] = [
    'maxHpMult', 'maxHpFlat', 'maxResourceBonus', 'resourceGainMult', 'damageMult', 'basicDamageMult',
    'skillDamageMult', 'burnDamageMult', 'critChance', 'critMult', 'cooldownRate', 'damageReduction',
    'thornsDamage', 'dodgeRechargeMult', 'potionHealMult', 'moveSpeedMult',
  ];
  const signature = (mods: BuildMods): string =>
    numericKeys.map((k) => `${k}:${Number(mods[k]).toFixed(4)}`).join('|');

  it('every new legendary power changes at least one BuildMods value', () => {
    const build = createDefaultBuild();
    const base = computeBuildMods(build, EMPTY_GEAR_STATS);
    const newPowers = [
      'stormLantern', 'gravecallerMaul', 'huntersTalisman', 'windstepBoots', 'ironVowCuirass', 'emberheartLocket',
      'kindlingWraps', 'dawnwardSallet', 'gloamstrideTreads', 'thornboundMail', 'aegisOfDusk', 'oathbreakersCharm',
    ];
    for (const power of newPowers) {
      const mods = computeBuildMods(build, { ...EMPTY_GEAR_STATS, powers: [power] });
      expect(signature(mods), power).not.toBe(signature(base));
    }
    const storm = computeBuildMods(build, { ...EMPTY_GEAR_STATS, powers: ['stormLantern'] });
    expect(storm.maxResourceBonus).toBe(base.maxResourceBonus + 18);
    expect(storm.resourceGainMult).toBeCloseTo(base.resourceGainMult * 1.12, 5);
    const maul = computeBuildMods(build, { ...EMPTY_GEAR_STATS, powers: ['gravecallerMaul'] });
    expect(maul.damageMult).toBeCloseTo(base.damageMult * 1.1, 5);
    expect(maul.thornsDamage).toBe(base.thornsDamage + 8);
  });
});

describe('D-23 (B) — achievements, titles & base icon aliases', () => {
  it('defines D-23 achievements with titles and elite-kill thresholds (D-25 adds 2 proving titles)', () => {
    expect(ACHIEVEMENT_IDS).toHaveLength(10);
    expect(ACHIEVEMENT_LIST).toHaveLength(10);
    for (const id of ACHIEVEMENT_IDS) {
      expect(ACHIEVEMENTS[id].nameKey).toMatch(/^achievement\./);
      expect(ACHIEVEMENTS[id].descKey).toMatch(/^achievement\./);
      expect(ACHIEVEMENTS[id].titleKey).toMatch(/^achievement\./);
    }
    expect(achievementById('nope')).toBeUndefined();
    expect(eliteKillAchievementsFor(0)).toEqual([]);
    expect(eliteKillAchievementsFor(1)).toEqual(['eliteHunter']);
    expect(eliteKillAchievementsFor(9)).toEqual(['eliteHunter']);
    expect(eliteKillAchievementsFor(10)).toEqual(['eliteHunter', 'eliteSlayer']);
  });

  it('resolves raster icons for the 9 new bases through asset aliases', () => {
    for (const id of ['dawnReaver', 'gloamfang', 'bulwarkAegis', 'stormCrown', 'ashenMantle', 'gamblersWraps', 'riftstalkersTreads', 'cinderheart', 'sovereignSignet']) {
      expect(itemArtUrl(id), id).toContain('assets/art/items/');
      expect(itemArtUrl(id), id).toContain('.webp');
    }
    expect(itemArtUrl('unknownBase')).toBeNull();
  });
});

describe('D-23 (B) — elite set drops', () => {
  it('elite kills can produce a set piece with a valid setId', () => {
    const sim = new GameSim({ seed: 888, autoWaves: false, firstWaveDelay: 999 });
    const privateSim = sim as unknown as {
      damageEnemy: (e: unknown, n: number, k: string, o: { heavy: boolean; knockback: number; stun: number; canCrit: boolean }) => boolean;
    };
    let setDrops = 0;
    for (let i = 0; i < 40; i += 1) {
      const elite = sim.spawnEnemy('thrall', { x: 12, y: 8 }, 1, 0, false, { elite: true, affix: 'frenzy' });
      privateSim.damageEnemy(elite, 99999, 'basic', { heavy: false, knockback: 0, stun: 0, canCrit: false });
      sim.drainEvents();
      for (const loot of sim.loot) {
        if (loot.kind === 'item' && loot.item.rarity === 'set') {
          expect(setById(loot.item.setId)).toBeDefined();
          setDrops += 1;
        }
      }
      sim.loot = [];
    }
    expect(setDrops).toBeGreaterThan(0);
  });
});
