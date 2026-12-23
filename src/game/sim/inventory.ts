import { z } from 'zod';
import { EQUIP_SLOTS, LEGENDARIES, MATERIAL_IDS, baseById, type EquipSlot, type ItemSlotKind, type MaterialId } from '../../content/items';
import { emptyEquipmentRecord, normalizeItem, salvageYield, sellPrice, type ItemInstance } from './items';

export const INVENTORY_COLS = 10;
export const INVENTORY_ROWS = 6;

export interface PlacedItem {
  item: ItemInstance;
  x: number;
  y: number;
}

export interface InventoryState {
  cols: number;
  rows: number;
  items: PlacedItem[];
}

export type MaterialsState = Record<MaterialId, number>;

export interface ProfileState {
  gold: number;
  materials: MaterialsState;
  inventory: InventoryState;
  equipment: Record<EquipSlot, ItemInstance | null>;
}

// ---------------------------------------------------------------------------
// Grid helpers (pure)
// ---------------------------------------------------------------------------

export function emptyInventory(): InventoryState {
  return { cols: INVENTORY_COLS, rows: INVENTORY_ROWS, items: [] };
}

export function footprintOf(item: ItemInstance): { w: number; h: number } {
  const base = baseById(item.baseId);
  return base ? { w: base.footprint.w, h: base.footprint.h } : { w: 1, h: 1 };
}

export function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function cellOccupant(inv: InventoryState, x: number, y: number): PlacedItem | null {
  for (const placed of inv.items) {
    const { w, h } = footprintOf(placed.item);
    if (x >= placed.x && x < placed.x + w && y >= placed.y && y < placed.y + h) return placed;
  }
  return null;
}

export function canPlace(
  inv: InventoryState,
  item: ItemInstance,
  x: number,
  y: number,
  ignoreUid?: string,
): boolean {
  const { w, h } = footprintOf(item);
  if (x < 0 || y < 0 || x + w > inv.cols || y + h > inv.rows) return false;
  if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
  for (const placed of inv.items) {
    if (placed.item.uid === ignoreUid) continue;
    const fp = footprintOf(placed.item);
    if (rectsOverlap(x, y, w, h, placed.x, placed.y, fp.w, fp.h)) return false;
  }
  return true;
}

/** Top-left first free spot for the item, or null when it does not fit. */
export function findFreeSpot(inv: InventoryState, item: ItemInstance): { x: number; y: number } | null {
  const { w, h } = footprintOf(item);
  for (let y = 0; y <= inv.rows - h; y += 1) {
    for (let x = 0; x <= inv.cols - w; x += 1) {
      if (canPlace(inv, item, x, y)) return { x, y };
    }
  }
  return null;
}

export function canAddItem(inv: InventoryState, item: ItemInstance): boolean {
  return findFreeSpot(inv, item) !== null;
}

export function addItemAuto(inv: InventoryState, item: ItemInstance): InventoryState | null {
  const spot = findFreeSpot(inv, item);
  if (!spot) return null;
  return { ...inv, items: [...inv.items, { item, x: spot.x, y: spot.y }] };
}

export function removeItem(inv: InventoryState, uid: string): InventoryState {
  if (!inv.items.some((p) => p.item.uid === uid)) return inv;
  return { ...inv, items: inv.items.filter((p) => p.item.uid !== uid) };
}

export function moveItem(inv: InventoryState, uid: string, x: number, y: number): InventoryState | null {
  const placed = inv.items.find((p) => p.item.uid === uid);
  if (!placed) return null;
  if (placed.x === x && placed.y === y) return inv;
  if (!canPlace(inv, placed.item, x, y, uid)) return null;
  return { ...inv, items: inv.items.map((p) => (p.item.uid === uid ? { ...p, x, y } : p)) };
}

/** Keyboard cursor movement, clamped to the grid. */
export function cursorStep(
  cursor: { x: number; y: number },
  dx: number,
  dy: number,
  cols = INVENTORY_COLS,
  rows = INVENTORY_ROWS,
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(cols - 1, cursor.x + dx)),
    y: Math.max(0, Math.min(rows - 1, cursor.y + dy)),
  };
}

// ---------------------------------------------------------------------------
// Profile helpers
// ---------------------------------------------------------------------------

export function emptyMaterials(): MaterialsState {
  return { emberDust: 0, shard: 0, gloamResidue: 0, legendaryEssence: 0 };
}

