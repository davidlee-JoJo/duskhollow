import { describe, expect, it } from 'vitest';
import {
  createDefaultBuild,
  learnTalent,
  respecBuild,
  spendAttribute,
  upgradeSkill,
  type BuildState,
} from '../../content/build';
import { HUB_PLATE_IDS, HUB_PLATES, RESPEC_FREE_COUNT, STASH_CAPACITY } from '../../content/hub';
import { createDefaultChapterState, reoathChapter } from './chapter';
import {
  emptyEquipmentRecord,
  equipmentToGear,
  itemStatLines,
  normalizeItem,
  upgradeBonusLines,
  type ItemInstance,
} from './items';
import {
  addItemAuto,
  createEmptyProfile,
  emptyInventory,
  type ProfileState,
} from './inventory';
import {
  acceptBounty,
  activeHubPlateId,
  applyBountyEvent,
  buyShopOffer,
  claimBounty,
  createDefaultHubState,
  currentBounty,
  depositToStash,
  discoverCodex,
  freeRespecsLeft,
  hasRespecTarget,
  nextBounty,
  normalizeHubState,
  ownedLegendaryIds,
  refineCost,
  refineItem,
  respecAtElowen,
  respecGoldCost,
  restockShop,
  rollShopStock,
  withdrawFromStash,
  type HubState,
} from './hub';
import { makeSaveData, migrateSave, parseImport, serializeSave, SAVE_VERSION } from '../save/saveStore';

function item(baseId: string, overrides: Partial<ItemInstance> = {}): ItemInstance {
  return {
    uid: `test_${baseId}_${Math.random().toString(36).slice(2, 8)}`,
    baseId,
    rarity: 'common',
    ilvl: 1,
    affixes: [],
    upgradeLevel: 0,
    ...overrides,
  };
}

function profileWith(items: ItemInstance[], gold = 0, emberDust = 0): ProfileState {
  let inventory = emptyInventory();
  for (const it of items) {
    const next = addItemAuto(inventory, it);
    if (!next) throw new Error('test bag overflow');
    inventory = next;
  }
  const base = createEmptyProfile();
  return {
    ...base,
    gold,
    materials: { ...base.materials, emberDust },
    inventory,
  };
}

function hubWith(overrides: Partial<HubState> = {}): HubState {
  return { ...createDefaultHubState(), ...overrides };
}

