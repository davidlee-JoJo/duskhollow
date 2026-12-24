import { describe, expect, it } from 'vitest';
import {
  ACTOR_ATLASES,
  BOSS_PHASE_TINTS,
  ENEMY_ATLAS_ALIASES,
  ENEMY_TINTS,
  atlasUrl,
  classAtlas,
  enemyAtlas,
  enemyFrame,
  facingRow,
  frameName,
  playerFrame,
} from './sprites';
import {
  BOSS_ART_IDS,
  BOSS_ART_MAX_PHASE,
  ITEM_ART_IDS,
  bossArtPhase,
  bossArtSrc,
  bossArtUrl,
  classCrestUrl,
  itemArtUrl,
  mapArtUrl,
  npcArtUrl,
  skillArtUrl,
  spriteAtlasUrl,
  tabIconUrl,
  vfxArtUrl,
} from '../../app/assets';

describe('actor sprite atlases (Missing Art Pack)', () => {
  it('defines 4×4 idle/walk atlases for the three classes and four Chapter 1 enemies', () => {
    const expected = ['ironbound', 'gloamhunter', 'cinderweaver', 'thrall', 'knight', 'briarhound', 'shrike'];
    for (const id of expected) {
      const def = ACTOR_ATLASES[id];
      expect(def, id).toBeDefined();
      expect(def!.cols).toBe(4);
      expect(def!.rows).toBe(4);
      expect(def!.cell).toBe(256);
      expect(def!.display).toBeGreaterThan(60);
      expect(def!.anchorY).toBeGreaterThan(0.95);
      expect(def!.anchorX).toBeGreaterThan(0.4);
      expect(def!.anchorX).toBeLessThan(0.6);
    }
    const keys = Object.values(ACTOR_ATLASES).map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(classAtlas('ironbound')?.key).toBe('sprite-ironbound');
    expect(enemyAtlas('thrall')?.key).toBe('sprite-thrall');
    expect(classAtlas('unknown')).toBeUndefined();
    expect(enemyAtlas('unknown')).toBeUndefined();
  });

  it('maps ground facings to the four atlas rows (down-right, down-left, up-right, up-left)', () => {
    expect(facingRow({ x: 1, y: 0 })).toBe(0); // +x → down-right
    expect(facingRow({ x: 0, y: 1 })).toBe(1); // +y → down-left
    expect(facingRow({ x: 0, y: -1 })).toBe(2); // -y → up-right
    expect(facingRow({ x: -1, y: 0 })).toBe(3); // -x → up-left
    // diagonal ties resolve deterministically in favour of the earlier row
    expect(facingRow({ x: 0.8, y: 0.7 })).toBe(0); // screen straight down → down-right
    expect(facingRow({ x: -0.7, y: 0.7 })).toBe(1); // screen straight left → down-left
    expect(facingRow({ x: -0.7, y: -0.7 })).toBe(2); // screen straight up → up-right
    expect(facingRow({ x: 0.7, y: -0.7 })).toBe(0); // screen straight right → down-right
  });

  it('addresses frames row-major and picks walk/idle columns from the animation phase', () => {
    const def = ACTOR_ATLASES.cinderweaver!;
    expect(frameName(def, 0, 0)).toBe('0');
    expect(frameName(def, 2, 3)).toBe('11');
    expect(frameName(def, 3, 4)).toBe('12'); // columns wrap
    expect(frameName(def, 3, -1)).toBe('15');

    // moving: columns 2/3 depending on sign of sin(movePhase)
    expect(playerFrame(def, { x: 1, y: 0 }, Math.PI / 2, true, 0)).toBe('2');
    expect(playerFrame(def, { x: 1, y: 0 }, (3 * Math.PI) / 2, true, 0)).toBe('3');
    // idle: columns 0/1 alternating with time, never walk columns
    const idleFrames = new Set<string>();
    for (let t = 0; t < 4; t += 0.25) idleFrames.add(playerFrame(def, { x: -1, y: 0 }, 0, false, t));
    expect([...idleFrames].sort()).toEqual(['12', '13']);

    // enemies: chasing → walk columns; windup/stunned → idle columns; flying cycles all 4
    expect(enemyFrame(def, { x: 0, y: 1 }, Math.PI / 2, true, 0, 1)).toBe('6');
    expect(enemyFrame(def, { x: 0, y: 1 }, Math.PI / 2, false, 0, 1)).toBe('4');
    const fly = new Set<string>();
    for (let t = 0; t < 1; t += 0.05) fly.add(enemyFrame(def, { x: 1, y: 0 }, 0, false, t, 1, true));
    expect(fly.size).toBe(4);
  });

  it('builds asset URLs for every processed Missing Art Pack output', () => {
    expect(atlasUrl(ACTOR_ATLASES.ironbound!)).toContain('assets/art/sprites/ironbound.png');
    expect(spriteAtlasUrl('npc-hub')).toContain('assets/art/sprites/npc-hub.png');
    expect(skillArtUrl('kindle')).toContain('assets/art/skills/kindle.jpg');
    expect(itemArtUrl('oathkeepersBand')).toContain('assets/art/items/oathkeepersBand.png');
    expect(itemArtUrl('ironSword')).toBeNull();
    expect(itemArtUrl(null)).toBeNull();
    expect([...ITEM_ART_IDS].sort()).toEqual(
      [
        'brandbearersGauntlets',
        'cinderCirclet',
        'lastEmberPendant',
        'legendaryEssence',
        'oathHalberd',
        'oathkeepersBand',
        'sunKiteShield',
        'woodBuckler',
      ].sort(),
    );
    expect(classCrestUrl('gloamhunter')).toContain('assets/art/ui/crest-gloamhunter.png');
    expect(classCrestUrl('gloamhunter', true)).toContain('assets/art/ui/crest-gloamhunter-dim.png');
    expect(tabIconUrl('attributes')).toContain('assets/art/ui/tab-attributes.png');
    expect(npcArtUrl('oldPell')).toContain('assets/art/npc/oldPell.png');
    expect(bossArtUrl(2)).toContain('assets/art/boss/bellwarden-p2.png');
    expect(bossArtUrl(2, 'curator')).toContain('assets/art/boss/curator-p2.png');
    expect(bossArtUrl(2, 'regent')).toContain('assets/art/boss/regent-p2.png');
    // D-7 / D-8: Curator and Regent P1 portraits are processed from raw art; P2/P3 fall back to P1 until delivered.
    expect(BOSS_ART_IDS.has('bellwarden')).toBe(true);
    expect(BOSS_ART_IDS.has('curator')).toBe(true);
    expect(BOSS_ART_IDS.has('regent')).toBe(true);
    expect(BOSS_ART_MAX_PHASE).toEqual({ bellwarden: 3, curator: 1, regent: 1 });
    expect(bossArtPhase('curator', 3)).toBe(1);
    expect(bossArtSrc('curator', 3)).toContain('assets/art/boss/curator-p1.png');
    expect(bossArtSrc('bellwarden', 3)).toContain('assets/art/boss/bellwarden-p3.png');
    expect(bossArtSrc('regent', 2)).toContain('assets/art/boss/regent-p1.png');
    expect(mapArtUrl('ch1-boss')).toContain('assets/art/maps/map-ch1-boss.jpg');
    expect(mapArtUrl('ch2-a')).toContain('assets/art/maps/map-ch2-a.jpg');
    expect(mapArtUrl('ch2-boss')).toContain('assets/art/maps/map-ch2-boss.jpg');
    expect(mapArtUrl('ch3-a')).toContain('assets/art/maps/map-ch3-a.jpg');
    expect(mapArtUrl('ch3-b')).toContain('assets/art/maps/map-ch3-b.jpg');
    expect(mapArtUrl('ch3-boss')).toContain('assets/art/maps/map-ch3-boss.jpg');
    expect(vfxArtUrl('02')).toContain('assets/art/vfx/vfx-02.png');
  });

  it('aliases Chapter 2–3 placeholder enemies onto delivered atlases with recolouring tints', () => {
    expect(ENEMY_ATLAS_ALIASES).toEqual({
      drowned: 'thrall',
      archivist: 'knight',
      curator: 'knight',
      slaghusk: 'thrall',
      furnaceKnight: 'knight',
      regent: 'knight',
    });
    expect(enemyAtlas('drowned')?.key).toBe('sprite-thrall');
    expect(enemyAtlas('archivist')?.key).toBe('sprite-knight');
    expect(enemyAtlas('curator')?.key).toBe('sprite-knight');
    expect(enemyAtlas('slaghusk')?.key).toBe('sprite-thrall');
    expect(enemyAtlas('furnaceKnight')?.key).toBe('sprite-knight');
    expect(enemyAtlas('regent')?.key).toBe('sprite-knight');
    expect(enemyAtlas('drowned')).toBe(ACTOR_ATLASES.thrall);
    expect(enemyAtlas('slaghusk')).toBe(ACTOR_ATLASES.thrall);
    expect(ENEMY_TINTS.drowned).toBeGreaterThan(0);
    expect(ENEMY_TINTS.archivist).toBeGreaterThan(0);
    expect(ENEMY_TINTS.slaghusk).toBeGreaterThan(0);
    expect(ENEMY_TINTS.furnaceKnight).toBeGreaterThan(0);
    expect(ENEMY_TINTS.curator).toBeUndefined(); // boss tint is phase-dependent
    expect(ENEMY_TINTS.regent).toBeUndefined();
    expect(BOSS_PHASE_TINTS.curator).toHaveLength(3);
    expect(BOSS_PHASE_TINTS.regent).toHaveLength(3);
  });
});
