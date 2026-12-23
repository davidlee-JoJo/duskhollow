import { describe, expect, it } from 'vitest';
import { baseById } from '../../content/items';
import {
  addItemAuto,
  canAddItem,
  canPlace,
  cellOccupant,
  createDefaultProfile,
  cursorStep,
  emptyInventory,
  equipFromInventory,
  findFreeSpot,
  footprintOf,
  moveItem,
  normalizeProfile,
  removeItem,
  salvageAllJunk,
  salvageItem,
  sellItem,
  targetSlotFor,
  unequipSlot,
  type EquipResult,
  type InventoryState,
  type ProfileState,
} from './inventory';
import { emptyEquipmentRecord, type ItemInstance } from './items';

let uidSeq = 0;
function item(baseId: string, rarity: ItemInstance['rarity'] = 'common', ilvl = 1, uid?: string): ItemInstance {
  uidSeq += 1;
  return {
    uid: uid ?? `test_${uidSeq}`,
    baseId,
    rarity,
    ilvl,
    affixes: [],
    upgradeLevel: 0,
  };
}

function mustEquip(profile: ProfileState, uid: string): EquipResult & { ok: true } {
  const res = equipFromInventory(profile, uid);
  if (!res.ok) throw new Error(`equip failed: ${res.reason}`);
  return res;
}

function withInventory(profile: ProfileState, items: ItemInstance[]): ProfileState {
  let inventory = profile.inventory;
  for (const it of items) {
    const next = addItemAuto(inventory, it);
    if (!next) throw new Error('test bag overflow');
    inventory = next;
  }
  return { ...profile, inventory };
}

describe('P2B — inventory grid', () => {
  it('default profile has three non-overlapping starter items', () => {
    const profile = createDefaultProfile();
    expect(profile.inventory.items).toHaveLength(3);
    expect(profile.inventory.cols).toBe(10);
    expect(profile.inventory.rows).toBe(6);
    for (const placed of profile.inventory.items) {
      expect(canPlace(profile.inventory, placed.item, placed.x, placed.y, placed.item.uid)).toBe(true);
    }
    expect(profile.equipment.mainHand).toBeNull();
  });

  it('places items top-left first and respects footprints (1×1 / 1×2 / 2×2)', () => {
    let inv = emptyInventory();
    const chest = item('paddedHauberk'); // 2×2
    const sword = item('ironSword'); // 1×2
    const ring = item('copperBand'); // 1×1
    inv = addItemAuto(inv, chest)!;
    expect(inv.items[0]).toMatchObject({ x: 0, y: 0 });
    inv = addItemAuto(inv, sword)!;
    expect(inv.items[1]).toMatchObject({ x: 2, y: 0 });
    inv = addItemAuto(inv, ring)!;
    expect(inv.items[2]).toMatchObject({ x: 3, y: 0 });

    expect(footprintOf(chest)).toEqual({ w: 2, h: 2 });
    expect(footprintOf(sword)).toEqual({ w: 1, h: 2 });
    expect(footprintOf(ring)).toEqual({ w: 1, h: 1 });

    // Bounds and overlap rules.
    expect(canPlace(inv, ring, 10, 0)).toBe(false);
    expect(canPlace(inv, chest, 9, 5)).toBe(false);
    expect(canPlace(inv, chest, 3, 0)).toBe(false); // overlaps the ring at (3,0)
    expect(canPlace(inv, chest, 4, 0)).toBe(true);
    expect(canPlace(inv, ring, 0, 0)).toBe(false); // inside the chest footprint
    expect(canPlace(inv, chest, 0, 0, chest.uid)).toBe(true); // ignoring itself
    expect(canPlace(inv, chest, 0.5, 0)).toBe(false); // non-integer cell
    expect(cellOccupant(inv, 1, 1)?.item.uid).toBe(chest.uid);
    expect(cellOccupant(inv, 3, 0)?.item.uid).toBe(ring.uid);
    expect(cellOccupant(inv, 9, 5)).toBeNull();
  });

  it('reports a full inventory when no footprint fits', () => {
    let inv = emptyInventory();
    for (let i = 0; i < 60; i += 1) {
      const next = addItemAuto(inv, item('copperBand', 'common', 1, `fill_${i}`));
      expect(next).not.toBeNull();
      inv = next!;
    }
    const extra = item('copperBand');
    expect(findFreeSpot(inv, extra)).toBeNull();
    expect(addItemAuto(inv, extra)).toBeNull();
    expect(canAddItem(inv, extra)).toBe(false);

    // Freeing a single cell admits a 1×1 item but not a 1×2 sword.
    const freed = removeItem(inv, 'fill_59');
    expect(canAddItem(freed, extra)).toBe(true);
    expect(canAddItem(freed, item('ironSword'))).toBe(false);
  });

  it('moves items only onto legal free cells', () => {
    let inv = emptyInventory();
    const a = item('paddedHauberk', 'common', 1, 'a');
    const b = item('copperBand', 'common', 1, 'b');
    inv = addItemAuto(addItemAuto(inv, a)!, b)!;
    const moved = moveItem(inv, 'b', 5, 4);
    expect(moved).not.toBeNull();
    expect(moved!.items.find((p) => p.item.uid === 'b')).toMatchObject({ x: 5, y: 4 });
    expect(moveItem(moved!, 'b', 0, 0)).toBeNull(); // occupied by the 2×2 chest
    expect(moveItem(moved!, 'b', 9, 9)).toBeNull(); // out of bounds
    expect(moveItem(moved!, 'missing', 1, 1)).toBeNull();
    // Moving an item onto its own current position is a no-op success.
    expect(moveItem(moved!, 'b', 5, 4)).toBe(moved);
  });

  it('cursorStep clamps to the grid bounds', () => {
    expect(cursorStep({ x: 0, y: 0 }, -1, -1)).toEqual({ x: 0, y: 0 });
    expect(cursorStep({ x: 9, y: 5 }, 1, 1)).toEqual({ x: 9, y: 5 });
    expect(cursorStep({ x: 3, y: 2 }, 2, -1)).toEqual({ x: 5, y: 1 });
  });
});

