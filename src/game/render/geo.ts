import { isoProject, type Vec2 } from '../shared/iso';

/** Screen-space radii of a ground circle of radius r (2:1 ellipse). */
export function isoEllipseRadii(radius: number): { rx: number; ry: number } {
  return {
    rx: radius * Math.SQRT2 * 64,
    ry: radius * Math.SQRT2 * 32,
  };
}

/** Projected polygon approximating a circle on the ground. */
export function groundCircle(center: Vec2, radius: number, segments = 36): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(isoProject(center.x + Math.cos(a) * radius, center.y + Math.sin(a) * radius));
  }
  return pts;
}

/** Projected points along a ground arc spanning [baseAngle - arc/2, baseAngle + arc/2]. */
export function groundArcPoints(
  origin: Vec2,
  facing: Vec2,
  radius: number,
  arcRad: number,
  segments = 16,
  startT = 0,
  endT = 1,
): Vec2[] {
  const base = Math.atan2(facing.y, facing.x);
  const pts: Vec2[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = startT + (endT - startT) * (i / segments);
    const a = base - arcRad / 2 + arcRad * t;
    pts.push(isoProject(origin.x + Math.cos(a) * radius, origin.y + Math.sin(a) * radius));
  }
  return pts;
}

/** Closed projected sector (origin + arc), used for cone telegraphs. */
export function groundSector(origin: Vec2, facing: Vec2, radius: number, arcRad: number, segments = 16): Vec2[] {
  return [isoProject(origin.x, origin.y), ...groundArcPoints(origin, facing, radius, arcRad, segments)];
}

/** Closed crescent polygon between an outer and inner radius. */
export function groundCrescent(
  origin: Vec2,
  facing: Vec2,
  outerRadius: number,
  innerRadius: number,
  arcRad: number,
  segments = 16,
): Vec2[] {
  const outer = groundArcPoints(origin, facing, outerRadius, arcRad, segments);
  const inner = groundArcPoints(origin, facing, innerRadius, arcRad, segments);
  return [...outer, ...inner.reverse()];
}

export function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - (1 - x) ** 3;
}