describe('D-4 — save v4: zoneId + hub state migration', () => {
  it('makeSaveData defaults to v4 with the hub zone and an empty hub state', () => {
    const save = makeSaveData({}, 1234);
    expect(SAVE_VERSION).toBe(4);
    expect(save.version).toBe(4);
    expect(save.zoneId).toBe('hub');
    expect(save.hub).toEqual(createDefaultHubState());
  });

  it('migrates v3 saves into v4 with hub defaults, preserving character and profile data', () => {
    const v3 = {
      version: 3,
      savedAt: 1_700_000_000_000,
      build: { ...createDefaultBuild('gloamhunter'), level: 6, xp: 12 },
      profile: {
        gold: 77,
        materials: { emberDust: 3, shard: 1, gloamResidue: 0, legendaryEssence: 0 },
        inventory: { cols: 10, rows: 6, items: [] },
        equipment: emptyEquipmentRecord(),
      },
      bestWave: 4,
      quests: { 'q.firstBlood': { progress: 8, completed: true } },
      character: { name: 'Vesper', difficulty: 'oathkeeper', createdAt: 555 },
    };
    const migrated = migrateSave(v3);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(SAVE_VERSION);
    expect(migrated!.zoneId).toBe('hub');
    expect(migrated!.hub).toEqual(createDefaultHubState());
    expect(migrated!.build.classId).toBe('gloamhunter');
    expect(migrated!.build.level).toBe(6);
    expect(migrated!.character.name).toBe('Vesper');
    expect(migrated!.profile.gold).toBe(77);

    // v2 / v0 still migrate through the same pipeline.
    expect(migrateSave({ version: 2, savedAt: 1, build: { skillPoints: 6, talentPoints: 12 } })!.zoneId).toBe('hub');
    expect(migrateSave({ build: createDefaultBuild(), profile: v3.profile })!.version).toBe(SAVE_VERSION);
    expect(migrateSave({ ...v3, version: SAVE_VERSION + 1 })).toBeNull();
  });

  it('round-trips zoneId, stash, shop, codex and bounty through export/import', () => {
    const stashItem = item('ironSword', { uid: 'stash_1', upgradeLevel: 2 });
    const hub = hubWith({
      stash: [stashItem],
      shopRestock: 2,
      shopPurchased: ['2-0'],
      respecUsed: 2,
      codex: { monsters: ['thrall', 'knight'], legendaries: ['oathkeepersBand'], story: ['oath', 'cinderhold'] },
      bounty: { activeId: 'bounty.waves', progress: 1, completed: false, claimedCount: 1 },
    });
    const save = makeSaveData(
      { build: createDefaultBuild('cinderweaver'), zoneId: 'proving', hub, character: { name: 'Emberly', difficulty: 'wayfarer', createdAt: 9 } },
      1_800_000_000_000,
    );
    expect(save.zoneId).toBe('proving');
    const parsed = parseImport(serializeSave(save));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.save.zoneId).toBe('proving');
    expect(parsed.save.hub.stash).toEqual([stashItem]);
    expect(parsed.save.hub.shopRestock).toBe(2);
    expect(parsed.save.hub.shopPurchased).toEqual(['2-0']);
    expect(parsed.save.hub.respecUsed).toBe(2);
    expect(parsed.save.hub.codex).toEqual({
      monsters: ['thrall', 'knight'],
      legendaries: ['oathkeepersBand'],
      story: ['oath', 'cinderhold'],
    });
    expect(parsed.save.hub.bounty).toEqual({ activeId: 'bounty.waves', progress: 1, completed: false, claimedCount: 1 });
  });

  it('normalizeHubState repairs garbage, unknown ids, duplicate stashes, overlarge values and bounties', () => {
    expect(normalizeHubState(null)).toEqual(createDefaultHubState());
    expect(normalizeHubState('nope')).toEqual(createDefaultHubState());

    const valid = item('copperBand', { uid: 'dup' });
    const many = Array.from({ length: STASH_CAPACITY + 5 }, (_, i) => item('copperBand', { uid: `s_${i}` }));
    const repaired = normalizeHubState({
      stash: [valid, valid, { uid: 'bad', baseId: 'not-a-base' }, ...many],
      codex: { monsters: ['thrall', 'thrall', 'dragon'], legendaries: ['oathkeepersBand', 'fake'], story: ['oath', 'nope'] },
      respecUsed: -4,
      shopRestock: 3.9,
      shopPurchased: ['0-1', '0-1', 7],
      bounty: { activeId: 'bounty.clear', progress: 999, claimedCount: 2.8 },
    });
    expect(repaired.stash).toHaveLength(STASH_CAPACITY);
    expect(repaired.stash.filter((i) => i.uid === 'dup')).toHaveLength(1);
    expect(repaired.codex).toEqual({ monsters: ['thrall'], legendaries: ['oathkeepersBand'], story: ['oath'] });
    expect(repaired.respecUsed).toBe(0);
    expect(repaired.shopRestock).toBe(3);
    expect(repaired.shopPurchased).toEqual(['0-1']);
    expect(repaired.bounty).toEqual({ activeId: 'bounty.clear', progress: 12, completed: true, claimedCount: 2 });

    const bogusBounty = normalizeHubState({ bounty: { activeId: 'nope', progress: 5, claimedCount: 3 } });
    expect(bogusBounty.bounty).toEqual({ activeId: null, progress: 0, completed: false, claimedCount: 3 });

    // Unknown zone ids fall back to the hub.
    const odd = migrateSave({ version: 4, build: createDefaultBuild(), zoneId: 'moon', hub: { shopRestock: 'x' } });
    expect(odd!.zoneId).toBe('hub');
    expect(odd!.hub.shopRestock).toBe(0);
  });
});

