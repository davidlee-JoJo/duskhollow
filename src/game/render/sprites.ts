import { assetUrl } from '../../app/assets';
import type { Vec2 } from '../shared/iso';

/**
 * Actor sprite atlases processed from the external Missing Art Pack (art/incoming → public/assets/art/sprites).
 * Mirrors `public/assets/art/sprites/atlas.json` (regenerate with `scripts/process-incoming-art.ps1 --sprites`).
 *
 * Layout: rows = facing (0 down-right, 1 down-left, 2 up-right, 3 up-left),
 *         columns = idle A, idle B, walk A, walk B.
 */
export interface ActorAtlasDef {
  /** Phaser texture key. */
  key: string;
  /** File under public/assets/. */
  file: string;
  cols: number;
  rows: number;
  /** Pixel size of one cell inside the atlas image. */
  cell: number;
  /** Normalised foot anchor inside a cell (0..1). */
  anchorX: number;
  anchorY: number;
  /** On-screen size (world px) of one atlas cell. */
  display: number;
}

export const ACTOR_ATLASES: Record<string, ActorAtlasDef> = {
  ironbound: { key: 'sprite-ironbound', file: 'art/sprites/ironbound.png', cols: 4, rows: 4, cell: 256, anchorX: 0.5, anchorY: 0.9762, display: 124 },
  gloamhunter: { key: 'sprite-gloamhunter', file: 'art/sprites/gloamhunter.png', cols: 4, rows: 4, cell: 256, anchorX: 0.5, anchorY: 0.9944, display: 120 },
  cinderweaver: { key: 'sprite-cinderweaver', file: 'art/sprites/cinderweaver.png', cols: 4, rows: 4, cell: 256, anchorX: 0.499, anchorY: 0.9954, display: 122 },
  thrall: { key: 'sprite-thrall', file: 'art/sprites/thrall.png', cols: 4, rows: 4, cell: 256, anchorX: 0.4761, anchorY: 0.999, display: 96 },
  knight: { key: 'sprite-knight', file: 'art/sprites/knight.png', cols: 4, rows: 4, cell: 256, anchorX: 0.499, anchorY: 0.9612, display: 142 },
  briarhound: { key: 'sprite-briarhound', file: 'art/sprites/briarhound.png', cols: 4, rows: 4, cell: 256, anchorX: 0.4843, anchorY: 0.999, display: 104 },
  shrike: { key: 'sprite-shrike', file: 'art/sprites/shrike.png', cols: 4, rows: 4, cell: 256, anchorX: 0.5117, anchorY: 0.999, display: 110 },
  // D-8 art pack (DUSKHOLLOW_D8_Art_Pack.zip): dedicated Chapter 2–3 enemy sheets (anchors from atlas.json).
  drowned: { key: 'sprite-drowned', file: 'art/sprites/drowned.png', cols: 4, rows: 4, cell: 256, anchorX: 0.4902, anchorY: 0.9573, display: 102 },
  archivist: { key: 'sprite-archivist', file: 'art/sprites/archivist.png', cols: 4, rows: 4, cell: 256, anchorX: 0.5, anchorY: 0.9943, display: 144 },
  slaghusk: { key: 'sprite-slaghusk', file: 'art/sprites/slaghusk.png', cols: 4, rows: 4, cell: 256, anchorX: 0.4989, anchorY: 0.9945, display: 102 },
  furnaceKnight: { key: 'sprite-furnaceKnight', file: 'art/sprites/furnaceKnight.png', cols: 4, rows: 4, cell: 256, anchorX: 0.5, anchorY: 0.9954, display: 146 },
  // CH4 art pack (DUSKHOLLOW_CH4_Art_Pack.zip): dedicated Chapter 4 enemy sheets (anchors from atlas.json).
  hollowSentinel: { key: 'sprite-hollowSentinel', file: 'art/sprites/hollowSentinel.png', cols: 4, rows: 4, cell: 256, anchorX: 0.5, anchorY: 0.9584, display: 142 },
  eclipseAcolyte: { key: 'sprite-eclipseAcolyte', file: 'art/sprites/eclipseAcolyte.png', cols: 4, rows: 4, cell: 256, anchorX: 0.4989, anchorY: 0.9949, display: 144 },
};

