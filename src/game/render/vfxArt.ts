import { vfxArtUrl } from '../../app/assets';

/**
 * D-19 — Additive combat VFX atlases (delivered Missing Art Pack `VFX_SHEET_01/02`).
 *
 * Both sheets are 1024×1024 RGB, pure black background, 4×4 cells of 256 px, row-major (0..15).
 * They are drawn with Phaser's ADD blend mode on top of the world; the black plate disappears.
 * Frame indexes below were chosen by a visual-QA pass over all 32 cells:
 *  - clean A-grade cells only (no hard-cut edges): e.g. vfx-01 #5 (stone slab) / #12 (left-cut dust)
 *    and vfx-02 #0/#1/#8/#9/#12 are deliberately NOT used.
 *  - #3 gold burst, #4 fire ring, #8 fire-smoke explosion, #13 ground slam, #14 gold shockwave,
 *    #15 arcane ring (sheet 01); #2 acid splash, #4 frost ring, #10 violet burst, #13 heal ring,
 *    #14 loot dust, #15 gold flare (sheet 02).
 *
 * D-20 — Single additive sprites (1024×1024 generated on pure black → 512×512 PNG, ADD blend):
 *  - `meteor` (fiery meteor trail), `lightning` (violet-white bolt), `holy` (radiant holy burst),
 *    `elite-aura` (golden-violet aura ring, ready for the future elite-affix system).
 */
export type VfxSheetId = '01' | '02';

export const VFX_SHEET_IDS: readonly VfxSheetId[] = ['01', '02'];
export const VFX_SHEET_COLS = 4;
export const VFX_SHEET_ROWS = 4;
export const VFX_CELL = 256;
export const VFX_FRAME_COUNT = VFX_SHEET_COLS * VFX_SHEET_ROWS;

/**
 * D-20 single additive VFX textures plus D-26 additions (crit star, dodge trail, gloam vortex,
 * guard aegis) — all generated on pure black, drawn with ADD blend.
 */
export const VFX_SINGLE_IDS = [
  'meteor',
  'lightning',
  'holy',
  'elite-aura',
  'crit',
  'dodge',
  'gloam-vortex',
  'guard-aegis',
] as const;
export type VfxSingleId = (typeof VFX_SINGLE_IDS)[number];
export const VFX_SINGLE_PX = 512;

export interface VfxFrameDef {
  sheet?: VfxSheetId;
  /** Row-major cell index 0..15 inside a sheet (sheet frames only). */
  frame?: number;
  /** D-20 standalone additive texture id. */
  single?: VfxSingleId;
}

const VFX_FRAMES_DATA = {
  goldBurst: { sheet: '01', frame: 3 },
  fireRing: { sheet: '01', frame: 4 },
  fireSmoke: { sheet: '01', frame: 8 },
  groundSlam: { sheet: '01', frame: 13 },
  goldShockwave: { sheet: '01', frame: 14 },
  arcaneRing: { sheet: '01', frame: 15 },
  acidSplash: { sheet: '02', frame: 2 },
  frostRing: { sheet: '02', frame: 4 },
  violetBurst: { sheet: '02', frame: 10 },
  healRing: { sheet: '02', frame: 13 },
  lootDust: { sheet: '02', frame: 14 },
  goldFlare: { sheet: '02', frame: 15 },
  // D-20 single additive sprites.
  meteorTrail: { single: 'meteor' },
  lightningStrike: { single: 'lightning' },
  holyBurst: { single: 'holy' },
  eliteAura: { single: 'elite-aura' },
  // D-26 single additive sprites.
  critStar: { single: 'crit' },
  dodgeTrail: { single: 'dodge' },
  gloamVortex: { single: 'gloam-vortex' },
  guardAegis: { single: 'guard-aegis' },
} as const satisfies Record<string, VfxFrameDef>;

export type VfxFrameId = keyof typeof VFX_FRAMES_DATA;

/** Named additive effects → sheet cell or standalone single sprite (typed loosely for mixed access). */
export const VFX_FRAMES: Record<VfxFrameId, VfxFrameDef> = VFX_FRAMES_DATA;

/** Texture key in Phaser for a sheet ('vfx-01' / 'vfx-02'). */
export function vfxTextureKey(sheet: VfxSheetId): string {
  return `vfx-${sheet}`;
}

/** D-20: texture key for a single additive sprite ('vfx-meteor', 'vfx-holy', …). */
export function vfxSingleTextureKey(id: VfxSingleId): string {
  return `vfx-${id}`;
}

/** Frame names registered on each sheet texture ('0'..'15'). */
export function vfxFrameName(frame: number): string {
  return String(frame);
}

/** Row-major frame index helper (kept for tests / clarity). */
export function vfxCellIndex(row: number, col: number): number {
  return row * VFX_SHEET_COLS + col;
}

/** Texture key + file URL pairs to preload in GameScene (two sheets + four single sprites). */
export function vfxAtlasLoadList(): Array<{ key: string; url: string; sheet?: VfxSheetId; single?: VfxSingleId }> {
  return [
    ...VFX_SHEET_IDS.map((sheet) => ({ key: vfxTextureKey(sheet), url: vfxArtUrl(sheet), sheet })),
    ...VFX_SINGLE_IDS.map((single) => ({ key: vfxSingleTextureKey(single), url: vfxArtUrl(single), single })),
  ];
}
