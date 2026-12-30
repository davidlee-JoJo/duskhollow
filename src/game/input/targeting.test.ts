import { describe, expect, it } from 'vitest';
import { isStrongTarget, selectTouchTarget, type TargetCandidate } from './targeting';

function enemy(id: number, kind: string, x: number, y: number, extra: Partial<TargetCandidate> = {}): TargetCandidate {
  return { id, kind, pos: { x, y }, dead: false, ...extra };
}

describe('D-28 — mobile target selection', () => {
  it('classifies elite-affixed monsters and bosses as strong targets', () => {
    expect(isStrongTarget({ kind: 'thrall' })).toBe(false);
    expect(isStrongTarget({ kind: 'knight' })).toBe(false);
    expect(isStrongTarget({ kind: 'thrall', elite: true })).toBe(true);
    expect(isStrongTarget({ kind: 'bellwarden' })).toBe(true);
    expect(isStrongTarget({ kind: 'sovereign' })).toBe(true);
  });

  it('prioritises the nearest normal enemy in normal mode even when an elite is closer', () => {
    const elite = enemy(1, 'thrall', 10.5, 10, { elite: true });
    const normalNear = enemy(2, 'knight', 11, 10);
    const normalFar = enemy(3, 'thrall', 20, 10);
    const picked = selectTouchTarget([normalFar, elite, normalNear], { x: 10, y: 10 }, 'normal');
    expect(picked?.id).toBe(normalNear.id);
  });

  it('prioritises the nearest elite or boss in strong mode, ignoring closer normal enemies', () => {
    const normal = enemy(1, 'thrall', 10.2, 10);
    const elite = enemy(2, 'knight', 14, 10, { elite: true });
    const boss = enemy(3, 'bellwarden', 16, 10);
    expect(selectTouchTarget([normal, boss, elite], { x: 10, y: 10 }, 'strong')?.id).toBe(elite.id);
    expect(selectTouchTarget([normal, boss], { x: 10, y: 10 }, 'strong')?.id).toBe(boss.id);
  });

  it('skips dead enemies and falls back to the nearest living enemy when the preferred group is empty', () => {
    const deadElite = enemy(1, 'knight', 10.4, 10, { elite: true, dead: true });
    const normal = enemy(2, 'thrall', 18, 10);
    expect(selectTouchTarget([deadElite, normal], { x: 10, y: 10 }, 'strong')?.id).toBe(normal.id);
    expect(selectTouchTarget([deadElite], { x: 10, y: 10 }, 'normal')).toBeNull();
    expect(selectTouchTarget([], { x: 10, y: 10 }, 'strong')).toBeNull();
  });
});