describe('D-4 — Orrin: shop stock, buying, selling & restocking', () => {
  it('rollShopStock is deterministic for a character seed + restock counter and offers unique stable ids', () => {
    const a = rollShopStock(555, 0);
    const b = rollShopStock(555, 0);
    expect(a).toHaveLength(8);
    expect(a.map((o) => o.id)).toEqual(b.map((o) => o.id));
    expect(a.map((o) => o.item)).toEqual(b.map((o) => o.item));
    expect(a.map((o) => o.price)).toEqual(b.map((o) => o.price));
    expect(new Set(a.map((o) => o.item.uid)).size).toBe(8);
    expect(a.every((o) => o.price > 0 && o.item.uid.startsWith('shop_0_'))).toBe(true);

    const next = rollShopStock(555, 1);
    expect(next.map((o) => o.id)).not.toEqual(a.map((o) => o.id));
    expect(next.every((o) => o.item.uid.startsWith('shop_1_'))).toBe(true);
    // Restocking re-rolls affixes (shelf order stays the same).
    expect(next.map((o) => o.item.baseId)).toEqual(a.map((o) => o.item.baseId));
    expect(next.map((o) => o.item.affixes)).not.toEqual(a.map((o) => o.item.affixes));
  });

  it('buys an offer once: deducts gold, places the item in the bag and rejects repeats / poverty / full bag', () => {
    const offer = rollShopStock(42, 0)[0]!;
    const hub = createDefaultHubState();
    const poor = profileWith([], offer.price - 1);
    expect(buyShopOffer(poor, hub, offer)).toEqual({ ok: false, reason: 'gold' });

    const rich = profileWith([], offer.price + 100);
    const bought = buyShopOffer(rich, hub, offer);
    expect(bought.ok).toBe(true);
    if (bought.ok) {
      expect(bought.profile.gold).toBe(100);
      expect(bought.profile.inventory.items.map((p) => p.item.uid)).toContain(offer.item.uid);
      expect(bought.hub.shopPurchased).toEqual([offer.id]);
      expect(buyShopOffer(bought.profile, bought.hub, offer)).toEqual({ ok: false, reason: 'sold' });
    }

    // Fill the whole grid with 2×2 items so nothing else fits.
    let full = profileWith([], 9999);
    const blockers = Array.from({ length: 15 }, (_, i) => item('paddedHauberk', { uid: `blocker_${i}` }));
    full = profileWith(blockers, 9999);
    expect(buyShopOffer(full, hub, offer)).toEqual({ ok: false, reason: 'space' });
  });

  it('restockShop charges 25 gold, advances the restock counter and clears purchases', () => {
    const hub = hubWith({ shopRestock: 0, shopPurchased: ['0-0', '0-3'] });
    const poor = profileWith([], 24);
    expect(restockShop(poor, hub)).toEqual({ ok: false, reason: 'gold' });
    const rich = profileWith([], 30);
    const res = restockShop(rich, hub);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.profile.gold).toBe(5);
      expect(res.hub.shopRestock).toBe(1);
      expect(res.hub.shopPurchased).toEqual([]);
    }
  });

  it('D-19: refineCost keeps the +1..+5 curve, adds high-tier steps up to +10, then stops', () => {
    const sword = item('ironSword', { upgradeLevel: 0 });
    expect(refineCost(sword)).toEqual({ gold: 20, emberDust: 1 });
    expect(refineCost({ ...sword, upgradeLevel: 4 })).toEqual({ gold: 52, emberDust: 5 });
    // D-19: +5 → +6 is the first high-tier step: gold ×1.25 and +2 Ember Dust.
    expect(refineCost({ ...sword, upgradeLevel: 5 })).toEqual({ gold: 75, emberDust: 8 });
    expect(refineCost({ ...sword, upgradeLevel: 9 })).toEqual({ gold: 207, emberDust: 20 });
    expect(refineCost({ ...sword, upgradeLevel: 10 })).toBeNull();
    const cheap = item('hideBelt', { upgradeLevel: 0 }); // round(20 × 0.5) = 10
    expect(refineCost(cheap)).toEqual({ gold: 10, emberDust: 1 });
  });

  it('refines bag and equipped items, deducts gold + Ember Dust and enforces limits', () => {
    const sword = item('ironSword', { uid: 'bag_sword', upgradeLevel: 0 });
    const armor = item('paddedHauberk', { uid: 'eq_armor', upgradeLevel: 4 });
    let profile = profileWith([sword], 200, 10);
    profile = { ...profile, equipment: { ...profile.equipment, chest: armor } };

    const first = refineItem(profile, 'bag_sword');
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.level).toBe(1);
      expect(first.profile.gold).toBe(180);
      expect(first.profile.materials.emberDust).toBe(9);
      expect(first.profile.inventory.items[0]!.item.upgradeLevel).toBe(1);
    }

    const equipped = refineItem(profile, 'eq_armor');
    expect(equipped.ok).toBe(true);
    if (equipped.ok) {
      expect(equipped.level).toBe(5);
      expect(equipped.profile.gold).toBe(200 - 59); // round(45 × 1.3) = 59
      expect(equipped.profile.materials.emberDust).toBe(5);
      expect(equipped.profile.equipment.chest?.upgradeLevel).toBe(5);
      // D-19: +5 equipment can be refined further to +6 (round(45 × 1.5 × 1.25) = 84 gold, 8 dust).
      const sixth = refineItem(
        { ...profileWith([], 100, 8), equipment: equipped.profile.equipment },
        'eq_armor',
      );
      expect(sixth.ok).toBe(true);
      if (sixth.ok) {
        expect(sixth.level).toBe(6);
        expect(sixth.profile.gold).toBe(100 - 84);
        expect(sixth.profile.materials.emberDust).toBe(0);
        expect(sixth.profile.equipment.chest?.upgradeLevel).toBe(6);
      }
    }

    const maxed = item('ironSword', { uid: 'maxed_sword', upgradeLevel: 10 });
    expect(refineItem(profileWith([maxed], 999, 99), 'maxed_sword')).toEqual({ ok: false, reason: 'maxLevel' });
    expect(refineItem(profileWith([sword], 5, 10), 'bag_sword')).toEqual({ ok: false, reason: 'gold' });
    expect(refineItem(profileWith([sword], 200, 0), 'bag_sword')).toEqual({ ok: false, reason: 'material' });
    expect(refineItem(profileWith([sword], 200, 10), 'ghost')).toEqual({ ok: false, reason: 'notFound' });
  });

  it('D-19: item schema accepts +6..+10 refine levels (and rejects > +10)', () => {
    const seeded = item('ironSword', { uid: 'high_refine', upgradeLevel: 10 });
    expect(normalizeItem(seeded)?.upgradeLevel).toBe(10);
    expect(normalizeItem({ ...seeded, upgradeLevel: 11 })).toBeNull();
    const save = makeSaveData({ profile: profileWith([seeded], 0, 0) });
    const reparsed = migrateSave(JSON.parse(serializeSave(save)));
    expect(reparsed?.profile.inventory.items[0]?.item.upgradeLevel).toBe(10);
  });

  it('refine bonuses flow into item stat lines and gear stats (weapons → damage%, others → armor)', () => {
    const sword = item('ironSword', { upgradeLevel: 2 });
    expect(upgradeBonusLines(sword)).toEqual([{ stat: 'basicDamagePct', value: 3, source: 'upgrade' }]);
    const swordLines = itemStatLines(sword);
    expect(swordLines.filter((l) => l.stat === 'basicDamagePct').reduce((s, l) => s + l.value, 0)).toBe(9);
    expect(equipmentToGear({ ...emptyEquipmentRecord(), mainHand: sword }).basicDamagePct).toBeCloseTo(0.09, 6);

    const halberd = item('oathHalberd', { upgradeLevel: 1 });
    expect(upgradeBonusLines(halberd).map((l) => [l.stat, l.value])).toEqual([
      ['damagePct', 1.5],
      ['basicDamagePct', 1.5],
    ]);

    const armor = item('paddedHauberk', { upgradeLevel: 3 });
    expect(upgradeBonusLines(armor)).toEqual([{ stat: 'armor', value: 6, source: 'upgrade' }]);
    expect(equipmentToGear({ ...emptyEquipmentRecord(), chest: armor }).armor).toBe(18);

    // Non-armour, non-weapon bases still benefit: +2 armor per level.
    const ring = item('copperBand', { upgradeLevel: 1 });
    expect(upgradeBonusLines(ring)).toEqual([{ stat: 'armor', value: 2, source: 'upgrade' }]);
    expect(upgradeBonusLines(item('copperBand'))).toEqual([]);
  });
});

