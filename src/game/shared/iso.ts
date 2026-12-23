/**
 * 2:1 dimetric ("isometric") projection shared by rendering and input.
 * Ground coordinates are in tiles: x grows down-right, y grows down-left.
 * Screen coordinates are in Phaser world pixels.
 */
export const COLS = 32;
export const ROWS = 26;
export const TILE_HALF_W = 64;
export const TILE_HALF_H = 32;

export const ISO_OFFSET_X = ROWS * TILE_HALF_W;
export const ISO_WIDTH = (COLS + ROWS) * TILE_HALF_W;
export const ISO_HEIGHT = (COLS + ROWS) * TILE_HALF_H;

export interface Vec2 {
  x: number;
  y: number;
}

export function isoProject(gx: number, gy: number): Vec2 {
  return {
    x: (gx - gy) * TILE_HALF_W + ISO_OFFSET_X,
    y: (gx + gy) * TILE_HALF_H,
  };
}

export function screenToGround(sx: number, sy: number): Vec2 {
  const u = (sx - ISO_OFFSET_X) / TILE_HALF_W;
  const v = sy / TILE_HALF_H;
  return {
    x: (u + v) * 0.5,
    y: (v - u) * 0.5,
  };
}

/** Convert a direction expressed in screen space (x right, y down) to ground space. */
export function screenDirToGround(sx: number, sy: number): Vec2 {
  const gx = sx + 2 * sy;
  const gy = 2 * sy - sx;
  const len = Math.hypot(gx, gy);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: gx / len, y: gy / len };
}

/** Project an orthographic ground direction into screen-space (unit-ish) direction. */
export function groundToScreenDir(gx: number, gy: number): Vec2 {
  const sx = gx - gy;
  const sy = (gx + gy) * 0.5;
  const len = Math.hypot(sx, sy);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: sx / len, y: sy / len };
}

export const ISO_CENTER = isoProject(COLS / 2, ROWS / 2);
