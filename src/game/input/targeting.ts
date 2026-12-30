import { isBossEnemyKind } from '../../content/chapter';
import type { Vec2 } from '../sim/math';

/** D-28: mobile target preference toggled by the aim button. */
export type TargetMode = 'normal' | 'strong';

/** Minimal enemy shape needed for target selection (keeps this module DOM/Phaser free). */
export interface TargetCandidate {
  id: number;
  kind: string;
  elite?: boolean;
  dead: boolean;
  pos: Vec2;
}

/** Strong targets are elite-affixed monsters and chapter bosses. */
export function isStrongTarget(enemy: Pick<TargetCandidate, 'kind' | 'elite'>): boolean {
  return Boolean(enemy.elite) || isBossEnemyKind(enemy.kind);
}

function nearest<T extends TargetCandidate>(list: readonly T[], from: Vec2): T | null {
  let best: T | null = null;
  let bestDist = Infinity;
  for (const enemy of list) {
    const dx = enemy.pos.x - from.x;
    const dy = enemy.pos.y - from.y;
    const distance = dx * dx + dy * dy;
    if (distance < bestDist || (distance === bestDist && best !== null && enemy.id < best.id)) {
      best = enemy;
      bestDist = distance;
    }
  }
  return best;
}

/**
 * Pick the nearest living enemy matching the selected target mode.
 * Falls back to the nearest living enemy of any kind when the preferred group is absent.
 */
export function selectTouchTarget<T extends TargetCandidate>(
  enemies: readonly T[],
  playerPos: Vec2,
  mode: TargetMode,
): T | null {
  const alive = enemies.filter((enemy) => !enemy.dead);
  if (alive.length === 0) return null;
  const wantStrong = mode === 'strong';
  const preferred = alive.filter((enemy) => isStrongTarget(enemy) === wantStrong);
  return nearest(preferred.length > 0 ? preferred : alive, playerPos);
}