describe('D-4 — Old Pell: stash & codex skeleton', () => {
  it('deposits and withdraws items while enforcing capacity and bag space', () => {
    const sword = item('ironSword', { uid: 'bag_1' });
    const ring = item('copperBand', { uid: 'bag_2' });
    const profile = profileWith([sword, ring], 0);
    let hub = createDefaultHubState();

    const dep = depositToStash(profile, hub, 'bag_1');
    expect(dep.ok).toBe(true);
    if (!dep.ok) return;
    expect(dep.profile.inventory.items.map((p) => p.item.uid)).toEqual(['bag_2']);
    expect(dep.hub.stash.map((i) => i.uid)).toEqual(['bag_1']);

    const back = withdrawFromStash(dep.profile, dep.hub, 'bag_1');
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(back.profile.inventory.items).toHaveLength(2);
    expect(back.hub.stash).toEqual([]);

    expect(depositToStash(profile, hub, 'ghost')).toEqual({ ok: false, reason: 'notFound' });
    expect(withdrawFromStash(profile, hub, 'ghost')).toEqual({ ok: false, reason: 'notFound' });

    // Full stash → stashFull.
    hub = hubWith({ stash: Array.from({ length: STASH_CAPACITY }, (_, i) => item('copperBand', { uid: `s_${i}` })) });
    expect(depositToStash(profile, hub, 'bag_1')).toEqual({ ok: false, reason: 'stashFull' });

    // Full bag → withdraw fails with space.
    const blockers = Array.from({ length: 15 }, (_, i) => item('paddedHauberk', { uid: `blocker_${i}` }));
    const full = profileWith(blockers, 0);
    const stashHub = hubWith({ stash: [sword] });
    expect(withdrawFromStash(full, stashHub, 'bag_1')).toEqual({ ok: false, reason: 'space' });
  });

  it('records known codex discoveries idempotently and derives owned legendaries', () => {
    let hub = createDefaultHubState();
    hub = discoverCodex(hub, 'monsters', 'thrall');
    expect(hub.codex.monsters).toEqual(['thrall']);
    expect(discoverCodex(hub, 'monsters', 'thrall')).toBe(hub);
    expect(discoverCodex(hub, 'monsters', 'not-a-monster')).toBe(hub);
    hub = discoverCodex(hub, 'story', 'oath');
    expect(hub.codex.story).toEqual(['oath']);

    const band = item('oathkeepersBand', { uid: 'band', rarity: 'legendary', legendaryId: 'oathkeepersBand', ilvl: 9 });
    const pendant = item('lastEmberPendant', { uid: 'pendant', rarity: 'legendary', legendaryId: 'lastEmberPendant', ilvl: 9 });
    const profile = profileWith([band], 0);
    profile.equipment = { ...profile.equipment, amulet: pendant };
    const withStash = hubWith({ stash: [item('bellMaul', { uid: 'stash_bell', legendaryId: 'bellwardenRebuke' })] });
    expect(ownedLegendaryIds(profile, withStash)).toEqual(['bellwardenRebuke', 'oathkeepersBand', 'lastEmberPendant']);
  });
});