export function createEmptyProfile(): ProfileState {
  return {
    gold: 0,
    materials: emptyMaterials(),
    inventory: emptyInventory(),
    equipment: emptyEquipmentRecord(),
  };
}

/** Fresh profile with three common starter items to try equipping immediately. */
export function createDefaultProfile(): ProfileState {
  let inventory = emptyInventory();
  const starterBases: [string, number][] = [
    ['ironSword', 1],
    ['paddedHauberk', 1],
    ['copperBand', 2],
  ];
  for (const [baseId, ilvl] of starterBases) {
    const item: ItemInstance = {
      uid: `starter_${baseId}`,
      baseId,
      rarity: 'common',
      ilvl,
      affixes: [],
      upgradeLevel: 0,
    };
    inventory = addItemAuto(inventory, item) ?? inventory;
  }
  return { gold: 0, materials: emptyMaterials(), inventory, equipment: emptyEquipmentRecord() };
}

// ---------------------------------------------------------------------------
// Equipment operations
// ---------------------------------------------------------------------------

export type EquipFailReason = 'notFound' | 'noSpace' | 'invalid';

export type EquipResult =
  | { ok: true; profile: ProfileState; slot: EquipSlot }
  | { ok: false; reason: EquipFailReason };

/** Which equipment slot an item of this base kind goes to (rings prefer an empty ring slot). */
export function targetSlotFor(
  equipment: Record<EquipSlot, ItemInstance | null>,
  kind: ItemSlotKind,
): EquipSlot {
  if (kind === 'ring') {
    if (!equipment.ring1) return 'ring1';
    if (!equipment.ring2) return 'ring2';
    return 'ring1';
  }
  return kind;
}

export function equipFromInventory(profile: ProfileState, uid: string): EquipResult {
  const placed = profile.inventory.items.find((p) => p.item.uid === uid);
  if (!placed) return { ok: false, reason: 'notFound' };
  const item = placed.item;
  const base = baseById(item.baseId);
  if (!base) return { ok: false, reason: 'invalid' };

  const slot = targetSlotFor(profile.equipment, base.slot);
  const equipment: Record<EquipSlot, ItemInstance | null> = { ...profile.equipment };
  const displaced: ItemInstance[] = [];

  const current = equipment[slot];
  if (current) displaced.push(current);
  if (base.twoHanded && equipment.offHand && slot !== 'offHand') displaced.push(equipment.offHand);
  if (base.slot === 'offHand' && equipment.mainHand) {
    const mainBase = baseById(equipment.mainHand.baseId);
    if (mainBase?.twoHanded) displaced.push(equipment.mainHand);
  }

  // Remove the new item from the bag first, then try to stow everything it displaces.
  let inventory = removeItem(profile.inventory, uid);
  for (const old of displaced) {
    const next = addItemAuto(inventory, old);
    if (!next) return { ok: false, reason: 'noSpace' };
    inventory = next;
  }

  // Clear displaced slots, then equip.
  for (const old of displaced) {
    for (const s of EQUIP_SLOTS) {
      if (equipment[s]?.uid === old.uid) equipment[s] = null;
    }
  }
  equipment[slot] = item;
  return { ok: true, profile: { ...profile, inventory, equipment }, slot };
}

export function unequipSlot(profile: ProfileState, slot: EquipSlot): EquipResult {
  const item = profile.equipment[slot];
  if (!item) return { ok: false, reason: 'notFound' };
  const inventory = addItemAuto(profile.inventory, item);
  if (!inventory) return { ok: false, reason: 'noSpace' };
  const equipment = { ...profile.equipment, [slot]: null };
  return { ok: true, profile: { ...profile, inventory, equipment }, slot };
}

// ---------------------------------------------------------------------------
// Loot, salvage & selling
// ---------------------------------------------------------------------------

export function addGold(profile: ProfileState, amount: number): ProfileState {
  if (amount <= 0) return profile;
  return { ...profile, gold: profile.gold + Math.round(amount) };
}

export function addMaterial(profile: ProfileState, material: MaterialId, amount: number): ProfileState {
  if (amount <= 0) return profile;
  return {
    ...profile,
    materials: { ...profile.materials, [material]: (profile.materials[material] ?? 0) + Math.round(amount) },
  };
}

export function addLootItem(profile: ProfileState, item: ItemInstance): { profile: ProfileState; added: boolean } {
  const inventory = addItemAuto(profile.inventory, item);
  if (!inventory) return { profile, added: false };
  return { profile: { ...profile, inventory }, added: true };
}

