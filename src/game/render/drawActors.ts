import Phaser from 'phaser';
import type { Obstacle } from '../sim/arena';
import type { EnemyState, PlayerState } from '../sim/types';
import { groundToScreenDir } from '../shared/iso';
import { easeOutCubic, isoEllipseRadii, smoothstep } from './geo';
import { C } from './palette';

type G = Phaser.GameObjects.Graphics;
type Pt = { x: number; y: number };
type Rel = readonly (readonly [number, number])[];

const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));

function relPts(sx: number, sy: number, rel: Rel): Pt[] {
  return rel.map(([x, y]) => ({ x: sx + x, y: sy + y }));
}

function fillPoly(g: G, pts: Pt[], color: number, alpha = 1): void {
  if (pts.length === 0) return;
  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i]!.x, pts[i]!.y);
  g.closePath();
  g.fillPath();
}

function strokePoly(g: G, pts: Pt[], color: number, width: number, alpha = 1): void {
  if (pts.length === 0) return;
  g.lineStyle(width, color, alpha);
  g.beginPath();
  g.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i]!.x, pts[i]!.y);
  g.closePath();
  g.strokePath();
}

function openPath(g: G, pts: Pt[], color: number, width: number, alpha = 1): void {
  if (pts.length === 0) return;
  g.lineStyle(width, color, alpha);
  g.beginPath();
  g.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i]!.x, pts[i]!.y);
  g.strokePath();
}

function line(g: G, x1: number, y1: number, x2: number, y2: number, color: number, width: number, alpha = 1): void {
  g.lineStyle(width, color, alpha);
  g.lineBetween(x1, y1, x2, y2);
}

function ellipse(g: G, x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
  g.fillStyle(color, alpha);
  g.fillEllipse(x, y, w, h);
}

function circle(g: G, x: number, y: number, r: number, color: number, alpha = 1): void {
  g.fillStyle(color, alpha);
  g.fillCircle(x, y, r);
}

function arcStroke(g: G, x: number, y: number, r: number, a0: number, a1: number, color: number, width: number, alpha = 1): void {
  g.lineStyle(width, color, alpha);
  g.beginPath();
  g.arc(x, y, r, a0, a1, false);
  g.strokePath();
}

function drawGreatblade(g: G, hx: number, hy: number, angle: number, length: number, glow: number): void {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const nx = -dy;
  const ny = dx;
  const base = { x: hx + dx * 10, y: hy + dy * 10 };
  const shoulder = { x: hx + dx * length * 0.72, y: hy + dy * length * 0.72 };
  const tip = { x: hx + dx * length, y: hy + dy * length };

  if (glow > 0.02) {
    g.lineStyle(11, C.amber, 0.09 * glow);
    g.lineBetween(base.x + dx * 5, base.y + dy * 5, shoulder.x, shoulder.y);
    g.lineStyle(5, C.amberDeep, 0.2 * glow);
    g.lineBetween(base.x + dx * 3, base.y + dy * 3, shoulder.x + dx * 4, shoulder.y + dy * 4);
    g.lineStyle(2.4, C.amberBright, 0.8 * glow);
    g.lineBetween(base.x, base.y, shoulder.x + dx * 2, shoulder.y + dy * 2);
  }

  // Blade body
  fillPoly(
    g,
    [
      { x: base.x + nx * 4.6, y: base.y + ny * 4.6 },
      { x: shoulder.x + nx * 4.4, y: shoulder.y + ny * 4.4 },
      { x: tip.x + nx * 0.8, y: tip.y + ny * 0.8 },
      { x: tip.x - nx * 0.8, y: tip.y - ny * 0.8 },
      { x: shoulder.x - nx * 4.4, y: shoulder.y - ny * 4.4 },
      { x: base.x - nx * 4.6, y: base.y - ny * 4.6 },
    ],
    C.steel,
  );
  // Darker leading edge
  fillPoly(
    g,
    [
      { x: base.x - nx * 4.6, y: base.y - ny * 4.6 },
      { x: shoulder.x - nx * 4.4, y: shoulder.y - ny * 4.4 },
      { x: tip.x - nx * 0.8, y: tip.y - ny * 0.8 },
      { x: shoulder.x - nx * 1.4, y: shoulder.y - ny * 1.4 },
      { x: base.x - nx * 1.2, y: base.y - ny * 1.2 },
    ],
    C.steelDark,
    0.85,
  );
  // Fuller
  line(g, base.x - dx * 2, base.y - dy * 2, shoulder.x - dx * 5, shoulder.y - dy * 5, C.ironLight, 1.6, 0.8);

  // Hilt & guard
  line(g, hx - dx * 6, hy - dy * 6, hx + dx * 10, hy + dy * 10, C.ironDark, 5.2);
  line(g, hx - dx * 4, hy - dy * 4, hx + dx * 8, hy + dy * 8, C.rust, 2.2);
  line(g, base.x + nx * 9, base.y + ny * 9, base.x - nx * 9, base.y - ny * 9, C.brass, 3.4);
  line(g, base.x + nx * 7, base.y + ny * 7, base.x - nx * 7, base.y - ny * 7, C.brassLight, 1.2, 0.7);
  circle(g, hx - dx * 8, hy - dy * 8, 3, C.brass, 1);
  circle(g, hx - dx * 8 - 1, hy - dy * 8 - 1, 1.2, C.amberBright, 0.85);
}

