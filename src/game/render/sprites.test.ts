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
  actionIconUrl,
  bossArtPhase,
  bossArtSrc,
  bossArtUrl,
  chapterClearArtUrl,
  classCrestUrl,
  endingArtUrl,
  itemArtUrl,
  mapArtUrl,
  npcArtUrl,
  rarityIconUrl,
  skillArtUrl,
  spriteAtlasUrl,
  tabIconUrl,
  uiIconUrl,
  vfxArtUrl,
} from '../../app/assets';
import { PROVING_ARENA_PLATE } from '../../content/proving';
import { HUB_PLATE_IDS, HUB_PLATES } from '../../content/hub';
import {
  LOOT_ART,
  PROP_ANCHOR_Y,
  SCENE_PROPS,
  itemLootTextureKey,
  lootArtUrl,
  materialLootArtId,
  propArtUrl,
} from './sceneArt';
import {
  VFX_CELL,
  VFX_FRAMES,
  VFX_FRAME_COUNT,
  VFX_SHEET_IDS,
  VFX_SINGLE_IDS,
  VFX_SINGLE_PX,
  vfxAtlasLoadList,
  vfxCellIndex,
  vfxFrameName,
  vfxSingleTextureKey,
  vfxTextureKey,
  type VfxFrameId,
} from './vfxArt';

