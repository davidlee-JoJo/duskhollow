import { affixById } from '../content/affixes';
import { setById } from '../content/sets';
import {
  RARITY_NAME_KEY,
  baseById,
  legendaryById,
  rareTitleKey,
  type EquipSlot,
  type ItemBaseDef,
  type ItemStat,
  type MaterialId,
  type Rarity,
  type RareTitleId,
} from '../content/items';
import type { LocaleKey, TranslateFn } from '../content/locales';
import type { ItemInstance, ItemStatLine } from '../game/sim/items';
import { targetSlotFor } from '../game/sim/inventory';

export function itemName(t: TranslateFn, item: ItemInstance): string {
  const base = baseById(item.baseId);
  const baseName = base ? t(base.nameKey) : item.baseId;
  const suffix = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
  const withRefine = (name: string): string => `${name}${suffix}`;
  if (item.rarity === 'legendary' && item.legendaryId) {
    const legendary = legendaryById(item.legendaryId);
    if (legendary) return withRefine(t(legendary.nameKey));
  }
  if (item.rarity === 'set' && item.setId) {
    const set = setById(item.setId);
    if (set) return withRefine(`${t(set.nameKey)} · ${baseName}`);
  }
  if (item.rarity === 'rare' && item.rareTitleId) {
    return withRefine(`${t(rareTitleKey(item.rareTitleId as RareTitleId))} ${baseName}`);
  }
  if (item.rarity === 'magic' && item.affixes.length > 0) {
    const first = affixById(item.affixes[0]!.affixId);
    if (first) {
      return withRefine(
        first.kind === 'prefix' ? `${t(first.nameKey)} ${baseName}` : `${baseName} ${t(first.nameKey)}`,
      );
    }
  }
  return withRefine(baseName);
}

export function baseOf(item: ItemInstance): ItemBaseDef {
  return baseById(item.baseId) as ItemBaseDef;
}

export function rarityLabel(t: TranslateFn, rarity: Rarity): string {
  return t(RARITY_NAME_KEY[rarity]);
}

export function slotLabelKey(slot: EquipSlot): LocaleKey {
  return `slot.${slot}` as LocaleKey;
}

export function baseSlotLabelKey(base: ItemBaseDef): LocaleKey {
  return `slot.${base.slot}` as LocaleKey;
}

export function isPercentStat(stat: ItemStat): boolean {
  return stat !== 'maxHp' && stat !== 'armor' && stat !== 'oathMax' && stat !== 'thornsDamage';
}

export function formatStatValue(stat: ItemStat, value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return isPercentStat(stat) ? `+${rounded}%` : `+${rounded}`;
}

export function statLabelKey(stat: ItemStat): LocaleKey {
  return `stat.${stat}` as LocaleKey;
}

export function formatItemStatLine(t: TranslateFn, line: ItemStatLine): string {
  return `${formatStatValue(line.stat, line.value)} ${t(statLabelKey(line.stat))}`;
}

const MATERIAL_ORDER: MaterialId[] = ['emberDust', 'shard', 'gloamResidue', 'legendaryEssence'];

export function formatMaterialList(t: TranslateFn, mats: Partial<Record<MaterialId, number>>): string {
  const parts: string[] = [];
  for (const id of MATERIAL_ORDER) {
    const n = mats[id] ?? 0;
    if (n > 0) parts.push(`${t(`material.${id}`)} ×${n}`);
  }
  return parts.length > 0 ? parts.join(' · ') : '—';
}

/** Which equipped item the hovered inventory item should be compared against. */
export function compareTarget(
  equipment: Record<EquipSlot, ItemInstance | null>,
  item: ItemInstance,
): ItemInstance | null {
  const base = baseById(item.baseId);
  if (!base) return null;
  const slot = targetSlotFor(equipment, base.slot);
  const current = equipment[slot];
  if (!current || current.uid === item.uid) return null;
  return current;
}