/** Draw the Ironbound hero. `sx, sy` is the projected foot position. */
export function drawPlayer(g: G, sx: number, sy: number, p: PlayerState, time: number): void {
  const facingScreen = groundToScreenDir(p.facing.x, p.facing.y);
  const lean = facingScreen.x * 3.2;
  const fs = facingScreen.x;

  // Action-specific posing.
  let lift = 0;
  let bladeAngle = -0.92;
  let bladeGlow = 0.42;
  let bladeLength = 60;
  const action = p.action;

  if (action.kind === 'attack') {
    const swingEnd = action.hitAt + 0.12;
    const startA = action.skill === 'rivingArc' ? -2.32 : -1.88;
    const endA = action.skill === 'rivingArc' ? 0.74 : 0.56;
    bladeLength = action.skill === 'rivingArc' ? 67 : 60;
    if (action.timer <= swingEnd) {
      const t = easeOutCubic(clamp01(action.timer / swingEnd));
      bladeAngle = startA + (endA - startA) * t;
      bladeGlow = 0.42 + 0.58 * t;
    } else {
      const t = clamp01((action.timer - swingEnd) / Math.max(0.01, action.endAt - swingEnd));
      bladeAngle = endA + (-0.92 - endA) * smoothstep(t);
      bladeGlow = 0.85 - 0.4 * smoothstep(t);
    }
  } else if (action.kind === 'bulwark') {
    bladeAngle = -0.5;
    bladeGlow = 0.3;
  } else if (action.kind === 'gravebreaker') {
    if (!action.landed) {
      const t = clamp01(action.timer / action.jumpDuration);
      lift = Math.sin(t * Math.PI) * 76;
      bladeAngle = -1.55 - t * 0.55;
      bladeGlow = 0.95;
    } else {
      bladeAngle = 0.25;
      bladeGlow = 0.85;
    }
  } else if (action.kind === 'dodge') {
    bladeAngle = -0.58;
    bladeGlow = 0.3;
  }

  const bob = Math.sin(p.movePhase * 2) * 1.3;
  const legSwing = Math.sin(p.movePhase) * (action.kind === 'idle' ? 3.4 : 0);
  const y0 = sy - lift + bob * 0.25;
  const x = sx;

  // ---- Cape & tabard tails behind the body ----
  fillPoly(
    g,
    relPts(x + lean * 0.5, y0, [
      [-17, -61],
      [7, -64],
      [16, -30],
      [6, -19],
      [-4, -26],
      [-12, -17],
      [-21, -34],
    ]),
    C.iron,
  );
  fillPoly(
    g,
    relPts(x + lean * 0.5, y0, [
      [-17, -61],
      [-9, -60],
      [-10, -27],
      [-21, -34],
    ]),
    0x303746,
  );

  // ---- Legs ----
  fillPoly(
    g,
    relPts(x, y0, [
      [-13 + legSwing, -28],
      [-3 + legSwing, -28],
      [-2 + legSwing * 0.6, -6],
      [-12 + legSwing * 0.6, -5],
      [-17 - legSwing * 0.3, -8],
      [-14 - legSwing * 0.3, -26],
    ]),
    C.iron,
  );
  fillPoly(
    g,
    relPts(x, y0, [
      [3 - legSwing, -28],
      [13 - legSwing, -28],
      [16 + legSwing * 0.3, -8],
      [12 + legSwing * 0.6, -5],
      [2 + legSwing * 0.6, -6],
    ]),
    0x2b313e,
  );
  // Greave highlights and boots.
  line(g, x - 8 + legSwing, y0 - 24, x - 7 + legSwing * 0.6, y0 - 9, C.ironHighlight, 2, 0.55);
  line(g, x + 9 - legSwing, y0 - 24, x + 10 - legSwing * 0.6, y0 - 9, C.ironHighlight, 2, 0.45);
  fillPoly(
    g,
    relPts(x, y0, [
      [-18 - legSwing * 0.3, -9],
      [-2 + legSwing * 0.6, -8],
      [-1 + legSwing * 0.6, -2],
      [-16 - legSwing * 0.3, -2],
    ]),
    C.ironDark,
  );
  fillPoly(
    g,
    relPts(x, y0, [
      [2 - legSwing * 0.6, -8],
      [17 + legSwing * 0.3, -9],
      [18 + legSwing * 0.3, -2],
      [3 - legSwing * 0.6, -2],
    ]),
    C.ironDark,
  );
  line(g, x - 15 - legSwing * 0.3, y0 - 3, x - 3 + legSwing * 0.6, y0 - 3, C.brass, 1.4, 0.75);
  line(g, x + 4 - legSwing * 0.6, y0 - 3, x + 16 + legSwing * 0.3, y0 - 3, C.brass, 1.4, 0.6);

  // ---- Torso ----
  fillPoly(
    g,
    relPts(x + lean * 0.6, y0, [
      [-21, -63],
      [18, -64],
      [15, -39],
      [-13, -37],
    ]),
    C.ironLight,
  );
  // Chest highlight (left) and shadow (right)
  fillPoly(
    g,
    relPts(x + lean * 0.6, y0, [
      [-21, -63],
      [-8, -63],
      [-5, -38],
      [-13, -37],
    ]),
    0x4b5568,
    0.95,
  );
  fillPoly(
    g,
    relPts(x + lean * 0.6, y0, [
      [7, -64],
      [18, -64],
      [15, -39],
      [7, -38],
    ]),
    0x252b36,
    0.95,
  );
  // Chest plate ridge and rivets
  line(g, x + lean * 0.6 - 1, y0 - 62, x + lean * 0.6 + 1, y0 - 41, C.ironHighlight, 1.6, 0.55);
  line(g, x + lean * 0.6 - 19, y0 - 57, x + lean * 0.6 + 16, y0 - 58, 0x5a6579, 1.2, 0.35);
  circle(g, x + lean * 0.6 - 8, y0 - 55, 1.4, C.brass, 0.85);
  circle(g, x + lean * 0.6 + 9, y0 - 56, 1.4, C.brass, 0.85);

  // Brass belt + small ember buckle.
  line(g, x + lean * 0.6 - 13, y0 - 39, x + lean * 0.6 + 15, y0 - 41, C.ironDark, 4.5);
  line(g, x + lean * 0.6 - 12, y0 - 39, x + lean * 0.6 + 14, y0 - 41, C.brass, 2, 0.95);
  arcStroke(g, x + lean * 0.6 + 1, y0 - 40, 3.4, -2.4, 0.8, C.amberBright, 1.6, 0.9);

  // Crimson oath-sash across waist + hanging tail.
  fillPoly(
    g,
    relPts(x + lean * 0.6, y0, [
      [-17, -47],
      [15, -51],
      [15, -43],
      [-16, -39],
    ]),
    C.crimson,
    0.96,
  );
  fillPoly(
    g,
    relPts(x + lean * 0.6, y0, [
      [10, -45],
      [16, -46],
      [18, -23],
      [9, -18],
      [7, -32],
    ]),
    C.crimsonDark,
    0.96,
  );
  line(g, x + lean * 0.6 + 13, y0 - 42, x + lean * 0.6 + 14, y0 - 23, C.rust, 1.2, 0.7);

  // ---- Pauldrons ----
  ellipse(g, x + lean * 0.6 - 23, y0 - 62, 25, 17, 0x353d4c);
  ellipse(g, x + lean * 0.6 - 24, y0 - 64, 22, 12, 0x4f5a6e);
  arcStroke(g, x + lean * 0.6 - 23, y0 - 62, 11, 2.6, 5.2, C.brass, 1.6, 0.75);
  circle(g, x + lean * 0.6 - 28, y0 - 62, 1.6, C.brass, 0.9);
  circle(g, x + lean * 0.6 - 18, y0 - 66, 1.4, C.brass, 0.8);

  ellipse(g, x + lean * 0.6 + 22, y0 - 62, 23, 16, 0x2b323f);
  ellipse(g, x + lean * 0.6 + 22, y0 - 64, 19, 11, 0x3f4859);
  arcStroke(g, x + lean * 0.6 + 22, y0 - 62, 10, -0.6, 1.9, C.brass, 1.4, 0.55);

  // ---- Tower shield (left arm, screen-left) ----
  const shx = x + lean * 0.4 - 28;
  const shy = y0 - 44;
  const guardPulse = p.guardTimer > 0 ? 0.35 + 0.25 * Math.sin(time * 8) : 0;
  if (p.guardTimer > 0) {
    ellipse(g, shx - 1, shy, 44, 58, C.amberBright, 0.1 + guardPulse * 0.12);
  }
  fillPoly(
    g,
    relPts(shx, shy, [
      [-11, -20],
      [8, -22],
      [15, -8],
      [11, 13],
      [-1, 22],
      [-13, 9],
      [-16, -7],
    ]),
    0x2b323f,
  );
  strokePoly(
    g,
    relPts(shx, shy, [
      [-11, -20],
      [8, -22],
      [15, -8],
      [11, 13],
      [-1, 22],
      [-13, 9],
      [-16, -7],
    ]),
    C.brass,
    2.3,
    0.95,
  );
  strokePoly(
    g,
    relPts(shx, shy, [
      [-7, -15],
      [5, -16],
      [10, -6],
      [8, 9],
      [-1, 15],
      [-9, 6],
      [-11, -5],
    ]),
    0x1a1e27,
    1.3,
    0.9,
  );
  // Chipped edge highlight
  line(g, shx - 12, shy - 13, shx - 7, shy - 18, C.steel, 1.5, 0.55);
  // Broken-ring oath crest
  arcStroke(g, shx - 1, shy - 1, 7.2, -2.5, 0.55, C.amberBright, 2.1, 0.95);
  arcStroke(g, shx - 1, shy - 1, 7.2, 0.85, 2.45, C.amberBright, 2.1, 0.95);
  circle(g, shx - 1, shy - 1, 2.1, C.amber, 0.95);
  // Bottle-green edge rivets
  circle(g, shx - 9, shy - 4, 1.25, C.brassLight, 0.8);
  circle(g, shx + 8, shy - 4, 1.25, C.brassLight, 0.8);
  circle(g, shx - 1, shy + 15, 1.25, C.brassLight, 0.75);

  // ---- Head ----
  const hx = x + lean * 1.35;
  const hy = y0 - 75;
  // Neck scarf / gorget
  line(g, hx - 8, hy + 10, hx + 9, hy + 10, 0x1e222b, 6);
  fillPoly(
    g,
    relPts(hx, hy, [
      [-9, 7],
      [8, 6],
      [6, 13],
      [-7, 13],
    ]),
    C.ironDark,
  );
  circle(g, hx, hy, 7.8, C.skin);
  // Jaw shadow
  ellipse(g, hx + 2.5 * fs, hy + 3.2, 9, 6, C.skinDark, 0.45);
  // Cropped iron-grey hair (top + back)
  fillPoly(
    g,
    relPts(hx, hy, [
      [-8.4, 0.6],
      [-7.2, -5.6],
      [-2.6, -8.4],
      [3.6, -8.2],
      [7.6, -4.8],
      [8.4, -0.2],
      [5.2, -3.4],
      [0.4, -4.4],
      [-4.8, -3.2],
    ]),
    0xc3c7cf,
  );
  fillPoly(
    g,
    relPts(hx, hy, [
      [-8.4, 0.6],
      [-7.2, -5.6],
      [-3.4, -7.8],
      [-4.2, -2.2],
      [-7.8, 2.6],
    ]),
    C.hairDark,
    0.95,
  );
  if (fs >= -0.15) {
    line(g, hx - 2.6, hy + 0.4, hx - 0.9, hy + 0.2, 0x2b1a14, 1.2, 0.8);
    line(g, hx + 2.2, hy + 0.2, hx + 3.6, hy + 0.5, 0x2b1a14, 1.2, 0.75);
  }

  // ---- Greatblade (right hand) ----
  const bhx = x + lean * 0.6 + 21;
  const bhy = y0 - 43;
  // Hand
  circle(g, bhx, bhy, 4, C.ironDark, 1);
  drawGreatblade(g, bhx, bhy, bladeAngle, bladeLength, bladeGlow);

  // ---- Hit flash overlay ----
  if (p.hitFlash > 0) {
    const a = clamp01(p.hitFlash / 0.22) * 0.5;
    ellipse(g, x + lean * 0.6, y0 - 55, 48, 58, C.white, a);
    circle(g, hx, hy - 2, 10, C.white, a * 0.8);
  }
  if (p.iframes > 0 && p.action.kind === 'dodge') {
    g.lineStyle(2, C.amberBright, 0.45);
    g.strokeEllipse(x, y0 - 36, 54, 84);
  }
}