export function salvageItem(profile: ProfileState, uid: string): { profile: ProfileState; gained: Partial<Record<MaterialId, number>> } | null {
  const placed = profile.inventory.items.find((p) => p.item.uid === uid);
  if (!placed) return null;
  const gained = salvageYield(placed.item);
  let materials = profile.materials;
  for (const id of MATERIAL_IDS) {
    const amount = gained[id] ?? 0;
    if (amount > 0) materials = { ...materials, [id]: materials[id] + amount };
  }
  return { profile: { ...profile, materials, inventory: removeItem(profile.inventory, uid) }, gained };
}

export function sellItem(profile: ProfileState, uid: string): { profile: ProfileState; gold: number } | null {
  const placed = profile.inventory.items.find((p) => p.item.uid === uid);
  if (!placed) return null;
  const gold = sellPrice(placed.item);
  return {
    profile: { ...profile, gold: profile.gold + gold, inventory: removeItem(profile.inventory, uid) },
    gold,
  };
}

/** Salvage every common and magic item in the bag (bulk cleanup button). */
export function salvageAllJunk(profile: ProfileState): { profile: ProfileState; count: number } {
  let next = profile;
  let count = 0;
  for (const placed of [...profile.inventory.items]) {
    if (placed.item.rarity === 'common' || placed.item.rarity === 'magic') {
      const res = salvageItem(next, placed.item.uid);
      if (res) {
        next = res.profile;
        count += 1;
      }
    }
  }
  return { profile: next, count };
}

// ---------------------------------------------------------------------------
// Persistence schema (localStorage in P2B; moved into IndexedDB in P2C)
// ---------------------------------------------------------------------------

const inventorySchema = z.object({
  cols: z.number().int().positive(),
  rows: z.number().int().positive(),
  items: z.array(
    z.object({
      item: z.unknown(),
      x: z.number().int().min(0),
      y: z.number().int().min(0),
    }),
  ),
});

const profileSchema = z.object({
  gold: z.number().int().min(0),
  materials: z.object({
    emberDust: z.number().int().min(0),
    shard: z.number().int().min(0),
    gloamResidue: z.number().int().min(0),
    legendaryEssence: z.number().int().min(0),
  }),
  inventory: inventorySchema,
  equipment: z.record(z.string(), z.unknown()),
});

/** Validate and repair persisted profile data (drops invalid items, clamps grid, resolves overlaps). */
export function normalizeProfile(raw: unknown): ProfileState {
  const fallback = createEmptyProfile();
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return fallback;
  const data = parsed.data;

  const cols = INVENTORY_COLS;
  const rows = INVENTORY_ROWS;
  let inventory: InventoryState = { cols, rows, items: [] };
  const seen = new Set<string>();
  for (const entry of data.inventory.items) {
    const item = normalizeItem(entry.item);
    if (!item || seen.has(item.uid)) continue;
    const x = Math.max(0, Math.min(cols - 1, entry.x));
    const y = Math.max(0, Math.min(rows - 1, entry.y));
    if (!canPlace(inventory, item, x, y)) {
      const spot = findFreeSpot(inventory, item);
      if (!spot) continue;
      seen.add(item.uid);
      inventory = { ...inventory, items: [...inventory.items, { item, x: spot.x, y: spot.y }] };
    } else {
      seen.add(item.uid);
      inventory = { ...inventory, items: [...inventory.items, { item, x, y }] };
    }
  }

  const equipment = emptyEquipmentRecord();
  for (const slot of EQUIP_SLOTS) {
    const item = normalizeItem(data.equipment[slot]);
    if (!item) continue;
    const base = baseById(item.baseId);
    if (!base) continue;
    const fits = slot === 'ring1' || slot === 'ring2' ? base.slot === 'ring' : base.slot === slot;
    if (fits && !seen.has(item.uid)) {
      equipment[slot] = item;
      seen.add(item.uid);
    }
  }
  // Ring placed in ring2 while ring1 is empty → swap for tidiness.
  if (!equipment.ring1 && equipment.ring2) {
    equipment.ring1 = equipment.ring2;
    equipment.ring2 = null;
  }

  return {
    gold: data.gold,
    materials: { ...data.materials },
    inventory,
    equipment,
  };
}

export const LEGENDARY_IDS = LEGENDARIES.map((l) => l.id);