// Vite glob keys give the exact file listings without needing Node typings in the test file.
const baseName = (p: string): string => p.slice(p.lastIndexOf('/') + 1);
const publicItemIcons = new Set(Object.keys(import.meta.glob('../../../public/assets/art/items/*.webp')).map(baseName));
const publicUiActionIcons = new Set(
  Object.keys(import.meta.glob('../../../public/assets/art/ui/action-*.png')).map(baseName),
);
const publicPropIcons = new Set(Object.keys(import.meta.glob('../../../public/assets/art/props/*.webp')).map(baseName));
const publicLootIcons = new Set(Object.keys(import.meta.glob('../../../public/assets/art/loot/*.webp')).map(baseName));
const publicUiGlyphIcons = new Set(
  Object.keys(import.meta.glob('../../../public/assets/art/ui/icon-*.png')).map(baseName),
);
const publicUiRarityIcons = new Set(
  Object.keys(import.meta.glob('../../../public/assets/art/ui/rarity-*.png')).map(baseName),
);
const publicMaps = new Set(Object.keys(import.meta.glob('../../../public/assets/art/maps/*.jpg')).map(baseName));
const publicClearArts = new Set(
  Object.keys(import.meta.glob('../../../public/assets/art/clear/*.jpg')).map(baseName),
);
const publicVfxArt = new Set(Object.keys(import.meta.glob('../../../public/assets/art/vfx/*.png')).map(baseName));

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
    expect(itemArtUrl('oathkeepersBand')).toContain('assets/art/items/oathkeepersBand.webp');
    expect(itemArtUrl('ironSword')).toContain('assets/art/items/ironSword.webp');
    expect(itemArtUrl('emberDust')).toContain('assets/art/items/emberDust.webp');
    expect(itemArtUrl('shard')).toContain('assets/art/items/shard.webp');
    expect(itemArtUrl('gloamResidue')).toContain('assets/art/items/gloamResidue.webp');
    expect(itemArtUrl('unknownBase')).toBeNull();
    expect(itemArtUrl(null)).toBeNull();
    // D-17: all 31 item bases + 4 materials now have raster icons (8 delivered + 27 generated).
    expect(ITEM_ART_IDS.size).toBe(35);
    expect([...ITEM_ART_IDS].sort()).toEqual(
      [
        'ashenBlade',
        'bellMaul',
        'brandbearersGauntlets',
        'cinderCirclet',
        'copperBand',
        'emberDust',
        'emberLantern',
        'emberSash',
        'emberScepter',
        'emberSignet',
        'emberTreads',
        'gloamResidue',
        'gloamTalisman',
        'hideBelt',
        'ironCuirass',
        'ironGreaves',
        'ironGrips',
        'ironSallet',
        'ironSword',
        'lastEmberPendant',
        'leatherGloves',
        'legendaryEssence',
        'oathHalberd',
        'oathbuckle',
        'oathkeepersBand',
        'oathplate',
        'paddedHauberk',
        'scoutBoots',
        'shard',
        'sunKiteShield',
        'towerShield',
        'travelerCharm',
        'warMaul',
        'wardenGreathelm',
        'woodBuckler',
      ].sort(),
    );
    for (const id of ITEM_ART_IDS) expect(publicItemIcons.has(`${id}.webp`), `public assets/art/items/${id}.webp`).toBe(true);
    expect(publicItemIcons.size).toBe(35);
    // D-17 generated HUD action icons (dodge / potion).
    expect(actionIconUrl('dodge')).toContain('assets/art/ui/action-dodge.png');
    expect(actionIconUrl('potion')).toContain('assets/art/ui/action-potion.png');
    expect(publicUiActionIcons.has('action-dodge.png')).toBe(true);
    expect(publicUiActionIcons.has('action-potion.png')).toBe(true);
    expect(classCrestUrl('gloamhunter')).toContain('assets/art/ui/crest-gloamhunter.png');
    expect(classCrestUrl('gloamhunter', true)).toContain('assets/art/ui/crest-gloamhunter-dim.png');
    expect(tabIconUrl('attributes')).toContain('assets/art/ui/tab-attributes.png');
    expect(npcArtUrl('oldPell')).toContain('assets/art/npc/oldPell.png');
    expect(bossArtUrl(2)).toContain('assets/art/boss/bellwarden-p2.png');
    expect(bossArtUrl(2, 'curator')).toContain('assets/art/boss/curator-p2.png');
    expect(bossArtUrl(2, 'regent')).toContain('assets/art/boss/regent-p2.png');
    // D-7 / D-8: Curator and Regent have P1 (raw art) + P2/P3 from the D-8 art pack — every phase switches portraits.
    expect(BOSS_ART_IDS.has('bellwarden')).toBe(true);
    expect(BOSS_ART_IDS.has('curator')).toBe(true);
    expect(BOSS_ART_IDS.has('regent')).toBe(true);
    expect(BOSS_ART_MAX_PHASE).toEqual({ bellwarden: 3, curator: 3, regent: 3, sovereign: 3 });
    expect(bossArtPhase('curator', 2)).toBe(2);
    expect(bossArtPhase('curator', 3)).toBe(3);
    expect(bossArtSrc('curator', 2)).toContain('assets/art/boss/curator-p2.png');
    expect(bossArtSrc('curator', 3)).toContain('assets/art/boss/curator-p3.png');
    expect(bossArtSrc('bellwarden', 3)).toContain('assets/art/boss/bellwarden-p3.png');
    expect(bossArtSrc('regent', 2)).toContain('assets/art/boss/regent-p2.png');
    expect(bossArtSrc('regent', 3)).toContain('assets/art/boss/regent-p3.png');
    expect(bossArtSrc('curator', 4 as 1 | 2 | 3)).toContain('assets/art/boss/curator-p3.png');
    // CH4 art pack: the Hollow Sovereign now has P1 (raw B4) + P2/P3 (DUSKHOLLOW_CH4_Art_Pack.zip) — every phase switches portraits.
    expect(BOSS_ART_IDS.has('sovereign')).toBe(true);
    expect(bossArtPhase('sovereign', 1)).toBe(1);
    expect(bossArtPhase('sovereign', 2)).toBe(2);
    expect(bossArtPhase('sovereign', 3)).toBe(3);
    expect(bossArtSrc('sovereign', 1)).toContain('assets/art/boss/sovereign-p1.png');
    expect(bossArtSrc('sovereign', 2)).toContain('assets/art/boss/sovereign-p2.png');
    expect(bossArtSrc('sovereign', 3)).toContain('assets/art/boss/sovereign-p3.png');
    expect(bossArtSrc('sovereign', 4 as 1 | 2 | 3)).toContain('assets/art/boss/sovereign-p3.png');
    expect(bossArtUrl(2, 'sovereign')).toContain('assets/art/boss/sovereign-p2.png');
    expect(mapArtUrl('ch1-boss')).toContain('assets/art/maps/map-ch1-boss.jpg');
    expect(mapArtUrl('ch2-a')).toContain('assets/art/maps/map-ch2-a.jpg');
    expect(mapArtUrl('ch2-boss')).toContain('assets/art/maps/map-ch2-boss.jpg');
    expect(mapArtUrl('ch3-a')).toContain('assets/art/maps/map-ch3-a.jpg');
    expect(mapArtUrl('ch3-b')).toContain('assets/art/maps/map-ch3-b.jpg');
    expect(mapArtUrl('ch3-boss')).toContain('assets/art/maps/map-ch3-boss.jpg');
    expect(mapArtUrl('ch4-a')).toContain('assets/art/maps/map-ch4-a.jpg');
    expect(mapArtUrl('ch4-b')).toContain('assets/art/maps/map-ch4-b.jpg');
    expect(mapArtUrl('ch4-boss')).toContain('assets/art/maps/map-ch4-boss.jpg');
    // D-15: dedicated rift-void plate generated with ComfyUI Z-Image-Turbo.
    expect(mapArtUrl('rift-void')).toContain('assets/art/maps/map-rift-void.jpg');
    // D-16: dedicated Ashen Proving Grounds plate generated with ComfyUI Z-Image-Turbo.
    expect(mapArtUrl(PROVING_ARENA_PLATE.mapId)).toContain('assets/art/maps/map-proving.jpg');
    // D-19: all four chapter hub town plates exist and are addressable (Cinderhold / Saltmere / Embergate / Last Bastion).
    for (const id of HUB_PLATE_IDS) {
      expect(mapArtUrl(HUB_PLATES[id].mapId)).toContain(`assets/art/maps/map-${id}-hub.jpg`);
      expect(publicMaps.has(`map-${id}-hub.jpg`), `public assets/art/maps/map-${id}-hub.jpg`).toBe(true);
    }
    // D-20: three new dedicated rift plates (tide / forge / eclipse) join the 18 existing maps.
    expect(publicMaps.has('map-rift-tide.jpg')).toBe(true);
    expect(publicMaps.has('map-rift-forge.jpg')).toBe(true);
    expect(publicMaps.has('map-rift-eclipse.jpg')).toBe(true);
    expect(mapArtUrl('rift-tide')).toContain('assets/art/maps/map-rift-tide.jpg');
    expect(mapArtUrl('rift-forge')).toContain('assets/art/maps/map-rift-forge.jpg');
    expect(mapArtUrl('rift-eclipse')).toContain('assets/art/maps/map-rift-eclipse.jpg');
    expect(publicMaps.size).toBe(21);
    expect(endingArtUrl('rekindle')).toContain('assets/art/endings/ending-rekindle.jpg');
    expect(endingArtUrl('shatter')).toContain('assets/art/endings/ending-shatter.jpg');
    expect(endingArtUrl('bear')).toContain('assets/art/endings/ending-bear.jpg');
    expect(vfxArtUrl('02')).toContain('assets/art/vfx/vfx-02.png');
  });

  it('addresses D-18 generated scene props, ground loot cutouts and UI glyph / rarity icons', () => {
    // Scene props (transparent cutouts; vector fallbacks remain in drawActors / GameScene when missing).
    const propIds = ['pillar', 'brazier', 'rubble', 'chest-closed', 'chest-open', 'fallen-hero'] as const;
    expect(Object.keys(SCENE_PROPS).sort()).toEqual([...propIds].sort());
    const propKeys = new Set<string>();
    for (const id of propIds) {
      const def = SCENE_PROPS[id];
      expect(def.key).toBe(`prop-${id}`);
      expect(def.file).toBe(`art/props/prop-${id}.webp`);
      expect(propArtUrl(id)).toContain(`assets/art/props/prop-${id}.webp`);
      expect(def.anchorY).toBe(PROP_ANCHOR_Y);
      expect(def.display).toBeGreaterThan(60);
      expect(propKeys.has(def.key)).toBe(false);
      propKeys.add(def.key);
      expect(publicPropIcons.has(`prop-${id}.webp`), `public assets/art/props/prop-${id}.webp`).toBe(true);
    }
    expect(publicPropIcons.size).toBe(6);

    // Ground loot cutouts + item-icon floater texture keys.
    const lootIds = ['gold', 'emberDust', 'shard', 'gloamResidue'] as const;
    expect(Object.keys(LOOT_ART).sort()).toEqual([...lootIds].sort());
    const lootKeys = new Set<string>();
    for (const id of lootIds) {
      const def = LOOT_ART[id];
      expect(def.key).toBe(`loot-${id}`);
      expect(def.file).toBe(`art/loot/loot-${id}.webp`);
      expect(lootArtUrl(id)).toContain(`assets/art/loot/loot-${id}.webp`);
      expect(def.display).toBeGreaterThan(20);
      expect(lootKeys.has(def.key)).toBe(false);
      lootKeys.add(def.key);
      expect(publicLootIcons.has(`loot-${id}.webp`), `public assets/art/loot/loot-${id}.webp`).toBe(true);
    }
    expect(publicLootIcons.size).toBe(4);
    expect(materialLootArtId('emberDust')).toBe('emberDust');
    expect(materialLootArtId('shard')).toBe('shard');
    expect(materialLootArtId('gloamResidue')).toBe('gloamResidue');
    expect(materialLootArtId('legendaryEssence')).toBeNull();
    expect(itemLootTextureKey('ironSword')).toBe('item-art-ironSword');

    // D-18 UI glyphs (pause / arrow / voice) + five rarity emblems replace the last visible inline SVGs.
    for (const id of ['pause', 'arrow', 'voice'] as const) {
      expect(uiIconUrl(id)).toContain(`assets/art/ui/icon-${id}.png`);
      expect(publicUiGlyphIcons.has(`icon-${id}.png`), `public assets/art/ui/icon-${id}.png`).toBe(true);
    }
    expect(publicUiGlyphIcons.size).toBe(3);
    for (const rarity of ['common', 'magic', 'rare', 'legendary', 'set'] as const) {
      expect(rarityIconUrl(rarity)).toContain(`assets/art/ui/rarity-${rarity}.png`);
      expect(publicUiRarityIcons.has(`rarity-${rarity}.png`), `public assets/art/ui/rarity-${rarity}.png`).toBe(true);
    }
    expect(publicUiRarityIcons.size).toBe(5);
  });

  it('D-19/D-20/D-26: addresses the two additive VFX atlases plus eight single additive sprites and clean frames only', () => {
    expect(VFX_SHEET_IDS).toEqual(['01', '02']);
    expect(VFX_CELL).toBe(256);
    expect(VFX_FRAME_COUNT).toBe(16);
    expect(vfxTextureKey('01')).toBe('vfx-01');
    expect(vfxFrameName(0)).toBe('0');
    expect(vfxFrameName(15)).toBe('15');
    expect(vfxCellIndex(3, 1)).toBe(13);
    expect(VFX_SINGLE_IDS).toEqual([
      'meteor',
      'lightning',
      'holy',
      'elite-aura',
      'crit',
      'dodge',
      'gloam-vortex',
      'guard-aegis',
    ]);
    expect(VFX_SINGLE_PX).toBe(512);
    expect(vfxSingleTextureKey('meteor')).toBe('vfx-meteor');
    expect(vfxSingleTextureKey('crit')).toBe('vfx-crit');
    const loadList = vfxAtlasLoadList();
    expect(loadList).toHaveLength(10);
    for (const def of loadList) {
      expect(def.key).toBe(`vfx-${def.sheet ?? def.single}`);
      expect(def.url).toContain(`assets/art/vfx/vfx-${def.sheet ?? def.single}.png`);
    }
    for (const id of [
      'vfx-01.png',
      'vfx-02.png',
      'vfx-meteor.png',
      'vfx-lightning.png',
      'vfx-holy.png',
      'vfx-elite-aura.png',
      'vfx-crit.png',
      'vfx-dodge.png',
      'vfx-gloam-vortex.png',
      'vfx-guard-aegis.png',
    ]) {
      expect(publicVfxArt.has(id), `public assets/art/vfx/${id}`).toBe(true);
    }
    expect(publicVfxArt.size).toBe(10);
    expect(vfxArtUrl('01')).toContain('assets/art/vfx/vfx-01.png');
    expect(vfxArtUrl('meteor')).toContain('assets/art/vfx/vfx-meteor.png');

    // Named effects map to the specific clean cells chosen by visual QA.
    const expected: Record<string, [string, number]> = {
      goldBurst: ['01', 3],
      fireRing: ['01', 4],
      fireSmoke: ['01', 8],
      groundSlam: ['01', 13],
      goldShockwave: ['01', 14],
      arcaneRing: ['01', 15],
      acidSplash: ['02', 2],
      frostRing: ['02', 4],
      violetBurst: ['02', 10],
      healRing: ['02', 13],
      lootDust: ['02', 14],
      goldFlare: ['02', 15],
    };
    const singles: Record<string, string> = {
      meteorTrail: 'meteor',
      lightningStrike: 'lightning',
      holyBurst: 'holy',
      eliteAura: 'elite-aura',
      critStar: 'crit',
      dodgeTrail: 'dodge',
      gloamVortex: 'gloam-vortex',
      guardAegis: 'guard-aegis',
    };
    expect(Object.keys(VFX_FRAMES).sort()).toEqual([...Object.keys(expected), ...Object.keys(singles)].sort());
    for (const id of Object.keys(expected) as VfxFrameId[]) {
      expect([VFX_FRAMES[id].sheet, VFX_FRAMES[id].frame]).toEqual(expected[id]);
      expect(VFX_FRAMES[id].frame).toBeGreaterThanOrEqual(0);
      expect(VFX_FRAMES[id].frame).toBeLessThan(VFX_FRAME_COUNT);
    }
    for (const [id, single] of Object.entries(singles)) {
      expect(VFX_FRAMES[id as VfxFrameId].single).toBe(single);
    }
    // Deliberately unused (hard-cut) cells are not referenced by any effect.
    const used = new Set(
      Object.values(VFX_FRAMES)
        .filter((def) => def.sheet !== undefined)
        .map((def) => `${def.sheet}:${def.frame}`),
    );
    for (const bad of ['01:5', '01:12', '02:0', '02:1', '02:8', '02:9', '02:12']) {
      expect(used.has(bad), bad).toBe(false);
    }
  });

  it('D-20: ships four chapter settlement illustrations and addresses them via chapterClearArtUrl', () => {
    for (const id of ['ch1', 'ch2', 'ch3', 'ch4'] as const) {
      expect(chapterClearArtUrl(id)).toContain(`assets/art/clear/${id}.jpg`);
      expect(publicClearArts.has(`${id}.jpg`), `public assets/art/clear/${id}.jpg`).toBe(true);
    }
    expect(publicClearArts.size).toBe(4);
  });

  it('gives Chapter 2–4 enemies their own art pack atlases (no aliases or placeholder tints)', () => {
    const expected: Array<[string, string, number, number]> = [
      ['drowned', 'sprite-drowned', 0.4902, 0.9573],
      ['archivist', 'sprite-archivist', 0.5, 0.9943],
      ['slaghusk', 'sprite-slaghusk', 0.4989, 0.9945],
      ['furnaceKnight', 'sprite-furnaceKnight', 0.5, 0.9954],
      ['hollowSentinel', 'sprite-hollowSentinel', 0.5, 0.9584],
      ['eclipseAcolyte', 'sprite-eclipseAcolyte', 0.4989, 0.9949],
    ];
    for (const [kind, key, anchorX, anchorY] of expected) {
      const def = ACTOR_ATLASES[kind];
      expect(def, kind).toBeDefined();
      expect(def!.key).toBe(key);
      expect(def!.file).toBe(`art/sprites/${kind}.png`);
      expect(def!.cols).toBe(4);
      expect(def!.rows).toBe(4);
      expect(def!.cell).toBe(256);
      expect(def!.anchorX).toBeCloseTo(anchorX, 4);
      expect(def!.anchorY).toBeCloseTo(anchorY, 4);
      expect(def!.display).toBeGreaterThan(90);
      expect(def!.display).toBeLessThan(160);
      expect(enemyAtlas(kind)).toBe(def);
      expect(atlasUrl(def!)).toContain(`assets/art/sprites/${kind}.png`);
    }
    // Only boss atlas fallbacks remain; all CH1–CH4 regular enemies resolve to dedicated atlases.
    expect(ENEMY_ATLAS_ALIASES).toEqual({
      curator: 'knight',
      regent: 'knight',
      sovereign: 'knight',
    });
    expect(enemyAtlas('curator')?.key).toBe('sprite-knight');
    expect(enemyAtlas('regent')?.key).toBe('sprite-knight');
    expect(enemyAtlas('sovereign')?.key).toBe('sprite-knight');
    expect(enemyAtlas('hollowSentinel')).toBe(ACTOR_ATLASES.hollowSentinel);
    expect(enemyAtlas('eclipseAcolyte')).toBe(ACTOR_ATLASES.eclipseAcolyte);
    expect(enemyAtlas('hollowSentinel')?.key).toBe('sprite-hollowSentinel');
    expect(enemyAtlas('eclipseAcolyte')?.key).toBe('sprite-eclipseAcolyte');
    expect(enemyAtlas('drowned')).not.toBe(ACTOR_ATLASES.thrall);
    expect(enemyAtlas('slaghusk')).not.toBe(ACTOR_ATLASES.thrall);
    // CH4 art pack replaces the last two placeholder tints — no enemy reuses another atlas with a tint now.
    expect(ENEMY_TINTS).toEqual({});
    expect(ENEMY_TINTS.hollowSentinel).toBeUndefined();
    expect(ENEMY_TINTS.eclipseAcolyte).toBeUndefined();
    expect(ENEMY_TINTS.drowned).toBeUndefined();
    expect(ENEMY_TINTS.slaghusk).toBeUndefined();
    expect(BOSS_PHASE_TINTS.curator).toHaveLength(3);
    expect(BOSS_PHASE_TINTS.regent).toHaveLength(3);
    expect(BOSS_PHASE_TINTS.sovereign).toHaveLength(3);
  });
});