/** Draw the Hollow Thrall. */
function drawThrall(g: G, sx: number, sy: number, e: EnemyState, time: number): void {
  const facingScreen = groundToScreenDir(e.facing.x, e.facing.y);
  const leanX = facingScreen.x * 4.2;
  const fs = facingScreen.x;
  const bob = Math.sin(e.movePhase * 2) * 1.8;
  const legSwing = Math.sin(e.movePhase) * 3;
  const y0 = sy + bob * 0.25;

  let wind = 0;
  if (e.state === 'windup' && e.telegraph) {
    wind = clamp01(e.telegraph.elapsed / e.telegraph.duration);
  }
  let armAngle = 0.58;
  if (e.state === 'windup') armAngle = 0.58 + (-1.9 - 0.58) * smoothstep(wind);
  else if (e.state === 'recover') armAngle = 0.25;

  // Legs
  fillPoly(
    g,
    relPts(sx, y0, [
      [-11 + legSwing, -21],
      [-3 + legSwing, -21],
      [-2 + legSwing * 0.4, -2],
      [-11 + legSwing * 0.4, -2],
    ]),
    C.clothDark,
  );
  fillPoly(
    g,
    relPts(sx, y0, [
      [2 - legSwing, -21],
      [10 - legSwing, -21],
      [11 - legSwing * 0.4, -2],
      [2 - legSwing * 0.4, -2],
    ]),
    C.clothDark,
  );

  // Ragged cloak body
  fillPoly(
    g,
    relPts(sx + leanX * 0.5, y0, [
      [-13, -47],
      [8, -52],
      [18, -34],
      [21, -15],
      [12, -20],
      [6, -10],
      [-2, -18],
      [-8, -8],
      [-15, -20],
      [-18, -34],
    ]),
    C.clothMid,
  );
  fillPoly(
    g,
    relPts(sx + leanX * 0.5, y0, [
      [3, -51],
      [18, -34],
      [21, -15],
      [12, -20],
      [6, -10],
      [3, -28],
    ]),
    C.clothDark,
    0.9,
  );
  fillPoly(
    g,
    relPts(sx + leanX * 0.5, y0, [
      [-13, -47],
      [-6, -49],
      [-8, -25],
      [-15, -20],
      [-18, -34],
    ]),
    C.clothLight,
    0.85,
  );
  // Rag strips + sickly skin patches
  line(g, sx + leanX * 0.5 - 4, y0 - 42, sx + leanX * 0.5 - 9, y0 - 29, 0x5a4d77, 1.6, 0.6);
  line(g, sx + leanX * 0.5 + 7, y0 - 38, sx + leanX * 0.5 + 13, y0 - 24, 0x5a4d77, 1.4, 0.5);
  ellipse(g, sx + leanX * 0.5 - 12, y0 - 34, 9, 12, C.thrallSkinDark, 0.7);

  // Hunched head
  const hx = sx + leanX * 1.25;
  const hy = y0 - 49;
  ellipse(g, hx, hy, 16, 17, C.thrallSkin);
  fillPoly(
    g,
    relPts(hx, hy, [
      [-8.6, -1],
      [-6, -7],
      [2, -9.6],
      [8.2, -4.6],
      [7.4, 0.2],
      [3.4, -4.4],
      [-3, -5.2],
    ]),
    C.clothDark,
  );
  // Glowing eyes
  circle(g, hx - 2.8 + fs * 1.5, hy - 0.8, 4.2, C.violetPale, 0.18);
  circle(g, hx + 2.6 + fs * 1.5, hy - 0.8, 4.2, C.violetPale, 0.18);
  circle(g, hx - 2.8 + fs * 1.5, hy - 0.8, 1.55, C.violetPale, 0.98);
  circle(g, hx + 2.6 + fs * 1.5, hy - 0.8, 1.55, C.violetPale, 0.98);
  // Jaw shadow
  line(g, hx - 2 + fs, hy + 4.6, hx + 3 + fs, hy + 4.2, 0x3d3448, 1.3, 0.8);

  // Long arm with rusted sickle
  const shoulder = { x: sx + leanX * 0.8 + 10, y: y0 - 40 };
  const hand = {
    x: shoulder.x + Math.cos(armAngle) * 24,
    y: shoulder.y + Math.sin(armAngle) * 24,
  };
  const elbow = {
    x: (shoulder.x + hand.x) / 2 + 4,
    y: (shoulder.y + hand.y) / 2 + 3,
  };
  openPath(g, [shoulder, elbow, hand], C.thrallSkinDark, 5.2);
  openPath(g, [shoulder, elbow], C.thrallSkin, 2.2, 0.75);
  circle(g, hand.x, hand.y, 3.4, C.thrallSkin, 1);
  // Sickle blade curving away from the arm
  const sickleA = armAngle - 1.35;
  const tip = {
    x: hand.x + Math.cos(sickleA) * 21,
    y: hand.y + Math.sin(sickleA) * 21,
  };
  const mid = {
    x: hand.x + Math.cos(sickleA + 0.55) * 13,
    y: hand.y + Math.sin(sickleA + 0.55) * 13,
  };
  openPath(g, [hand, mid, tip], C.rustBlade, 4.2);
  openPath(g, [hand, mid, tip], C.rustBladeLight, 1.3, 0.65);
  // Second arm (shorter, tucked)
  line(g, sx + leanX * 0.8 - 10, y0 - 40, sx + leanX * 0.8 - 16, y0 - 26, C.thrallSkinDark, 4.2);

  if (e.hitFlash > 0) {
    const a = clamp01(e.hitFlash / 0.09) * 0.55;
    ellipse(g, sx + leanX * 0.5, y0 - 35, 36, 40, C.white, a);
    circle(g, hx, hy, 10, C.white, a * 0.9);
  }

  // Embers flaking from shoulders while winding up.
  if (wind > 0.15 || e.state === 'stunned') {
    const p1 = Math.sin(time * 7 + e.id) * 3;
    circle(g, sx + 10 + p1, y0 - 46 - wind * 12, 1.6, C.amberBright, 0.55);
    circle(g, sx - 5 - p1, y0 - 52 - wind * 18, 1.2, C.amber, 0.5);
  }
}