describe('D-4 — Sister Elowen: respec quota and refunds', () => {
  it('respec costs: first three are free, then 50 / 100 / 150 gold', () => {
    expect(freeRespecsLeft(0)).toBe(RESPEC_FREE_COUNT);
    expect(freeRespecsLeft(2)).toBe(1);
    expect(freeRespecsLeft(3)).toBe(0);
    expect([0, 1, 2, 3, 4, 5].map(respecGoldCost)).toEqual([0, 0, 0, 50, 100, 150]);
  });

  it('respecBuild refunds unspent + invested points (level-up points are never lost)', () => {
    // Level 4 character: 6 + 3 = 9 skill points, 12 + 3 = 15 talent points, 3 × 2 = 6 attribute points.
    let build: BuildState = {
      ...createDefaultBuild('ironbound'),
      level: 4,
      xp: 33,
      skillPoints: 9,
      talentPoints: 15,
      attributePoints: 6,
    };
    const customLoadout = { RMB: 'cinderSweep' as const, Q: 'unbroken' as const, E: 'oathfireBrand' as const, R: 'gravebreaker' as const };
    build = { ...build, loadout: customLoadout };
    build = upgradeSkill(build, 'rivingArc');
    build = upgradeSkill(build, 'rivingArc');
    build = learnTalent(build, 'iw.steadfast');
    build = spendAttribute(build, 'might');
    build = spendAttribute(build, 'vigor');
    expect(hasRespecTarget(build)).toBe(true);

    const fresh = respecBuild(build);
    expect(fresh.level).toBe(4);
    expect(fresh.xp).toBe(33);
    expect(fresh.skillPoints).toBe(9);
    expect(fresh.talentPoints).toBe(15);
    expect(fresh.attributePoints).toBe(6);
    expect(fresh.attributes).toEqual({ might: 0, finesse: 0, vigor: 0, will: 0 });
    expect(fresh.skillLevels.rivingArc).toBe(1);
    expect(fresh.talents).toEqual({});
    expect(fresh.loadout).toEqual(customLoadout);
    expect(hasRespecTarget(fresh)).toBe(false);
  });

  it('respecAtElowen gives three free resets, then charges gold, and rejects empty builds / poverty', () => {
    const spent = upgradeSkill(createDefaultBuild('gloamhunter'), 'piercingShot');
    const profile = profileWith([], 200);
    let hub = createDefaultHubState();
    let current = spent;

    expect(respecAtElowen(createDefaultBuild('gloamhunter'), profile, hub)).toEqual({ ok: false, reason: 'nothingToReset' });

    for (let i = 0; i < 3; i += 1) {
      const res = respecAtElowen(spent, profile, hub);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.free).toBe(true);
      expect(res.cost).toBe(0);
      expect(res.profile.gold).toBe(200);
      hub = res.hub;
      current = res.build;
    }
    expect(hub.respecUsed).toBe(3);
    expect(respecGoldCost(hub.respecUsed)).toBe(50);

    const fourth = respecAtElowen(spent, profile, hub);
    expect(fourth.ok).toBe(true);
    if (fourth.ok) {
      expect(fourth.free).toBe(false);
      expect(fourth.cost).toBe(50);
      expect(fourth.profile.gold).toBe(150);
      expect(fourth.hub.respecUsed).toBe(4);
    }
    // After the free resets the build is fully refunded (Lv 1 pool: 6 skill + 12 talent points).
    expect(current.skillPoints).toBe(6);
    expect(current.talentPoints).toBe(12);
    expect(hasRespecTarget(current)).toBe(false);

    const poor = profileWith([], 10);
    expect(respecAtElowen(spent, poor, hub)).toEqual({ ok: false, reason: 'gold' });
  });
});