describe('P2B — equipping, unequipping and swapping', () => {
  it('equips weapons/armor into the matching slot and swaps the old item back into the bag', () => {
    let profile = createDefaultProfile();
    const res = mustEquip(profile, 'starter_ironSword');
    expect(res.slot).toBe('mainHand');
    profile = res.profile;
    expect(profile.equipment.mainHand?.uid).toBe('starter_ironSword');
    expect(profile.inventory.items.some((p) => p.item.uid === 'starter_ironSword')).toBe(false);

    const sword2 = item('ashenBlade', 'magic', 8, 'sword2');
    profile = withInventory(profile, [sword2]);
    const res2 = mustEquip(profile, 'sword2');
    profile = res2.profile;
    expect(profile.equipment.mainHand?.uid).toBe('sword2');
    expect(profile.inventory.items.some((p) => p.item.uid === 'starter_ironSword')).toBe(true);
  });

  it('two-handed weapons displace the off-hand and block off-hand swaps while equipped', () => {
    let profile = createDefaultProfile();
    profile = withInventory(profile, [
      item('woodBuckler', 'common', 1, 'shield'),
      item('towerShield', 'magic', 6, 'shield2'),
      item('warMaul', 'magic', 5, 'maul'),
    ]);
    profile = mustEquip(profile, 'shield').profile;
    expect(profile.equipment.offHand?.uid).toBe('shield');

    const equipMaul = mustEquip(profile, 'maul');
    profile = equipMaul.profile;
    expect(profile.equipment.mainHand?.uid).toBe('maul');
    expect(profile.equipment.offHand).toBeNull();
    expect(profile.inventory.items.some((p) => p.item.uid === 'shield')).toBe(true);

    // Equipping a shield now pushes the two-handed maul back into the bag.
    const equipShield2 = mustEquip(profile, 'shield2');
    profile = equipShield2.profile;
    expect(profile.equipment.offHand?.uid).toBe('shield2');
    expect(profile.equipment.mainHand).toBeNull();
    expect(profile.inventory.items.some((p) => p.item.uid === 'maul')).toBe(true);
  });

  it('rings fill ring1 then ring2, and a third ring swaps ring1', () => {
    let profile = createDefaultProfile();
    profile = withInventory(profile, [
      item('copperBand', 'common', 1, 'r1'),
      item('emberSignet', 'magic', 12, 'r2'),
      item('copperBand', 'magic', 3, 'r3'),
    ]);
    profile = mustEquip(profile, 'r1').profile;
    profile = mustEquip(profile, 'r2').profile;
    expect(profile.equipment.ring1?.uid).toBe('r1');
    expect(profile.equipment.ring2?.uid).toBe('r2');

    const swap = mustEquip(profile, 'r3');
    expect(swap.slot).toBe('ring1');
    expect(swap.profile.equipment.ring1?.uid).toBe('r3');
    expect(swap.profile.equipment.ring2?.uid).toBe('r2');
    expect(swap.profile.inventory.items.some((p) => p.item.uid === 'r1')).toBe(true);
    expect(targetSlotFor(swap.profile.equipment, 'ring')).toBe('ring1');
  });

  it('equipping fails with noSpace and leaves the profile untouched when displaced gear cannot fit', () => {
    let profile = createDefaultProfile();
    // Two-handed war maul (2×2) fills mainHand; the bag will hold only a 1×1 lantern + 59 fillers.
    profile = withInventory(profile, [item('warMaul', 'magic', 5, 'maul')]);
    profile = mustEquip(profile, 'maul').profile;
    profile = { ...profile, inventory: emptyInventory() };
    for (let i = 0; i < 59; i += 1) {
      profile = { ...profile, inventory: addItemAuto(profile.inventory, item('copperBand', 'common', 1, `f_${i}`))! };
    }
    const lantern = item('emberLantern', 'magic', 4, 'lantern'); // 1×1 off-hand
    profile = { ...profile, inventory: addItemAuto(profile.inventory, lantern)! };
    expect(profile.inventory.items).toHaveLength(60);

    // Equipping the 1×1 lantern frees one cell, but displacing the 2×2 maul needs four.
    const res = equipFromInventory(profile, 'lantern');
    expect(res).toEqual({ ok: false, reason: 'noSpace' });
    expect(profile.equipment.mainHand?.uid).toBe('maul');
    expect(profile.equipment.offHand).toBeNull();
    expect(profile.inventory.items.some((p) => p.item.uid === 'lantern')).toBe(true);

    // Free a contiguous 2×2 block in the top-left corner; the same equip then succeeds.
    let freed: InventoryState = profile.inventory;
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      const cell = cellOccupant(freed, x, y);
      if (cell) freed = removeItem(freed, cell.item.uid);
    }
    const roomy: ProfileState = { ...profile, inventory: freed };
    const ok = equipFromInventory(roomy, 'lantern');
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.profile.equipment.offHand?.uid).toBe('lantern');
      expect(ok.profile.equipment.mainHand).toBeNull();
      expect(ok.profile.inventory.items.some((p) => p.item.uid === 'maul')).toBe(true);
    }
  });

  it('unequip needs bag space; salvage and sell convert items into materials and gold', () => {
    let profile = createDefaultProfile();
    profile = mustEquip(profile, 'starter_ironSword').profile;
    const un = unequipSlot(profile, 'mainHand');
    expect(un.ok).toBe(true);
    if (!un.ok) return;
    expect(un.profile.equipment.mainHand).toBeNull();
    expect(un.profile.inventory.items.some((p) => p.item.uid === 'starter_ironSword')).toBe(true);
    expect(unequipSlot(un.profile, 'mainHand')).toEqual({ ok: false, reason: 'notFound' });

    // Salvage the common starter sword → ember dust.
    const salv = salvageItem(un.profile, 'starter_ironSword');
    expect(salv).not.toBeNull();
    expect(salv!.gained).toEqual({ emberDust: 2 });
    expect(salv!.profile.materials.emberDust).toBe(2);
    expect(salv!.profile.inventory.items.some((p) => p.item.uid === 'starter_ironSword')).toBe(false);

    // Sell a magic item for gold.
    const magic = item('ashenBlade', 'magic', 8, 'magicBlade');
    const withMagic = withInventory(salv!.profile, [magic]);
    const sold = sellItem(withMagic, 'magicBlade');
    expect(sold).not.toBeNull();
    expect(sold!.gold).toBeGreaterThan(10);
    expect(sold!.profile.gold).toBe(sold!.gold);

    // Bulk salvage only touches common & magic items.
    const rare = item('ashenBlade', 'rare', 10, 'rareBlade');
    const lucky = withInventory(withMagic, [rare]);
    const bulk = salvageAllJunk(lucky);
    expect(bulk.count).toBe(3); // 2 remaining starter commons + the sold magic blade's twin
    expect(bulk.profile.inventory.items.map((p) => p.item.uid)).toEqual(['rareBlade']);
  });

  it('unequip fails when the bag is full', () => {
    let profile = createDefaultProfile();
    profile = mustEquip(profile, 'starter_ironSword').profile;
    let inventory = emptyInventory();
    for (let i = 0; i < 60; i += 1) inventory = addItemAuto(inventory, item('copperBand', 'common', 1, `g_${i}`))!;
    profile = { ...profile, inventory };
    expect(unequipSlot(profile, 'mainHand')).toEqual({ ok: false, reason: 'noSpace' });
  });
});