/** Draw the Gravebound Knight. */
function drawKnight(g: G, sx: number, sy: number, e: EnemyState, time: number): void {
  const facingScreen = groundToScreenDir(e.facing.x, e.facing.y);
  const lean = facingScreen.x * 2.8;
  const fs = facingScreen.x;
  const bob = Math.sin(e.movePhase * 2) * 1.2;
  const legSwing = Math.sin(e.movePhase) * 2.6;
  const y0 = sy + bob * 0.2;

  let wind = 0;
  if (e.state === 'windup' && e.telegraph) wind = clamp01(e.telegraph.elapsed / e.telegraph.duration);

  let weaponAngle = -1.28;
  if (e.state === 'windup') {
    const target = e.attackKind === 'knightSlam' ? -2.08 : -2.5;
    weaponAngle = -1.28 + (target + 1.28) * smoothstep(wind);
  } else if (e.state === 'recover') {
    weaponAngle = 0.35;
  } else if (e.state === 'stunned') {
    weaponAngle = -0.55;
  }

  // ---- Tattered cloak / tabard behind ----
  fillPoly(
    g,
    relPts(sx + lean * 0.5, y0, [
      [-25, -78],
      [14, -84],
      [25, -46],
      [16, -26],
      [6, -32],
      [-4, -22],
      [-18, -26],
      [-28, -48],
    ]),
    0x2a2432,
  );
  fillPoly(
    g,
    relPts(sx + lean * 0.5, y0, [
      [2, -82],
      [25, -46],
      [16, -26],
      [6, -32],
      [8, -56],
    ]),
    0x1d1924,
    0.95,
  );
  // Faded broken-ring emblem on the tabard.
  arcStroke(g, sx - 5, y0 - 52, 7.5, -2.3, 0.55, C.brass, 1.8, 0.45);
  arcStroke(g, sx - 5, y0 - 52, 7.5, 0.9, 2.4, C.brass, 1.8, 0.45);

  // ---- Legs ----
  fillPoly(
    g,
    relPts(sx, y0, [
      [-19 + legSwing, -37],
      [-5 + legSwing, -37],
      [-4 + legSwing * 0.5, -6],
      [-18 + legSwing * 0.5, -6],
    ]),
    0x242a35,
  );
  fillPoly(
    g,
    relPts(sx, y0, [
      [4 - legSwing, -37],
      [18 - legSwing, -37],
      [20 - legSwing * 0.5, -6],
      [5 - legSwing * 0.5, -6],
    ]),
    0x2d3441,
  );
  line(g, sx - 12 + legSwing, y0 - 32, sx - 11 + legSwing * 0.5, y0 - 10, C.ironHighlight, 2.2, 0.55);
  line(g, sx + 12 - legSwing, y0 - 32, sx + 13 - legSwing * 0.5, y0 - 10, C.ironHighlight, 2.2, 0.5);
  // Sabatons
  fillPoly(
    g,
    relPts(sx, y0, [
      [-21 + legSwing * 0.5, -9],
      [-3 + legSwing * 0.5, -8],
      [-2 + legSwing * 0.5, -1],
      [-20 + legSwing * 0.5, -1],
    ]),
    C.ironDark,
  );
  fillPoly(
    g,
    relPts(sx, y0, [
      [4 - legSwing * 0.5, -8],
      [21 - legSwing * 0.5, -9],
      [22 - legSwing * 0.5, -1],
      [5 - legSwing * 0.5, -1],
    ]),
    C.ironDark,
  );
  // Knee guards
  ellipse(g, sx - 13 + legSwing, y0 - 35, 15, 12, 0x3f495b);
  ellipse(g, sx + 11 - legSwing, y0 - 35, 14, 11, 0x353e4e);

  // ---- Torso ----
  fillPoly(
    g,
    relPts(sx + lean * 0.6, y0, [
      [-27, -82],
      [24, -85],
      [21, -52],
      [-20, -50],
    ]),
    0x303847,
  );
  fillPoly(
    g,
    relPts(sx + lean * 0.6, y0, [
      [-27, -82],
      [-9, -83],
      [-7, -51],
      [-20, -50],
    ]),
    0x465063,
    0.95,
  );
  fillPoly(
    g,
    relPts(sx + lean * 0.6, y0, [
      [8, -85],
      [24, -85],
      [21, -52],
      [8, -51],
    ]),
    0x222834,
    0.95,
  );
  // Chest plate ridges & trim
  line(g, sx + lean * 0.6, y0 - 82, sx + lean * 0.6 - 1, y0 - 53, 0x5e6b80, 1.8, 0.55);
  line(g, sx + lean * 0.6 - 24, y0 - 74, sx + lean * 0.6 + 21, y0 - 76, 0x5e6b80, 1.3, 0.35);
  line(g, sx + lean * 0.6 - 20, y0 - 51, sx + lean * 0.6 + 21, y0 - 53, C.ironDark, 5.5);
  line(g, sx + lean * 0.6 - 19, y0 - 52, sx + lean * 0.6 + 20, y0 - 54, C.brass, 2, 0.8);
  // Moss growth on plate
  ellipse(g, sx + lean * 0.6 - 17, y0 - 76, 16, 8, C.moss, 0.4);
  ellipse(g, sx + lean * 0.6 + 15, y0 - 58, 11, 6, C.mossDark, 0.45);
  ellipse(g, sx - 20, y0 - 42, 12, 7, C.moss, 0.32);

  // ---- Pauldrons ----
  ellipse(g, sx + lean * 0.6 - 28, y0 - 82, 31, 20, 0x343d4d);
  ellipse(g, sx + lean * 0.6 - 29, y0 - 85, 27, 14, 0x4d586c);
  // Moss patch on left pauldron
  ellipse(g, sx + lean * 0.6 - 33, y0 - 86, 14, 8, C.moss, 0.75);
  ellipse(g, sx + lean * 0.6 - 27, y0 - 80, 10, 5, C.mossDark, 0.65);
  arcStroke(g, sx + lean * 0.6 - 28, y0 - 82, 14, 2.55, 5.25, C.brass, 2, 0.7);
  circle(g, sx + lean * 0.6 - 35, y0 - 82, 1.9, C.brass, 0.9);
  circle(g, sx + lean * 0.6 - 23, y0 - 88, 1.6, C.brass, 0.85);

  ellipse(g, sx + lean * 0.6 + 27, y0 - 83, 29, 19, 0x2a313f);
  ellipse(g, sx + lean * 0.6 + 28, y0 - 86, 24, 13, 0x3f495b);
  arcStroke(g, sx + lean * 0.6 + 27, y0 - 83, 13, -0.6, 1.8, C.brass, 1.7, 0.55);

  // Hanging broken bell at the gorget.
  fillPoly(
    g,
    relPts(sx + lean * 0.8, y0, [
      [-5, -86],
      [5, -86],
      [7, -78],
      [3, -80],
      [-3, -80],
      [-7, -78],
    ]),
    C.brass,
    0.95,
  );
  line(g, sx + lean * 0.8, y0 - 86, sx + lean * 0.8, y0 - 90, C.ironDark, 2.2);
  circle(g, sx + lean * 0.8, y0 - 77, 1.7, C.ironDark, 1);

  // ---- Helm ----
  const hx = sx + lean * 1.4;
  const hy = y0 - 99;
  ellipse(g, hx, hy, 21, 23, 0x394253);
  fillPoly(
    g,
    relPts(hx, hy, [
      [-10.5, -2],
      [-7, -11],
      [1, -13.5],
      [8, -9.5],
      [10.5, -2],
      [8.2, 4.5],
      [4, 1],
      [-4, 1],
      [-8.2, 4.5],
    ]),
    0x4b5669,
  );
  // Visor slit & violet eyes
  fillPoly(
    g,
    relPts(hx, hy, [
      [-8, -1.2],
      [8, -1.2],
      [6.4, 2.6],
      [-6.4, 2.6],
    ]),
    0x0f1117,
    0.95,
  );
  circle(g, hx - 3 + fs * 1.2, hy + 0.6, 3.6, C.violetPale, 0.2);
  circle(g, hx + 3 + fs * 1.2, hy + 0.6, 3.6, C.violetPale, 0.2);
  circle(g, hx - 3 + fs * 1.2, hy + 0.6, 1.45, C.violetPale, 0.98);
  circle(g, hx + 3 + fs * 1.2, hy + 0.6, 1.45, C.violetPale, 0.98);
  // Crest ridge + breaths
  line(g, hx, hy - 13, hx, hy - 5, C.brass, 1.8, 0.8);
  line(g, hx - 7, hy + 6.5, hx + 7, hy + 6.5, 0x1b1f27, 1.6, 0.75);

  // ---- Halberd ----
  const px = sx + lean * 0.6 + 27;
  const py = y0 - 58;
  const dx = Math.cos(weaponAngle);
  const dy = Math.sin(weaponAngle);
  const nx = -dy;
  const ny = dx;
  const shaftStart = { x: px - dx * 32, y: py - dy * 32 };
  const shaftEnd = { x: px + dx * 70, y: py + dy * 70 };
  line(g, shaftStart.x, shaftStart.y, shaftEnd.x, shaftEnd.y, 0x3a2e26, 5);
  line(g, shaftStart.x + nx * 1.2, shaftStart.y + ny * 1.2, shaftEnd.x + nx * 1.2, shaftEnd.y + ny * 1.2, 0x6d5847, 1.5, 0.75);
  // Spear tip
  fillPoly(
    g,
    [
      { x: shaftEnd.x + dx * 17, y: shaftEnd.y + dy * 17 },
      { x: shaftEnd.x + nx * 4.6, y: shaftEnd.y + ny * 4.6 },
      { x: shaftEnd.x - dx * 5, y: shaftEnd.y - dy * 5 },
      { x: shaftEnd.x - nx * 4.6, y: shaftEnd.y - ny * 4.6 },
    ],
    C.steel,
  );
  // Axe blade
  const axeBase = { x: px + dx * 46, y: py + dy * 46 };
  fillPoly(
    g,
    [
      { x: axeBase.x + nx * 5, y: axeBase.y + ny * 5 },
      { x: axeBase.x + nx * 24 + dx * 13, y: axeBase.y + ny * 24 + dy * 13 },
      { x: axeBase.x + nx * 20 - dx * 5, y: axeBase.y + ny * 20 - dy * 5 },
      { x: axeBase.x + nx * 6 - dx * 9, y: axeBase.y + ny * 6 - dy * 9 },
    ],
    0xaeb7c4,
  );
  line(
    g,
    axeBase.x + nx * 24 + dx * 13,
    axeBase.y + ny * 24 + dy * 13,
    axeBase.x + nx * 20 - dx * 5,
    axeBase.y + ny * 20 - dy * 5,
    C.white,
    1.4,
    0.55,
  );
  // Bell-shaped counterweight on the opposite side
  ellipse(g, axeBase.x - nx * 8, axeBase.y - ny * 8, 11, 9, C.brass, 0.95);
  circle(g, axeBase.x - nx * 13, axeBase.y - ny * 13, 1.8, C.ironDark, 1);
  circle(g, px, py, 4.2, C.ironDark, 1);

  // ---- Hit flash overlay ----
  if (e.hitFlash > 0) {
    const a = clamp01(e.hitFlash / 0.09) * 0.5;
    ellipse(g, sx + lean * 0.6, y0 - 62, 56, 64, C.white, a);
    ellipse(g, hx, hy, 24, 24, C.white, a * 0.85);
  }

  // Stun sparks.
  if (e.state === 'stunned') {
    for (let i = 0; i < 3; i += 1) {
      const a = time * 4.5 + (i * Math.PI * 2) / 3;
      circle(g, hx + Math.cos(a) * 15, hy - 17 + Math.sin(a) * 4.5, 1.8, C.amberBright, 0.8);
    }
  }
}