describe('D-4 — Mara: bounty accept / progress / report rotation', () => {
  it('hands out the first bounty, rejects a second, and only progresses on matching events', () => {
    const hub = createDefaultHubState();
    expect(currentBounty(hub)).toBeNull();
    expect(nextBounty(hub).id).toBe('bounty.clear');
    expect(claimBounty(hub)).toEqual({ ok: false, reason: 'notFound' });

    const accepted = acceptBounty(hub);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.bounty.id).toBe('bounty.clear');
    expect(currentBounty(accepted.hub)?.id).toBe('bounty.clear');
    expect(acceptBounty(accepted.hub)).toEqual({ ok: false, reason: 'alreadyActive' });
    expect(claimBounty(accepted.hub)).toEqual({ ok: false, reason: 'notComplete' });

    let state = accepted.hub;
    // Wrong event kinds do nothing.
    expect(applyBountyEvent(state, 'wave')).toBe(state);
    expect(applyBountyEvent(state, 'chest')).toBe(state);

    for (let i = 0; i < 11; i += 1) state = applyBountyEvent(state, 'kill');
    expect(state.bounty).toMatchObject({ progress: 11, completed: false });
    state = applyBountyEvent(state, 'kill');
    expect(state.bounty).toMatchObject({ progress: 12, completed: true });
    // Extra kills after completion do not overflow the counter.
    expect(applyBountyEvent(state, 'kill')).toBe(state);
  });

  it('reports a finished bounty for its reward, then rotates to the next bounty', () => {
    const first = acceptBounty(createDefaultHubState());
    if (!first.ok) throw new Error('first bounty should be offered');
    let state = first.hub;
    for (let i = 0; i < 12; i += 1) state = applyBountyEvent(state, 'kill');
    const claimed = claimBounty(state);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;
    expect(claimed.bounty.id).toBe('bounty.clear');
    expect(claimed.reward).toEqual({ gold: 35, xp: 60 });
    expect(claimed.hub.bounty).toEqual({ activeId: null, progress: 0, completed: false, claimedCount: 1 });
    expect(currentBounty(claimed.hub)).toBeNull();
    expect(nextBounty(claimed.hub).id).toBe('bounty.waves');

    // Second bounty: 2 waves.
    const second = acceptBounty(claimed.hub);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.bounty.id).toBe('bounty.waves');
    let s2 = applyBountyEvent(second.hub, 'wave');
    expect(s2.bounty.progress).toBe(1);
    s2 = applyBountyEvent(s2, 'wave');
    expect(s2.bounty.completed).toBe(true);
    const c2 = claimBounty(s2);
    expect(c2.ok).toBe(true);
    if (!c2.ok) return;
    expect(c2.reward).toEqual({ gold: 45, xp: 80, emberDust: 2 });
    expect(c2.hub.bounty.claimedCount).toBe(2);
    expect(nextBounty(c2.hub).id).toBe('bounty.chest');

    // Third bounty → claims → cycles back to the first.
    const third = acceptBounty(c2.hub);
    if (!third.ok) throw new Error('third bounty should be offered');
    let s3 = applyBountyEvent(applyBountyEvent(third.hub, 'chest'), 'chest');
    const c3 = claimBounty(s3);
    expect(c3.ok).toBe(true);
    if (!c3.ok) return;
    expect(c3.reward).toEqual({ gold: 30, xp: 50, shard: 1 });
    expect(c3.hub.bounty.claimedCount).toBe(3);
    expect(nextBounty(c3.hub).id).toBe('bounty.ch1.waystone');
  });
});