describe('P2B — profile persistence normalization', () => {
  it('normalizes garbage and repairs overlaps, invalid items and mismatched slots', () => {
    expect(normalizeProfile(null).inventory.items).toHaveLength(0);
    const sword = item('ironSword', 'common', 1, 'sword');
    const ringA = item('copperBand', 'common', 1, 'ringA');
    const raw = {
      gold: 123,
      materials: { emberDust: 5, shard: 1, gloamResidue: 0, legendaryEssence: 0 },
      inventory: {
        cols: 99,
        rows: 99,
        items: [
          { item: sword, x: 0, y: 0 },
          { item: sword, x: 0, y: 0 }, // duplicate uid → dropped
          { item: ringA, x: 0, y: 0 }, // overlaps the sword → relocated
          { item: { uid: 'broken' }, x: 1, y: 1 }, // invalid → dropped
        ],
      },
      equipment: {
        mainHand: { ...item('ironSword', 'common', 1, 'legit') },
        head: item('ironSword', 'common', 1, 'wrongSlot'), // wrong slot kind → dropped
        ring2: { ...ringA }, // duplicate uid of a bag item → dropped
        bogusSlot: item('ironSword', 'common', 1, 'bogus'),
      },
    };
    const profile = normalizeProfile(raw);
    expect(profile.gold).toBe(123);
    expect(profile.inventory.cols).toBe(10);
    expect(profile.inventory.rows).toBe(6);
    expect(profile.inventory.items.map((p) => p.item.uid).sort()).toEqual(['ringA', 'sword'].sort());
    const placedRing = profile.inventory.items.find((p) => p.item.uid === 'ringA')!;
    expect(canPlace(profile.inventory, placedRing.item, placedRing.x, placedRing.y, placedRing.item.uid)).toBe(true);
    expect(profile.equipment.mainHand?.uid).toBe('legit');
    expect(profile.equipment.head).toBeNull();
    expect(profile.equipment.ring2).toBeNull();
    expect(baseById(profile.equipment.mainHand!.baseId)?.slot).toBe('mainHand');
  });

  it('moves a lone ring from ring2 into ring1 during normalization', () => {
    const ring = item('copperBand', 'common', 1, 'loneRing');
    const profile = normalizeProfile({
      gold: 0,
      materials: { emberDust: 0, shard: 0, gloamResidue: 0, legendaryEssence: 0 },
      inventory: { cols: 10, rows: 6, items: [] },
      equipment: { ring2: ring },
    });
    expect(profile.equipment.ring1?.uid).toBe('loneRing');
    expect(profile.equipment.ring2).toBeNull();
  });

  it('empty equipment record covers all ten slots', () => {
    const eq = emptyEquipmentRecord();
    expect(Object.keys(eq)).toHaveLength(10);
    expect(Object.values(eq).every((v) => v === null)).toBe(true);
  });
});