/** Dispatch an enemy actor draw (vector fallback when an atlas is missing; Chapter 2–3 kinds borrow forms). */
export function drawEnemy(g: G, sx: number, sy: number, e: EnemyState, time: number): void {
  if (e.kind === 'thrall' || e.kind === 'drowned' || e.kind === 'slaghusk') drawThrall(g, sx, sy, e, time);
  else drawKnight(g, sx, sy, e, time);
}

/** Draw a pillar, brazier or rubble mound. `sx, sy` is the projected base center. */
export function drawObstacle(g: G, sx: number, sy: number, ob: Obstacle, time: number): void {
  const base = isoEllipseRadii(ob.footRadius);

  if (ob.kind === 'pillar') {
    const hpx = ob.height * 34;
    const rx = base.rx * 1.04;
    const ry = base.ry * 1.04;
    const topRx = rx * 0.8;
    const topRy = ry * 0.8;
    const ty = sy - hpx;

    // Warm rim glow from the arena (kept faint; dynamic lights come from braziers/FX).
    ellipse(g, sx, sy, rx * 2.5, ry * 2.5, 0x000000, 0.16);

    // Column shaft: base to top.
    fillPoly(
      g,
      [
        { x: sx - rx, y: sy },
        { x: sx - topRx, y: ty },
        { x: sx + topRx, y: ty },
        { x: sx + rx, y: sy },
      ],
      0x242b36,
    );
    // Lit right face.
    fillPoly(
      g,
      [
        { x: sx + rx * 0.12, y: sy + ry * 0.25 },
        { x: sx + topRx * 0.12, y: ty + topRy * 0.25 },
        { x: sx + topRx, y: ty },
        { x: sx + rx, y: sy },
      ],
      0x354052,
      0.95,
    );
    // Shadowed left face.
    fillPoly(
      g,
      [
        { x: sx - rx, y: sy },
        { x: sx - topRx, y: ty },
        { x: sx - topRx * 0.25, y: ty + topRy * 0.16 },
        { x: sx - rx * 0.25, y: sy + ry * 0.16 },
      ],
      0x1a2029,
      0.9,
    );
    // Rounded base foot.
    ellipse(g, sx, sy, rx * 2.05, ry * 2.05, 0x1c222c);
    ellipse(g, sx + rx * 0.3, sy + 1, rx * 1.05, ry * 1.15, 0x2e3746, 0.8);

    // Masonry seams.
    const seam = (yOff: number): void => {
      const t = yOff / hpx;
      const ex = rx + (topRx - rx) * t;
      const ey = sy - hpx * t;
      g.lineStyle(1.6, 0x13171e, 0.65);
      g.beginPath();
      g.arc(sx, ey, ex, 0.12, Math.PI - 0.12, false);
      g.strokePath();
    };
    seam(hpx * 0.34);
    seam(hpx * 0.64);

    // Brass broken-ring inlay on the lit face.
    arcStroke(g, sx + rx * 0.42, sy - hpx * 0.48, 11, -2.2, 0.55, C.brass, 2.2, 0.55);
    arcStroke(g, sx + rx * 0.42, sy - hpx * 0.48, 11, 0.95, 2.5, C.brass, 2.2, 0.55);
    circle(g, sx + rx * 0.42, sy - hpx * 0.48, 2.4, C.brassLight, 0.5);

    // Top face with a broken notch.
    ellipse(g, sx, ty, topRx * 2, topRy * 2, 0x3d4859);
    ellipse(g, sx - topRx * 0.16, ty - topRy * 0.14, topRx * 1.55, topRy * 1.45, 0x4b586c, 0.85);
    fillPoly(
      g,
      [
        { x: sx + topRx * 0.1, y: ty - topRy * 0.55 },
        { x: sx + topRx * 0.8, y: ty - topRy * 0.2 },
        { x: sx + topRx * 0.42, y: ty + topRy * 0.32 },
        { x: sx + topRx * 0.02, y: ty + topRy * 0.15 },
      ],
      0x252d3a,
      0.92,
    );
    // Cracks on top.
    openPath(
      g,
      [
        { x: sx - topRx * 0.55, y: ty - topRy * 0.15 },
        { x: sx - topRx * 0.12, y: ty + topRy * 0.02 },
        { x: sx + topRx * 0.05, y: ty + topRy * 0.36 },
      ],
      0x1a2029,
      1.7,
      0.8,
    );
    // Moss at the base and top seam.
    ellipse(g, sx - rx * 0.55, sy - hpx * 0.1, rx * 0.6, ry * 0.5, C.moss, 0.5);
    ellipse(g, sx - rx * 0.35, sy - hpx * 0.1, rx * 0.36, ry * 0.34, C.mossDark, 0.55);
    ellipse(g, sx - topRx * 0.42, ty + topRy * 0.2, topRx * 0.5, topRy * 0.32, C.moss, 0.5);

    // Rim highlight.
    g.lineStyle(1.6, 0x9fb0c6, 0.2);
    g.beginPath();
    g.arc(sx, ty, topRx, Math.PI * 1.06, Math.PI * 1.86, false);
    g.strokePath();
    return;
  }

  if (ob.kind === 'brazier') {
    const flicker = 0.5 + 0.5 * Math.sin(time * 9 + sx * 0.1);
    const flicker2 = 0.5 + 0.5 * Math.sin(time * 13 + 1.7 + sx * 0.07);

    // Ground glow.
    ellipse(g, sx, sy, base.rx * 4.6, base.ry * 4.6, C.amber, 0.05);
    ellipse(g, sx, sy, base.rx * 2.8, base.ry * 2.8, C.amber, 0.09);

    // Tripod legs.
    const bowlY = sy - 44;
    line(g, sx - 8, sy + 2, sx - 22, sy - 30, C.ironDark, 5);
    line(g, sx + 12, sy + 3, sx + 24, sy - 28, C.ironDark, 4.6);
    line(g, sx + 2, sy + 7, sx - 1, sy - 35, 0x1b1f27, 4.6);
    line(g, sx - 18, sy - 27, sx - 3, sy - 37, C.brass, 1.6, 0.55);

    // Bowl body.
    fillPoly(
      g,
      [
        { x: sx - 34, y: bowlY },
        { x: sx - 25, y: bowlY + 16 },
        { x: sx, y: bowlY + 22 },
        { x: sx + 25, y: bowlY + 16 },
        { x: sx + 34, y: bowlY },
      ],
      0x1c2129,
    );
    fillPoly(
      g,
      [
        { x: sx - 34, y: bowlY },
        { x: sx - 25, y: bowlY + 16 },
        { x: sx - 8, y: bowlY + 20 },
        { x: sx - 12, y: bowlY + 3 },
      ],
      0x343d4c,
      0.9,
    );
    ellipse(g, sx, bowlY, 68, 24, 0x12151b);
    g.lineStyle(3, C.brass, 0.85);
    g.strokeEllipse(sx, bowlY, 68, 24);

    // Embers inside the bowl.
    ellipse(g, sx, bowlY + 1, 44, 12, 0x5b2b18, 0.95);
    ellipse(g, sx, bowlY + 1, 28, 7, C.amberDeep, 0.8);

    // Flames.
    const h1 = 34 + flicker * 10;
    fillPoly(
      g,
      [
        { x: sx - 19, y: bowlY - 2 },
        { x: sx - 13, y: bowlY - h1 * 0.5 },
        { x: sx - 4, y: bowlY - h1 },
        { x: sx + 2, y: bowlY - h1 * 0.62 },
        { x: sx + 11, y: bowlY - h1 * 1.05 },
        { x: sx + 17, y: bowlY - h1 * 0.48 },
        { x: sx + 20, y: bowlY - 2 },
      ],
      C.amber,
      0.92,
    );
    fillPoly(
      g,
      [
        { x: sx - 11, y: bowlY - 2 },
        { x: sx - 7, y: bowlY - h1 * 0.42 },
        { x: sx - 1, y: bowlY - h1 * 0.78 },
        { x: sx + 5, y: bowlY - h1 * 0.46 },
        { x: sx + 11, y: bowlY - 2 },
      ],
      C.amberBright,
      0.95,
    );
    fillPoly(
      g,
      [
        { x: sx - 5, y: bowlY - 2 },
        { x: sx - 2, y: bowlY - h1 * 0.28 },
        { x: sx + 1, y: bowlY - h1 * (0.42 + flicker2 * 0.12) },
        { x: sx + 5, y: bowlY - 2 },
      ],
      C.amberPale,
      0.95,
    );

    // Floating sparks.
    for (let i = 0; i < 3; i += 1) {
      const t = (time * (0.7 + i * 0.13) + i * 0.37) % 1;
      const px = sx + Math.sin(time * 2.2 + i * 2.1) * (10 + i * 5);
      const py = bowlY - 16 - t * (44 + i * 8);
      circle(g, px, py, 1.8 * (1 - t * 0.6), C.amberBright, (1 - t) * 0.85);
    }
    // Tiny glow halo on the flame.
    ellipse(g, sx, bowlY - 20, 58, 58, C.amber, 0.05);
    return;
  }

  // Rubble mound
  const s = 1 + 0.08 * Math.sin(sx);
  fillPoly(
    g,
    relPts(sx, sy, [
      [-46 * s, 2],
      [-40 * s, -16],
      [-22 * s, -34],
      [-4 * s, -30],
      [10 * s, -18],
      [12 * s, -4],
      [-6 * s, 8],
      [-26 * s, 10],
    ]),
    0x2a313e,
  );
  fillPoly(
    g,
    relPts(sx, sy, [
      [-40 * s, -16],
      [-22 * s, -34],
      [-8 * s, -29],
      [-23 * s, -12],
    ]),
    0x414b5d,
    0.95,
  );
  fillPoly(
    g,
    relPts(sx, sy, [
      [12 * s, -4],
      [30 * s, -14],
      [43 * s, 0],
      [34 * s, 9],
      [15 * s, 8],
    ]),
    0x323b4b,
  );
  fillPoly(
    g,
    relPts(sx, sy, [
      [30 * s, -14],
      [43 * s, 0],
      [34 * s, 2],
      [24 * s, -7],
    ]),
    0x4a5568,
    0.85,
  );
  fillPoly(
    g,
    relPts(sx, sy, [
      [-26 * s, 2],
      [-18 * s, -10],
      [-3 * s, -8],
      [4 * s, 4],
      [-10 * s, 9],
    ]),
    0x252c38,
  );
  ellipse(g, sx - 22 * s, sy - 4, 24, 9, C.moss, 0.5);
  ellipse(g, sx + 24 * s, sy - 3, 16, 7, C.mossDark, 0.5);
  openPath(
    g,
    relPts(sx, sy, [
      [-14 * s, -21],
      [-4 * s, -14],
      [-7 * s, -5],
    ]),
    0x13171e,
    1.6,
    0.7,
  );
  // Small brass shard + faint ember line in the rubble.
  fillPoly(
    g,
    relPts(sx, sy, [
      [-2 * s, 1],
      [3 * s, -6],
      [8 * s, 2],
    ]),
    C.brass,
    0.65,
  );
  line(g, sx + 8 * s, sy + 2, sx + 19 * s, sy - 1, C.amber, 1.4, 0.35);
}

/** Soft contact shadow ellipse on the ground. */
export function drawShadow(g: G, sx: number, sy: number, radius: number, alpha = 0.42, lift = 0): void {
  const r = isoEllipseRadii(radius);
  const scale = Math.max(0.55, 1 - lift * 0.0045);
  ellipse(g, sx, sy + 2, r.rx * 2.05 * scale, r.ry * 2.05 * scale, C.shadow, alpha * (1 - lift * 0.003));
}

export { clamp01 };
