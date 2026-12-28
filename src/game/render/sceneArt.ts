import { assetUrl } from '../../app/assets';

/**
 * D-18: generated raster scene art (ComfyUI Z-Image-Turbo, transparent PNG cutouts produced by
 * `scripts/process-d18-art.ps1`; see docs/ART_ASSETS.md §3.9).
 *
 * Scene props (obstacles, chest, fallen hero) and ground loot use bottom-anchored sprites:
 * the cutout pipeline places the content bottom at 4% of a square canvas, hence `PROP_ANCHOR_Y`.
 * D-19 (F2): the transparent PNG cutouts were converted to WebP (q92/q90, ~88% smaller) by
 * `scripts/convert-art-webp.ps1`; the PNG originals remain reproducible from the ignored raw files.
 */
export const PROP_ANCHOR_Y = 0.96;

export type ScenePropId = 'pillar' | 'brazier' | 'rubble' | 'chest-closed' | 'chest-open' | 'fallen-hero';

export interface ScenePropDef {
  /** Phaser texture key. */
  key: string;
  /** File under public/assets/. */
  file: string;
  /** Square on-screen canvas size in world pixels. */
  display: number;
  /** Normalised vertical anchor (content bottom sits at PROP_ANCHOR_Y). */
  anchorY: number;
}

export const SCENE_PROPS: Record<ScenePropId, ScenePropDef> = {
  pillar: { key: 'prop-pillar', file: 'art/props/prop-pillar.webp', display: 230, anchorY: PROP_ANCHOR_Y },
  brazier: { key: 'prop-brazier', file: 'art/props/prop-brazier.webp', display: 116, anchorY: PROP_ANCHOR_Y },
  rubble: { key: 'prop-rubble', file: 'art/props/prop-rubble.webp', display: 118, anchorY: PROP_ANCHOR_Y },
  'chest-closed': {
    key: 'prop-chest-closed',
    file: 'art/props/prop-chest-closed.webp',
    display: 76,
    anchorY: PROP_ANCHOR_Y,
  },
  'chest-open': {
    key: 'prop-chest-open',
    file: 'art/props/prop-chest-open.webp',
    display: 76,
    anchorY: PROP_ANCHOR_Y,
  },
  'fallen-hero': {
    key: 'prop-fallen-hero',
    file: 'art/props/prop-fallen-hero.webp',
    display: 128,
    anchorY: PROP_ANCHOR_Y,
  },
};

export function propArtUrl(id: ScenePropId): string {
  return assetUrl(SCENE_PROPS[id].file);
}

export type LootArtId = 'gold' | 'emberDust' | 'shard' | 'gloamResidue';

export interface LootArtDef {
  key: string;
  file: string;
  /** Square on-screen canvas size in world pixels. */
  display: number;
  anchorY: number;
}

export const LOOT_ART: Record<LootArtId, LootArtDef> = {
  gold: { key: 'loot-gold', file: 'art/loot/loot-gold.webp', display: 40, anchorY: PROP_ANCHOR_Y },
  emberDust: { key: 'loot-emberDust', file: 'art/loot/loot-emberDust.webp', display: 28, anchorY: 0.5 },
  shard: { key: 'loot-shard', file: 'art/loot/loot-shard.webp', display: 26, anchorY: 0.5 },
  gloamResidue: { key: 'loot-gloamResidue', file: 'art/loot/loot-gloamResidue.webp', display: 24, anchorY: 0.5 },
};

export function lootArtUrl(id: LootArtId): string {
  return assetUrl(LOOT_ART[id].file);
}

/** Map a material id to its dedicated ground-loot sprite (legendaryEssence has none). */
export function materialLootArtId(material: string): LootArtId | null {
  if (material === 'emberDust' || material === 'shard' || material === 'gloamResidue') return material;
  return null;
}

/** Phaser texture key for a preloaded item icon floater (dropped item loot). */
export function itemLootTextureKey(baseId: string): string {
  return `item-art-${baseId}`;
}