describe('D-19 — chapter-specific hub plates', () => {
  it('follows campaign progress: Cinderhold → Saltmere → Embergate → Last Bastion', () => {
    const base = createDefaultChapterState();
    expect(activeHubPlateId(base)).toBe('ch1');
    expect(activeHubPlateId({ ...base, ch1Cleared: true })).toBe('ch2');
    expect(activeHubPlateId({ ...base, ch1Cleared: true, ch2Cleared: true })).toBe('ch3');
    expect(activeHubPlateId({ ...base, ch1Cleared: true, ch2Cleared: true, ch3Cleared: true })).toBe('ch4');
    // Cleared Chapter 4 stays at the Last Bastion until a re-oath cycle restarts the journey.
    const allCleared = { ...base, ch1Cleared: true, ch2Cleared: true, ch3Cleared: true, ch4Cleared: true };
    expect(activeHubPlateId(allCleared)).toBe('ch4');

    const reoathed = reoathChapter({
      ...allCleared,
      ch1Clears: 1,
      ch2Clears: 1,
      ch3Clears: 1,
      ch4Clears: 1,
      cycle: 1,
    });
    expect(reoathed?.cycle).toBe(2);
    expect(activeHubPlateId(reoathed!)).toBe('ch1');
  });

  it('defines a plate id, locale keys and in-bounds NPC anchors for all four hub towns', () => {
    expect(HUB_PLATE_IDS).toEqual(['ch1', 'ch2', 'ch3', 'ch4']);
    for (const id of HUB_PLATE_IDS) {
      const plate = HUB_PLATES[id];
      expect(plate.id).toBe(id);
      expect(plate.mapId).toBe(`${id}-hub`);
      expect(plate.eyebrowKey).toBe(`hub.plate.${id}.eyebrow`);
      expect(plate.titleKey).toBe(`hub.plate.${id}.title`);
      expect(plate.subtitleKey).toBe(`hub.plate.${id}.subtitle`);
      expect(Object.keys(plate.npcPos).sort()).toEqual(['elowen', 'mara', 'oldPell', 'orrin']);
      for (const pos of Object.values(plate.npcPos)) {
        expect(pos.x).toBeGreaterThanOrEqual(5);
        expect(pos.x).toBeLessThanOrEqual(95);
        expect(pos.y).toBeGreaterThanOrEqual(20);
        expect(pos.y).toBeLessThanOrEqual(86);
      }
    }
  });
});