export function atlasUrl(def: ActorAtlasDef): string {
  return assetUrl(def.file);
}

export function classAtlas(classId: string): ActorAtlasDef | undefined {
  return ACTOR_ATLASES[classId];
}

/**
 * Fallback aliases for enemies that have no dedicated four-direction sprite sheet of their own.
 * All CH1–CH4 regular enemies now use dedicated atlases (CH4: `hollowSentinel`, `eclipseAcolyte`
 * from `DUSKHOLLOW_CH4_Art_Pack.zip`), so only boss atlas fallbacks remain (portraits are always
 * tried first; the alias sheet is used only when a boss portrait texture is missing).
 */
export const ENEMY_ATLAS_ALIASES: Record<string, string> = {
  curator: 'knight',
  regent: 'knight',
  sovereign: 'knight',
};

/** Multiply tints for enemies that still reuse another atlas (see `ENEMY_ATLAS_ALIASES`); none remain. */
export const ENEMY_TINTS: Record<string, number> = {};

/** Placeholder boss tints per phase (used only when a boss has no dedicated portrait texture). */
export const BOSS_PHASE_TINTS: Record<string, readonly [number, number, number]> = {
  curator: [0x79c9d6, 0x5fa8e8, 0xb183ff],
  regent: [0xd98a5a, 0xff9a4a, 0xffd27a],
  sovereign: [0x9a8cff, 0xb08cff, 0xe0c8ff],
};

export function enemyAtlas(kind: string): ActorAtlasDef | undefined {
  return ACTOR_ATLASES[kind] ?? ACTOR_ATLASES[ENEMY_ATLAS_ALIASES[kind] ?? ''];
}

/**
 * Map a ground-space facing vector to the atlas row.
 * Ground +x points down-right on screen, +y down-left, -x up-left, -y up-right (see shared/iso.ts).
 */
export function facingRow(facing: Vec2): number {
  const ax = Math.abs(facing.x);
  const ay = Math.abs(facing.y);
  if (facing.x >= 0 && ax >= ay) return 0; // down-right
  if (facing.y >= 0 && ay >= ax) return 1; // down-left
  if (facing.y < 0 && ay >= ax) return 2; // up-right
  return 3; // up-left
}

/** Build the atlas frame name for a given facing row + animation column. */
export function frameName(def: ActorAtlasDef, row: number, col: number): string {
  const c = ((col % def.cols) + def.cols) % def.cols;
  return String((row % def.rows) * def.cols + c);
}

/**
 * Player frame: walking uses the two stride columns with `movePhase` (same phase the vector rig used,
 * legSwing = sin(movePhase)); standing alternates the two idle columns slowly.
 */
export function playerFrame(def: ActorAtlasDef, facing: Vec2, movePhase: number, moving: boolean, time: number): string {
  const row = facingRow(facing);
  if (moving) return frameName(def, row, Math.sin(movePhase) >= 0 ? 2 : 3);
  return frameName(def, row, Math.floor(time * 1.6) % 2 === 0 ? 0 : 1);
}

/** Enemy frame: chasing enemies use the walk columns; windup / recover / stunned use the idle columns. */
export function enemyFrame(
  def: ActorAtlasDef,
  facing: Vec2,
  movePhase: number,
  chasing: boolean,
  time: number,
  id: number,
  flying = false,
): string {
  const row = facingRow(facing);
  if (flying) return frameName(def, row, Math.floor(time * 9 + id) % def.cols);
  if (chasing) return frameName(def, row, Math.sin(movePhase) >= 0 ? 2 : 3);
  return frameName(def, row, Math.floor(time * 1.8 + id * 0.37) % 2 === 0 ? 0 : 1);
}
