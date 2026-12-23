import { ARENA, tileWalkable } from '../sim/arena';
import { COLS, ISO_CENTER, ISO_HEIGHT, ISO_OFFSET_X, ISO_WIDTH, ROWS, TILE_HALF_W, isoProject, type Vec2 } from '../shared/iso';

export const ARENA_TEXTURE_KEY = 'arena-bg';

function hash2(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function polyPath(ctx: CanvasRenderingContext2D, pts: Vec2[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}

function circlePoints(center: Vec2, radius: number, segments = 96): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(isoProject(center.x + Math.cos(a) * radius, center.y + Math.sin(a) * radius));
  }
  return pts;
}

function arcPoints(center: Vec2, radius: number, a0: number, a1: number, segments = 48): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = a0 + ((a1 - a0) * i) / segments;
    pts.push(isoProject(center.x + Math.cos(a) * radius, center.y + Math.sin(a) * radius));
  }
  return pts;
}

/**
 * Pre-render the dimetric greybox arena floor into a single canvas texture.
 * Static floor detail lives here; obstacles and actors are drawn per frame so
 * they can depth-sort against each other.
 */
export function createArenaCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ISO_WIDTH;
  canvas.height = ISO_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Abyss backdrop with a weak cold radial haze.
  ctx.fillStyle = '#07080c';
  ctx.fillRect(0, 0, ISO_WIDTH, ISO_HEIGHT);
  const haze = ctx.createRadialGradient(
    ISO_CENTER.x,
    ISO_CENTER.y - 120,
    120,
    ISO_CENTER.x,
    ISO_CENTER.y,
    1450,
  );
  haze.addColorStop(0, 'rgba(64, 82, 106, 0.34)');
  haze.addColorStop(0.45, 'rgba(28, 36, 50, 0.20)');
  haze.addColorStop(1, 'rgba(7, 8, 12, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, ISO_WIDTH, ISO_HEIGHT);

  // Faint drifting ash specks outside the platform.
  for (let i = 0; i < 260; i += 1) {
    const x = hash2(i, 7) * ISO_WIDTH;
    const y = hash2(i, 13) * ISO_HEIGHT;
    const r = 0.7 + hash2(i, 19) * 1.5;
    ctx.fillStyle = `rgba(180, 165, 140, ${0.04 + hash2(i, 23) * 0.08})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Platform drop shadow.
  const floorCorners = [isoProject(1, 1), isoProject(31, 1), isoProject(31, 25), isoProject(1, 25)];
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 26;
  polyPath(ctx, floorCorners);
  ctx.fillStyle = '#0c0e14';
  ctx.fill();
  ctx.restore();

  // 3. Tiles: dark border slabs + walkable slate floor.
  for (let ty = 0; ty < ROWS; ty += 1) {
    for (let tx = 0; tx < COLS; tx += 1) {
      const top = isoProject(tx, ty);
      const right = isoProject(tx + 1, ty);
      const bottom = isoProject(tx + 1, ty + 1);
      const left = isoProject(tx, ty + 1);
      const diamond = [top, right, bottom, left];
      const walkable = tileWalkable(ARENA, tx, ty);
      const h = hash2(tx, ty);
      const h2 = hash2(tx + 101, ty + 57);

      if (walkable) {
        const base = 27 + Math.floor(h * 8);
        const r = base - 2;
        const g = base + 3;
        const b = base + 14;
        polyPath(ctx, diamond);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fill();

        // Subtle warm/cool patchwork variation.
        if (h2 > 0.72) {
          polyPath(ctx, diamond);
          ctx.fillStyle = h > 0.5 ? 'rgba(86, 74, 58, 0.08)' : 'rgba(66, 92, 114, 0.08)';
          ctx.fill();
        }

        // Tile grout.
        polyPath(ctx, diamond);
        ctx.strokeStyle = 'rgba(7, 9, 14, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Tiny top-left edge highlight on some tiles.
        if (h2 > 0.4) {
          ctx.strokeStyle = 'rgba(150, 170, 195, 0.07)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(left.x, left.y);
          ctx.lineTo(top.x, top.y);
          ctx.lineTo(right.x, right.y);
          ctx.stroke();
        }

        // Hairline cracks on a few tiles.
        if (h > 0.9) {
          const a = {
            x: left.x + (top.x - left.x) * (0.25 + h2 * 0.4),
            y: left.y + (top.y - left.y) * (0.25 + h2 * 0.4),
          };
          const bpt = {
            x: left.x + (bottom.x - left.x) * (0.45 + h2 * 0.2),
            y: left.y + (bottom.y - left.y) * (0.45 + h2 * 0.2),
          };
          const c = {
            x: a.x + (bpt.x - a.x) * 0.55 + (h2 - 0.5) * 22,
            y: a.y + (bpt.y - a.y) * 0.55 + (h - 0.5) * 6,
          };
          ctx.strokeStyle = 'rgba(7, 9, 13, 0.5)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.lineTo(bpt.x, bpt.y);
          ctx.stroke();
        }
      } else {
        // Dark slate rim slabs framing the arena.
        const shade = 9 + Math.floor(h * 6);
        polyPath(ctx, diamond);
        ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 8})`;
        ctx.fill();
        polyPath(ctx, diamond);
        ctx.strokeStyle = 'rgba(34, 42, 56, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  // 4. Outer rim highlight + inner shadow.
  polyPath(ctx, floorCorners);
  ctx.strokeStyle = 'rgba(124, 143, 168, 0.28)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.save();
  polyPath(ctx, floorCorners);
  ctx.clip();
  ctx.strokeStyle = 'rgba(4, 5, 9, 0.58)';
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.restore();

  // 5. Central oath-ring mosaic (worn brass inlay).
  const center = { x: COLS / 2, y: ROWS / 2 };
  const drawRing = (radius: number, width: number, style: string, a0 = 0, a1 = Math.PI * 2): void => {
    const pts = a1 - a0 >= Math.PI * 2 - 0.001 ? circlePoints(center, radius) : arcPoints(center, radius, a0, a1);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  // Soft amber residue inside the mosaic.
  const mosaicGlow = ctx.createRadialGradient(
    ISO_CENTER.x,
    ISO_CENTER.y,
    20,
    ISO_CENTER.x,
    ISO_CENTER.y,
    560,
  );
  mosaicGlow.addColorStop(0, 'rgba(224, 138, 46, 0.07)');
  mosaicGlow.addColorStop(0.5, 'rgba(184, 138, 74, 0.035)');
  mosaicGlow.addColorStop(1, 'rgba(184, 138, 74, 0)');
  ctx.save();
  ctx.translate(ISO_CENTER.x, ISO_CENTER.y);
  ctx.scale(1, 0.5);
  ctx.translate(-ISO_CENTER.x, -ISO_CENTER.y);
  ctx.fillStyle = mosaicGlow;
  ctx.beginPath();
  ctx.arc(ISO_CENTER.x, ISO_CENTER.y, 560, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawRing(6.9, 7, 'rgba(184, 138, 74, 0.11)');
  drawRing(6.9, 2.5, 'rgba(224, 180, 108, 0.16)');
  drawRing(6.35, 2, 'rgba(214, 198, 163, 0.10)');
  drawRing(4.9, 5, 'rgba(184, 138, 74, 0.085)');
  drawRing(4.5, 1.6, 'rgba(214, 198, 163, 0.08)');

  // Broken-oath gaps: intentional cuts in the outer ring.
  for (const angle of [0.36, 1.93, 3.55, 5.18]) {
    const a = angle;
    const p0 = isoProject(center.x + Math.cos(a) * 6.1, center.y + Math.sin(a) * 6.1);
    const p1 = isoProject(center.x + Math.cos(a) * 7.7, center.y + Math.sin(a) * 7.7);
    ctx.strokeStyle = 'rgba(20, 24, 33, 0.95)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 180, 108, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p1.x + (p1.x - p0.x) * 0.14, p1.y + (p1.y - p0.y) * 0.14);
    ctx.stroke();
  }

  // Inner oath-star sigil. Deliberately rotated off the isometric axes: a
  // ground-axis-aligned diamond projects into an axis-aligned rectangle on
  // screen and reads like a UI frame behind the hero.
  const starPts: Vec2[] = [];
  for (let i = 0; i < 8; i += 1) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 2.15 : 0.8;
    starPts.push(isoProject(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r));
  }
  polyPath(ctx, starPts);
  ctx.fillStyle = 'rgba(224, 138, 46, 0.035)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(224, 180, 108, 0.145)';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Tiny off-axis centre rune ring.
  const runePts: Vec2[] = [];
  for (let i = 0; i < 16; i += 1) {
    const a = Math.PI / 16 + (i * Math.PI) / 8;
    const r = i % 2 === 0 ? 0.72 : 0.52;
    runePts.push(isoProject(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r));
  }
  polyPath(ctx, runePts);
  ctx.strokeStyle = 'rgba(224, 180, 108, 0.12)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Radial cracks from the rim inward.
  const cracks: number[][] = [
    [8.4, 8.1, 9.3, 9.0, 9.8, 8.6],
    [22.8, 7.2, 22.1, 8.3, 22.6, 9.1],
    [9.2, 18.2, 9.9, 17.4, 10.6, 17.6],
    [21.6, 19.0, 21.0, 18.0, 21.9, 17.4],
    [17.1, 3.8, 16.4, 4.6, 16.9, 5.3],
    [15.2, 22.2, 15.9, 21.5, 15.5, 20.8],
  ];
  for (const [i, c] of cracks.entries()) {
    ctx.beginPath();
    for (let k = 0; k < c.length; k += 2) {
      const p = isoProject(c[k] as number, c[k + 1] as number);
      if (k === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(5, 7, 11, 0.52)' : 'rgba(5, 7, 11, 0.36)';
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.5;
    ctx.stroke();
  }

  // 6. Scattered ash, moss, and scuffs.
  for (let i = 0; i < 160; i += 1) {
    const gx = 2 + hash2(i, 31) * (COLS - 4);
    const gy = 2 + hash2(i, 47) * (ROWS - 4);
    if (ARENA.obstacles.some((o) => Math.hypot(o.pos.x - gx, o.pos.y - gy) < o.radius * 1.3)) continue;
    const p = isoProject(gx, gy);
    const rx = 5 + hash2(i, 59) * 16;
    ctx.fillStyle =
      hash2(i, 71) > 0.55
        ? `rgba(198, 182, 152, ${0.025 + hash2(i, 83) * 0.035})`
        : `rgba(10, 12, 16, ${0.08 + hash2(i, 83) * 0.10})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, rx * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moss creeping in near random floor edges.
  for (let i = 0; i < 22; i += 1) {
    const gx = 1.6 + hash2(i, 91) * (COLS - 3.2);
    const gy = hash2(i, 97) > 0.5 ? 1.8 + hash2(i, 101) * 2.2 : ROWS - 1.8 - hash2(i, 103) * 2.2;
    const p = isoProject(gx, gy);
    const rx = 20 + hash2(i, 107) * 38;
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, rx);
    grad.addColorStop(0, 'rgba(62, 86, 58, 0.16)');
    grad.addColorStop(1, 'rgba(62, 86, 58, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, rx * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Outer vignette baked into the plate.
  const vignette = ctx.createRadialGradient(
    ISO_CENTER.x,
    ISO_CENTER.y,
    620,
    ISO_CENTER.x,
    ISO_CENTER.y,
    2050,
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.50)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, ISO_WIDTH, ISO_HEIGHT);

  // Quiet corner markers (abstract, non-linguistic).
  ctx.strokeStyle = 'rgba(184, 138, 74, 0.13)';
  ctx.lineWidth = 3;
  for (const [cx, cy, s] of [
    [TILE_HALF_W + ISO_OFFSET_X, 176, 1],
    [ISO_WIDTH - 60, ISO_HEIGHT - 70, -1],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(cx - 26 * s, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + 13 * s);
    ctx.stroke();
  }

  return canvas;
}
