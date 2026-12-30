import Phaser from 'phaser';
import { PLAYER } from '../../content/combat';
import { ELITE_AFFIXES, ELITE_TUNING } from '../../content/elites';
import { WEATHER_CUES, weatherForZone, type WeatherDef } from '../../content/weather';
import { SKILL_DEFS } from '../../content/skills';
import type { BuildState } from '../../content/build';
import { makeT, type LocaleKey } from '../../content/locales';
import type { EquipSlot, Rarity } from '../../content/items';
import type { ItemInstance } from '../sim/items';
import { canAddItem } from '../sim/inventory';
import { itemName, rarityLabel } from '../../app/format';
import { BOSS_ART_IDS, BOSS_ART_MAX_PHASE, bossArtUrl, itemArtUrl, ITEM_ART_IDS, mapArtUrl } from '../../app/assets';
import {
  ackRiftChoiceDecisionAction,
  addGoldAction,
  addMaterialAction,
  codexDiscoverAction,
  completeChapterAction,
  completeRiftAction,
  gainXpAction,
  presentRiftChoiceAction,
  getGearStats,
  getUiState,
  pickupItemAction,
  pushBanner,
  pushBossCardAction,
  pushSubtitleAction,
  pushToast,
  pulseHurt,
  questEventAction,
  recordBestWave,
  recordEliteKillAction,
  unlockAchievementAction,
  setDead,
  setHud,
  setZoneAction,
  type HudState,
  type Settings,
  type UiState,
} from '../../app/store';
import { registerGameBridge } from '../bridge';
import { sfx, type SfxName } from '../audio/Sfx';
import { audioDirector } from '../audio/AudioDirector';
import {
  bossPhase3VoiceFile,
  bossVoiceFile,
  chapterIntroVoiceFile,
  voiceOver,
  type ChapterVoiceId,
} from '../audio/voice';
import { KeyboardInput } from '../input/KeyboardInput';
import { selectTouchTarget } from '../input/targeting';
import { virtualInput } from '../input/VirtualInput';
import { GameSim } from '../sim/GameSim';
import { Rng, clamp, type Vec2 } from '../sim/math';
import {
  BOSSES,
  CHAPTER_DEFS,
  CHAPTER_ZONE_IDS,
  CHAPTER_ZONES,
  isBossEnemyKind,
  isChapterZoneId,
} from '../../content/chapter';
import { RIFT_ARENA_PLATES } from '../../content/rift';
import { PROVING_ARENA_PLATE, PROVING_TRIALS, isRareProvingTrial } from '../../content/proving';
import type { ZoneId } from '../sim/hub';
import type {
  BossId,
  BossPhase,
  EnemyKind,
  EnemyState,
  FrameInput,
  HitKind,
  NoticeReason,
  SimEvent,
} from '../sim/types';
import {
  COLS,
  ISO_CENTER,
  ISO_HEIGHT,
  ISO_WIDTH,
  ROWS,
  isoProject,
  screenDirToGround,
  screenToGround,
} from '../shared/iso';
import { ARENA_TEXTURE_KEY, createArenaCanvas } from './ArenaArt';
import { drawEnemy, drawObstacle, drawPlayer, drawShadow } from './drawActors';
import {
  ACTOR_ATLASES,
  BOSS_PHASE_TINTS,
  ENEMY_TINTS,
  atlasUrl,
  classAtlas,
  enemyAtlas,
  enemyFrame,
  playerFrame,
  type ActorAtlasDef,
} from './sprites';
import {
  LOOT_ART,
  SCENE_PROPS,
  itemLootTextureKey,
  lootArtUrl,
  materialLootArtId,
  propArtUrl,
  type LootArtId,
  type ScenePropId,
} from './sceneArt';
import {
  VFX_CELL,
  VFX_FRAMES,
  VFX_FRAME_COUNT,
  VFX_SHEET_COLS,
  VFX_SHEET_ROWS,
  VFX_SHEET_IDS,
  VFX_SINGLE_PX,
  vfxAtlasLoadList,
  vfxFrameName,
  vfxSingleTextureKey,
  vfxTextureKey,
  type VfxFrameId,
} from './vfxArt';
import { easeOutCubic, groundArcPoints, groundCircle, groundCrescent, groundSector, isoEllipseRadii, smoothstep } from './geo';
import { C } from './palette';

const FIXED_DT = 1 / 60;
const HUD_INTERVAL = 0.08;
const MAX_PARTICLES = 260;

type G = Phaser.GameObjects.Graphics;

type Fx =
  | {
      kind: 'slash';
      pos: Vec2;
      facing: Vec2;
      radius: number;
      arcRad: number;
      age: number;
      duration: number;
      color: number;
      color2: number;
    }
  | {
      kind: 'enemySlash';
      pos: Vec2;
      facing: Vec2;
      radius: number;
      arcRad: number;
      age: number;
      duration: number;
    }
  | {
      kind: 'ring';
      pos: Vec2;
      radius: number;
      age: number;
      duration: number;
      color: number;
      width: number;
      fill: boolean;
    }
  | { kind: 'spawn'; pos: Vec2; age: number; duration: number }
  | { kind: 'streak'; from: Vec2; dir: Vec2; distance: number; age: number; duration: number; color: number };

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  gravity: number;
  drag: number;
}

interface Floater {
  obj: Phaser.GameObjects.Text;
  age: number;
  life: number;
  vx: number;
}

/** D-19: one short-lived additive VFX atlas sprite (sheet frame from `vfxArt.ts`). */
interface VfxSprite {
  img: Phaser.GameObjects.Image;
  age: number;
  duration: number;
  fromScale: number;
  toScale: number;
  alpha: number;
}

interface VfxSpawnOptions {
  /** World-pixel width of the sprite at spawn (cell is 256 px). */
  display: number;
  duration?: number;
  alpha?: number;
  depth?: number;
  /** Vertical screen offset from the projected ground position. */
  yOffset?: number;
  /** Scale multiplier reached at the end of the effect. */
  grow?: number;
}

const RARITY_COLORS: Record<Rarity, number> = {
  common: 0xc7d0da,
  magic: 0x6ea8ff,
  rare: 0xffc66b,
  legendary: 0xff8a2a,
  set: 0x7fd18b,
};

const MATERIAL_COLORS: Record<string, number> = {
  emberDust: 0xffb24a,
  shard: 0x86d7d2,
  gloamResidue: 0xb08cff,
  legendaryEssence: 0xffe08a,
};

const NOTICE_KEYS: Record<NoticeReason, LocaleKey> = {
  noResource: 'toast.noResource',
  cooldown: 'toast.cooldown',
  noPotions: 'toast.noPotions',
  locked: 'toast.locked',
  dodgeNotReady: 'toast.dodgeNotReady',
  noTarget: 'toast.noTarget',
};

/** Projectile / hazard colour by tone (Gloamhunter teal, Cinderweaver ember & frost). */
const TONE_COLORS: Record<string, { core: number; glow: number; edge: number }> = {
  bolt: { core: C.tealPale, glow: C.tealDeep, edge: C.teal },
  pierce: { core: C.white, glow: C.tealDeep, edge: C.tealPale },
  thorn: { core: C.thorn, glow: C.moss, edge: C.mossDark },
  venom: { core: C.poison, glow: C.poisonDeep, edge: C.thorn },
  ember: { core: C.amberPale, glow: C.amberDeep, edge: C.ember },
};

function fillPath(g: G, pts: Vec2[], color: number, alpha = 1): void {
  if (pts.length === 0) return;
  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i]!.x, pts[i]!.y);
  g.closePath();
  g.fillPath();
}

function strokeClosed(g: G, pts: Vec2[], color: number, width: number, alpha = 1): void {
  if (pts.length === 0) return;
  g.lineStyle(width, color, alpha);
  g.beginPath();
  g.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i]!.x, pts[i]!.y);
  g.closePath();
  g.strokePath();
}

function strokeOpen(g: G, pts: Vec2[], color: number, width: number, alpha = 1): void {
  if (pts.length === 0) return;
  g.lineStyle(width, color, alpha);
  g.beginPath();
  g.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i]!.x, pts[i]!.y);
  g.strokePath();
}

/**
 * Phaser presentation layer: owns the simulation, fixed-step accumulator,
 * procedural drawing, input polling, camera, FX, and the bridge to React HUD.
 */
export class GameScene extends Phaser.Scene {
  private sim!: GameSim;
  /** D-5 / D-7: zone the live simulation was built for ('proving' | chapter zones). */
  private simZone: ZoneId = 'proving';
  /** D-25 (D): last Rift 2.0 stability/deepen decision forwarded to the sim. */
  private lastRiftChoiceDecisionId = 0;
  private readonly keys = new KeyboardInput();
  private readonly fxRng = new Rng(0x5eed1234);

  private arenaPlate!: Phaser.GameObjects.Image;
  /** D-5 / D-7 / D-15 / D-16: map painting shown for the active zone (proving, chapter or rift plate). */
  private backdrop: Phaser.GameObjects.Image | null = null;
  /** D-5: darkening / chapel-tone overlay above the base plate. */
  private zoneShade!: Phaser.GameObjects.Rectangle;
  private lastFootstepStep = -999;
  private footstepIndex = -1;
  private lastSubtitleAt = -10;
  private lastBossStrikeAt = -10;

  private groundGfx!: G;
  /** Above-actor world FX layer (slashes, projectiles, particles, loot) — depth 2000. */
  private worldFxGfx!: G;
  /** Pool of per-drawable Graphics so vector obstacles/actors keep y-sorting with sprite actors. */
  private worldPool: G[] = [];
  private readonly actorSprites = new Map<string, Phaser.GameObjects.Image>();
  /** D-18: pooled images for dropped loot (gold piles, materials, item icon floaters). */
  private readonly lootSprites = new Map<string, Phaser.GameObjects.Image>();
  private readonly atlasesReady = new Set<string>();
  private lastPlayerMovePhase = 0;
  private topGfx!: G;
  private readonly followTarget = { x: ISO_CENTER.x, y: ISO_CENTER.y };

  private accumulator = 0;
  private hitStop = 0;
  private hudTimer = 0;
  private visualTime = 0;
  private burnEmberTimer = 0;
  private lastBurnSfxTime = -1;
  private lastSyncedBuild: BuildState | null = null;
  private lastSyncedEquipment: Record<EquipSlot, ItemInstance | null> | null = null;

  private fx: Fx[] = [];
  /** D-22 (A2): presentation-only slow motion (boss phase shifts / defeats); does not alter sim rules. */
  private slowMoTimer = 0;
  /** D-22 (A1): per-elite name/affix labels above the health bar. */
  private eliteLabels = new Map<number, Phaser.GameObjects.Text>();
  /** D-22 (A4): chapter weather layer (screen-space particles + tint, no collisions). */
  private weatherGfx!: Phaser.GameObjects.Graphics;
  /** D-26: screen-space overlays (lightning flash, low-health pulse). */
  private screenFxGfx!: Phaser.GameObjects.Graphics;
  private weatherDef: WeatherDef | null = null;
  /** D-26: random ambient cue timer, lightning flash timer, low-health heartbeat timer. */
  private weatherCueTimer = 0;
  private weatherFlash = 0;
  private lowHpBeatTimer = 0;
  private lastCritSfxTime = -1;
  private readonly chapterIntrosPlayed = new Set<string>();
  private weatherParticles: {
    x: number;
    y: number;
    depth: number;
    phase: number;
    color: number;
    primary: boolean;
  }[] = [];
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  /** D-19: additive VFX atlas sprites (enemy bursts, impacts, level-up, loot sparkles, heal rings). */
  private vfxSprites: VfxSprite[] = [];
  private readonly vfxReady = new Set<string>();

  constructor() {
    super('GameScene');
  }

  preload(): void {
    // External Missing Art Pack actor atlases (transparent PNGs, 4×4 cells). Missing files degrade to vector actors.
    for (const def of Object.values(ACTOR_ATLASES)) {
      if (!this.textures.exists(def.key)) this.load.image(def.key, atlasUrl(def));
    }
    // D-5 / D-7 / D-8: chapter map plates for every chapter zone (ch1-* / ch2-* / ch3-*).
    for (const id of CHAPTER_ZONE_IDS) {
      const key = `chapter-map-${id}`;
      if (!this.textures.exists(key)) this.load.image(key, mapArtUrl(id));
    }
    // D-15: rift-only map plates (e.g. rift-void → art/maps/map-rift-void.jpg) share the plate texture namespace.
    for (const plate of Object.values(RIFT_ARENA_PLATES)) {
      if (!plate) continue;
      const key = `chapter-map-${plate.mapId}`;
      if (!this.textures.exists(key)) this.load.image(key, mapArtUrl(plate.mapId));
    }
    // D-16: dedicated Ashen Proving Grounds plate (proving zone, also the dormant sim backdrop in the hub).
    {
      const key = `chapter-map-${PROVING_ARENA_PLATE.mapId}`;
      if (!this.textures.exists(key)) this.load.image(key, mapArtUrl(PROVING_ARENA_PLATE.mapId));
    }
    // D-5 / D-7 / D-8: delivered boss phase portraits only (P1..max per boss in BOSS_ART_MAX_PHASE).
    // Bosses with a single delivered phase reuse it for later phases; bosses without art use atlas placeholders.
    for (const id of BOSS_ART_IDS) {
      const max = BOSS_ART_MAX_PHASE[id] ?? 1;
      for (let phase = 1; phase <= max; phase += 1) {
        const key = `boss-${id}-p${phase}`;
        if (!this.textures.exists(key)) this.load.image(key, bossArtUrl(phase as 1 | 2 | 3, id));
      }
    }
    // D-18: generated transparent scene props (pillar / brazier / rubble / chest / fallen hero),
    // ground loot cutouts and all 35 item icons (shown as floating icons on dropped item loot).
    for (const id of Object.keys(SCENE_PROPS) as ScenePropId[]) {
      const def = SCENE_PROPS[id];
      if (!this.textures.exists(def.key)) this.load.image(def.key, propArtUrl(id));
    }
    for (const id of Object.keys(LOOT_ART) as LootArtId[]) {
      const def = LOOT_ART[id];
      if (!this.textures.exists(def.key)) this.load.image(def.key, lootArtUrl(id));
    }
    for (const id of ITEM_ART_IDS) {
      const key = itemLootTextureKey(id);
      const url = itemArtUrl(id);
      if (url && !this.textures.exists(key)) this.load.image(key, url);
    }
    // D-19: additive combat VFX atlases (vfx-01 / vfx-02, 4×4 cells of 256 px, black background).
    for (const def of vfxAtlasLoadList()) {
      if (!this.textures.exists(def.key)) this.load.image(def.key, def.url);
    }
  }

  /** D-19: register 16 row-major frames ('0'..'15') on each loaded VFX sheet texture. */
  private registerVfxFrames(): void {
    for (const sheet of VFX_SHEET_IDS) {
      const key = vfxTextureKey(sheet);
      if (!this.textures.exists(key)) continue;
      const tex = this.textures.get(key);
      if (!tex.has('0')) {
        for (let r = 0; r < VFX_SHEET_ROWS; r += 1) {
          for (let c = 0; c < VFX_SHEET_COLS; c += 1) {
            if (r * VFX_SHEET_COLS + c >= VFX_FRAME_COUNT) continue;
            tex.add(vfxFrameName(r * VFX_SHEET_COLS + c), 0, c * VFX_CELL, r * VFX_CELL, VFX_CELL, VFX_CELL);
          }
        }
      }
      this.vfxReady.add(key);
    }
  }

  /** D-19/D-20: spawn one additive VFX atlas frame or single additive sprite at a ground position (destroyed automatically). */
  private spawnVfxFrame(id: VfxFrameId, pos: Vec2, opts: VfxSpawnOptions): void {
    const def = VFX_FRAMES[id];
    const key = def.single ? vfxSingleTextureKey(def.single) : vfxTextureKey(def.sheet as '01' | '02');
    if (!this.textures.exists(key)) return;
    const iso = isoProject(pos.x, pos.y);
    const img = def.single
      ? this.add.image(iso.x, iso.y + (opts.yOffset ?? 0), key)
      : this.add.image(iso.x, iso.y + (opts.yOffset ?? 0), key, vfxFrameName(def.frame as number));
    const baseScale = opts.display / (def.single ? VFX_SINGLE_PX : VFX_CELL);
    const alpha = opts.alpha ?? 0.95;
    img
      .setOrigin(0.5, 0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(opts.depth ?? 2002)
      .setScale(baseScale)
      .setAlpha(alpha);
    this.vfxSprites.push({
      img,
      age: 0,
      duration: opts.duration ?? 0.45,
      fromScale: baseScale,
      toScale: baseScale * (opts.grow ?? 1.16),
      alpha,
    });
    while (this.vfxSprites.length > 48) {
      const oldest = this.vfxSprites.shift();
      oldest?.img.destroy();
    }
  }

  /** D-19: tear down every live VFX atlas sprite (run reset / scene shutdown). */
  private clearVfxSprites(): void {
    for (const s of this.vfxSprites) s.img.destroy();
    this.vfxSprites = [];
  }

  /** Delivered portrait texture for a boss at a phase (clamped to its highest delivered phase). */
  private bossTexKey(bossId: string, phase: BossPhase): string | null {
    if (!BOSS_ART_IDS.has(bossId)) return null;
    const max = BOSS_ART_MAX_PHASE[bossId] ?? 1;
    for (let p = Math.min(phase, max); p >= 1; p -= 1) {
      const key = `boss-${bossId}-p${p}`;
      if (this.textures.exists(key)) return key;
    }
    return null;
  }

  /** Register one Phaser frame per atlas cell (row-major, frame name = row * cols + col). */
  private registerAtlasFrames(): void {
    for (const def of Object.values(ACTOR_ATLASES)) {
      if (!this.textures.exists(def.key)) continue;
      const tex = this.textures.get(def.key);
      if (!tex.has('0')) {
        for (let r = 0; r < def.rows; r += 1) {
          for (let c = 0; c < def.cols; c += 1) {
            tex.add(String(r * def.cols + c), 0, c * def.cell, r * def.cell, def.cell, def.cell);
          }
        }
      }
      this.atlasesReady.add(def.key);
    }
  }

  private placeActorSprite(
    id: string,
    def: ActorAtlasDef,
    frame: string,
    x: number,
    y: number,
    depth: number,
    alpha: number,
    tint: number | null,
    tintFill: number | null,
    scaleMul = 1,
  ): void {
    let img = this.actorSprites.get(id);
    if (!img) {
      img = this.add.image(x, y, def.key, frame);
      this.actorSprites.set(id, img);
    } else if (img.texture.key !== def.key) {
      img.setTexture(def.key, frame);
    } else if (img.frame.name !== frame) {
      img.setFrame(frame);
    }
    img.setOrigin(def.anchorX, def.anchorY);
    img.setScale((def.display / def.cell) * scaleMul);
    img.setPosition(x, y);
    img.setDepth(depth);
    img.setAlpha(alpha);
    img.setVisible(true);
    if (tintFill !== null) {
      img.setTint(tintFill).setTintMode(Phaser.TintModes.FILL);
    } else if (tint !== null) {
      img.setTint(tint).setTintMode(Phaser.TintModes.MULTIPLY);
    } else if (img.isTinted) {
      img.clearTint();
    }
  }

  /** D-18: place / update a raster scene prop or fallen-hero image on the shared actor sprite map. */
  private placeSceneImage(
    id: string,
    texKey: string,
    x: number,
    y: number,
    depth: number,
    display: number,
    anchorX: number,
    anchorY: number,
  ): void {
    let img = this.actorSprites.get(id);
    if (!img) {
      img = this.add.image(x, y, texKey);
      this.actorSprites.set(id, img);
    } else if (img.texture.key !== texKey) {
      img.setTexture(texKey);
    }
    img.setOrigin(anchorX, anchorY);
    img.setDisplaySize(display, display);
    img.setPosition(x, y);
    img.setDepth(depth);
    img.setAlpha(1);
    img.setVisible(true);
    if (img.isTinted) img.clearTint();
  }

  /** D-18: place / update a pooled ground-loot icon above the world FX graphics layer. */
  private placeLootImage(
    id: string,
    texKey: string,
    x: number,
    y: number,
    depth: number,
    display: number,
    anchorX: number,
    anchorY: number,
  ): void {
    let img = this.lootSprites.get(id);
    if (!img) {
      img = this.add.image(x, y, texKey);
      this.lootSprites.set(id, img);
    } else if (img.texture.key !== texKey) {
      img.setTexture(texKey);
    }
    img.setOrigin(anchorX, anchorY);
    img.setDisplaySize(display, display);
    img.setPosition(x, y);
    img.setDepth(depth);
    img.setAlpha(1);
    img.setVisible(true);
  }

  /** Map a zone to the simulation that should run for it (the DOM hub reuses the proving ground sim). */
  private resolveSimZone(zone: ZoneId): ZoneId {
    return zone === 'proving' || zone === 'rift' || isChapterZoneId(zone) ? zone : 'proving';
  }

  /** Build a simulation for the requested zone (chapter/rift zones get their arena, encounters and boss). */
  private buildSim(ui: UiState, zone: ZoneId): GameSim {
    const target = this.resolveSimZone(zone);
    const sim = new GameSim({
      zoneId: target,
      build: ui.build,
      difficulty: ui.character.difficulty,
      cycle: ui.chapter.cycle,
      rift: ui.riftRun,
      pickupCheck: (item) => canAddItem(getUiState().profile.inventory, item),
    });
    sim.setBuild(ui.build, getGearStats());
    return sim;
  }

  /** D-5 / D-7 / D-10: switch the backdrop / arena plate for the active zone. */
  private applyZoneVisuals(zone: ZoneId): void {
    if (!this.arenaPlate) return;
    if (zone === 'rift') {
      // D-15: dedicated rift plates first (rift-void), then D-10 reused chapter arena modules.
      const run = getUiState().riftRun;
      const plate = run ? RIFT_ARENA_PLATES[run.arenaId] : undefined;
      if (plate) {
        const mapKey = `chapter-map-${plate.mapId}`;
        if (this.backdrop && this.textures.exists(mapKey)) {
          this.backdrop.setTexture(mapKey).setDisplaySize(ISO_WIDTH, ISO_HEIGHT).setVisible(true);
          this.arenaPlate.setVisible(true).clearTint();
          this.zoneShade.setFillStyle(plate.shadeColor, plate.shade).setVisible(true);
          return;
        }
      }
      const def = run ? CHAPTER_ZONES[run.arenaId as keyof typeof CHAPTER_ZONES] : null;
      if (def) {
        const mapKey = def.mapId ? `chapter-map-${def.mapId}` : null;
        if (this.backdrop && mapKey && this.textures.exists(mapKey)) {
          this.backdrop.setTexture(mapKey).setDisplaySize(ISO_WIDTH, ISO_HEIGHT).setVisible(true);
          this.arenaPlate.setVisible(true).clearTint();
          this.zoneShade.setFillStyle(def.shadeColor ?? 0x0a0818, Math.min(0.56, def.shade + 0.06)).setVisible(true);
          return;
        }
      }
    }
    if (isChapterZoneId(zone)) {
      const def = CHAPTER_ZONES[zone];
      const mapKey = def.mapId ? `chapter-map-${def.mapId}` : null;
      if (this.backdrop && mapKey && this.textures.exists(mapKey)) {
        this.backdrop.setTexture(mapKey).setDisplaySize(ISO_WIDTH, ISO_HEIGHT).setVisible(true);
        this.arenaPlate.setVisible(true).clearTint();
        this.zoneShade.setFillStyle(def.shadeColor ?? 0x05070c, def.shade).setVisible(true);
        return;
      }
      // Missing painting fallback: procedural plate + cold shade.
      this.backdrop?.setVisible(false);
      this.arenaPlate.setVisible(true).clearTint();
      this.zoneShade.setFillStyle(def.shadeColor ?? def.tint ?? 0x0b1220, def.shade).setVisible(true);
      return;
    }
    // Proving ground (and hub sim backdrop): D-16 dedicated plate, else procedural fallback.
    const provingKey = `chapter-map-${PROVING_ARENA_PLATE.mapId}`;
    if (this.backdrop && this.textures.exists(provingKey)) {
      this.backdrop.setTexture(provingKey).setDisplaySize(ISO_WIDTH, ISO_HEIGHT).setVisible(true);
      this.arenaPlate.setVisible(true).clearTint();
      this.zoneShade.setFillStyle(PROVING_ARENA_PLATE.shadeColor, PROVING_ARENA_PLATE.shade).setVisible(true);
      return;
    }
    this.backdrop?.setVisible(false);
    this.arenaPlate.setVisible(true).clearTint();
    this.zoneShade.setVisible(false);
  }

  /** Reset transient FX / tracking when the simulation is replaced. */
  private resetRunState(): void {
    this.fx = [];
    this.particles = [];
    this.clearVfxSprites();
    this.destroyFloaters();
    this.accumulator = 0;
    this.hitStop = 0;
    this.slowMoTimer = 0;
    this.clearEliteLabels();
    this.hudTimer = 0;
    this.burnEmberTimer = 0;
    this.lastFootstepStep = -999;
    this.footstepIndex = -1;
    this.lastSubtitleAt = -10;
    this.lastBossStrikeAt = -10;
    this.keys.clearActions();
    this.keys.setEnabled(false);
  }

  private clearEliteLabels(): void {
    for (const label of this.eliteLabels.values()) label.destroy();
    this.eliteLabels.clear();
  }

  /** D-22 (A4): build deterministic weather particle fields for the active chapter zone. */
  private setupWeather(zoneId: ZoneId): void {
    const def = weatherForZone(zoneId);
    this.weatherDef = def;
    this.weatherParticles = [];
    this.weatherFlash = 0;
    this.weatherCueTimer = def ? 5 + this.fxRng.range(0, 4) : 0;
    if (!def) {
      this.weatherGfx?.setVisible(false);
      return;
    }
    this.weatherGfx?.setVisible(true);
    const frac = (n: number) => n - Math.floor(n);
    const total = def.primaryCount + def.secondaryCount;
    for (let i = 0; i < total; i += 1) {
      const h1 = frac(Math.sin((i + 1) * 12.9898) * 43758.5453);
      const h2 = frac(Math.sin((i + 7) * 78.233) * 12345.6789);
      const h3 = frac(Math.sin((i + 19) * 37.719) * 9876.5432);
      const h4 = frac(Math.sin((i + 43) * 51.137) * 4321.8765);
      this.weatherParticles.push({
        x: h1,
        y: h2,
        depth: 0.55 + h3 * 0.9,
        phase: h4 * Math.PI * 2,
        color: def.colors[i % def.colors.length] as number,
        primary: i < def.primaryCount,
      });
    }
  }

  private updateWeather(dt: number): void {
    if (this.weatherFlash > 0) this.weatherFlash = Math.max(0, this.weatherFlash - dt);
    const def = this.weatherDef;
    if (!def) return;
    const w = Math.max(1, this.scale.width);
    const h = Math.max(1, this.scale.height);
    for (const p of this.weatherParticles) {
      p.x += (def.driftX * p.depth * dt) / w;
      p.y += (def.driftY * p.depth * dt) / h;
      if (p.x < 0) p.x += 1;
      else if (p.x > 1) p.x -= 1;
      if (p.y < 0) p.y += 1;
      else if (p.y > 1) p.y -= 1;
    }
    // D-26: random timed ambient one-shots (thunder / anvil / distant bell / cave drip).
    const cues = WEATHER_CUES[def.id];
    if (cues && cues.length > 0) {
      this.weatherCueTimer -= dt;
      if (this.weatherCueTimer <= 0) {
        const cue = cues[Math.floor(this.fxRng.next() * cues.length) % cues.length] as (typeof cues)[number];
        sfx.play(cue.sfx as SfxName, { gain: cue.gain });
        if (cue.flash) this.weatherFlash = 0.3;
        this.weatherCueTimer = this.fxRng.range(cue.minDelay, cue.maxDelay);
      }
    }
  }

  /** D-26: low-health heartbeat SFX timer (visual edge pulse lives in drawScreenFx). */
  private updateLowHealthFeedback(dt: number, ui: UiState): void {
    const p = this.sim.player;
    const danger =
      ui.phase === 'playing' &&
      ui.zoneId !== 'hub' &&
      !ui.dead &&
      !p.dead &&
      p.maxHp > 0 &&
      p.hp / p.maxHp < 0.28;
    if (!danger) {
      this.lowHpBeatTimer = 0;
      return;
    }
    this.lowHpBeatTimer -= dt;
    if (this.lowHpBeatTimer <= 0) {
      this.lowHpBeatTimer = 1.05;
      sfx.play('heartbeat', { gain: 0.85 });
    }
  }

  /** D-26: screen-space overlays (rain lightning flash, low-health pulsing red edge). */
  private drawScreenFx(time: number, ui: UiState): void {
    const g = this.screenFxGfx;
    if (!g) return;
    g.clear();
    const w = this.scale.width;
    const h = this.scale.height;
    if (w <= 0 || h <= 0) return;
    if (ui.phase !== 'playing' || ui.zoneId === 'hub' || ui.dead) return;
    if (this.weatherFlash > 0) {
      g.fillStyle(0xcfe6ff, Math.min(0.42, this.weatherFlash * 1.6));
      g.fillRect(0, 0, w, h);
    }
    const p = this.sim.player;
    if (!p.dead && p.maxHp > 0) {
      const ratio = p.hp / p.maxHp;
      if (ratio < 0.28) {
        const severity = Math.min(1, (0.28 - ratio) / 0.28 + 0.3);
        const pulse = 0.55 + 0.45 * Math.sin(time * 5.5);
        const alpha = (0.12 + 0.16 * severity) * pulse;
        const edge = Math.max(22, Math.min(w, h) * 0.055);
        g.fillStyle(0x9a1420, alpha);
        g.fillRect(0, 0, w, edge);
        g.fillRect(0, h - edge, w, edge);
        g.fillRect(0, 0, edge, h);
        g.fillRect(w - edge, 0, edge, h);
        g.fillStyle(0xd6363f, alpha * 0.55);
        g.fillRect(0, 0, w, edge * 0.4);
        g.fillRect(0, h - edge * 0.4, w, edge * 0.4);
      }
    }
  }

  /** D-26: first entry into a chapter's opening zone plays its narration once per scene lifetime. */
  private maybePlayChapterIntro(zone: ZoneId): void {
    if (zone !== 'ch1-a' && zone !== 'ch2-a' && zone !== 'ch3-a' && zone !== 'ch4-a') return;
    if (this.chapterIntrosPlayed.has(zone)) return;
    this.chapterIntrosPlayed.add(zone);
    const chapter = zone.slice(0, 3) as ChapterVoiceId;
    const settings = getUiState().settings;
    voiceOver.play(chapterIntroVoiceFile(chapter, settings.locale));
    pushSubtitleAction(`chapter.intro.${chapter}` as LocaleKey, undefined, 8500);
  }

  /** D-22 (A4): draw chapter weather in screen space above the world but below the DOM HUD. */
  private drawWeather(time: number, ui: UiState): void {
    const g = this.weatherGfx;
    if (!g) return;
    g.clear();
    const def = this.weatherDef;
    if (!def || ui.phase !== 'playing' || ui.zoneId === 'hub' || ui.dead) {
      g.setVisible(false);
      return;
    }
    g.setVisible(true);
    const w = this.scale.width;
    const h = this.scale.height;
    if (w <= 0 || h <= 0) return;

    // Light chapter tint wash.
    g.fillStyle(def.tint, def.tintAlpha);
    g.fillRect(0, 0, w, h);

    if (def.id === 'ashEclipse') {
      // Pale eclipse beam cutting diagonally across the cathedral (D-26: periodic surge).
      const surge = 0.5 + 0.5 * Math.sin(time * 0.6);
      const pulse = 0.7 + 0.22 * Math.sin(time * 0.5) + 0.25 * surge;
      const beamShift = Math.sin(time * 0.18) * w * 0.02;
      const drawBeam = (x0: number, x1: number, x2: number, x3: number, color: number, alpha: number) => {
        g.fillStyle(color, alpha);
        g.beginPath();
        g.moveTo(x0, 0);
        g.lineTo(x1, 0);
        g.lineTo(x2, h);
        g.lineTo(x3, h);
        g.closePath();
        g.fillPath();
      };
      drawBeam(w * 0.72 + beamShift, w * 0.86 + beamShift, w * 0.46, w * 0.22, 0xd9d0ff, 0.055 * pulse);
      drawBeam(
        w * 0.76 + beamShift,
        w * 0.84 + beamShift,
        w * 0.43,
        w * 0.25,
        0xfff4de,
        0.035 * pulse,
      );
    }

    for (const p of this.weatherParticles) {
      const x = p.x * w;
      const y = p.y * h;
      const sway = Math.sin(time * 1.3 + p.phase) * 10;
      if (def.id === 'pineMist') {
        if (p.primary) {
          const a = 0.045 + 0.025 * Math.sin(time * 0.5 + p.phase);
          g.fillStyle(p.color, a);
          g.fillEllipse(x + sway, y, 190 * p.depth, 46 * p.depth);
        } else {
          g.lineStyle(1.2, p.color, 0.3);
          g.lineBetween(x + sway, y, x + sway - 5 * p.depth, y + 9 * p.depth);
        }
      } else if (def.id === 'rain') {
        if (p.primary) {
          const len = 18 * p.depth;
          g.lineStyle(1.15 * p.depth, p.color, 0.26);
          g.lineBetween(x, y, x - len * 0.28, y + len);
        } else {
          const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + p.phase);
          g.fillStyle(p.color, 0.14 + pulse * 0.12);
          g.fillEllipse(x, y, 14 * p.depth + pulse * 4, 4 * p.depth);
        }
      } else if (def.id === 'emberHaze') {
        if (p.primary) {
          const flicker = 0.55 + 0.35 * Math.sin(time * 5 + p.phase);
          g.fillStyle(p.color, 0.55 * flicker);
          g.fillCircle(x + sway * 0.4, y, 1.3 + p.depth * 1.3);
          if (p.depth > 1.1) {
            g.fillStyle(p.color, 0.18 * flicker);
            g.fillCircle(x + sway * 0.4, y + 4, 3.2 * p.depth);
          }
        } else {
          g.fillStyle(p.color, 0.035);
          g.fillEllipse(x + sway, y, 260 * p.depth, 90 * p.depth);
        }
      } else {
        // ashEclipse
        if (p.primary) {
          const r = 1 + p.depth * 1.4;
          g.fillStyle(p.color, 0.42 + 0.16 * Math.sin(time * 1.8 + p.phase));
          g.fillCircle(x + sway * 0.7, y, r);
          if (p.depth > 1.15) {
            g.fillStyle(p.color, 0.16);
            g.fillCircle(x + sway * 0.7, y, r * 2.4);
          }
        } else {
          g.lineStyle(1, p.color, 0.22);
          g.lineBetween(x + sway, y, x + sway + 4 * p.depth, y - 3 * p.depth);
        }
      }
    }

    // D-26: ember-haze ground sparks rising from the forge floor.
    if (def.id === 'emberHaze') {
      for (let k = 0; k < 10; k += 1) {
        const life = (time * (0.42 + (k % 3) * 0.1) + k * 0.173) % 1;
        const sx = ((k * 0.117 + 0.07) % 1) * w + Math.sin(time * 1.7 + k) * 14;
        const sy = h - life * h * 0.72;
        g.fillStyle(k % 2 === 0 ? 0xffd27a : 0xff9a4a, (1 - life) * 0.55);
        g.fillCircle(sx, sy, 1.6 + (k % 3) * 0.6);
      }
    }
  }

  /**
   * D-5: travel to another playable zone (ch1-a → ch1-b → ch1-boss, hub → proving, …).
   * Rebuilds the simulation for the new zone and republishes the HUD.
   */
  private enterZone(zone: ZoneId): void {
    const ui = getUiState();
    const target = this.resolveSimZone(zone);
    this.sim = this.buildSim(ui, target);
    this.simZone = target;
    this.lastSyncedBuild = ui.build;
    this.lastSyncedEquipment = ui.profile.equipment;
    this.resetRunState();
    this.applyZoneVisuals(target);
    this.setupWeather(target);
    this.maybePlayChapterIntro(target);
    this.snapCamera();
    this.cameras.main.fadeIn(320, 7, 8, 12);
    if (isChapterZoneId(target)) questEventAction('enterZone', target);
    this.publishHud(true);
  }

  create(): void {
    this.registerAtlasFrames();
    this.registerVfxFrames();
    const initialUi = getUiState();
    this.simZone = this.resolveSimZone(initialUi.zoneId);
    this.sim = this.buildSim(initialUi, initialUi.zoneId);
    this.lastSyncedBuild = initialUi.build;
    this.lastSyncedEquipment = initialUi.profile.equipment;

    if (!this.textures.exists(ARENA_TEXTURE_KEY)) {
      this.textures.addCanvas(ARENA_TEXTURE_KEY, createArenaCanvas());
    }
    this.arenaPlate = this.add.image(0, 0, ARENA_TEXTURE_KEY).setOrigin(0, 0).setDepth(-1000);
    const initialPlateKey = `chapter-map-${PROVING_ARENA_PLATE.mapId}`;
    if (this.textures.exists(initialPlateKey)) {
      this.backdrop = this.add.image(0, 0, initialPlateKey).setOrigin(0, 0).setDepth(-999).setVisible(false);
    } else if (this.textures.exists('chapter-map-ch1-a')) {
      this.backdrop = this.add.image(0, 0, 'chapter-map-ch1-a').setOrigin(0, 0).setDepth(-999).setVisible(false);
    }
    this.zoneShade = this.add.rectangle(0, 0, ISO_WIDTH, ISO_HEIGHT, 0x05070c, 0).setOrigin(0, 0).setDepth(-950).setVisible(false);
    this.applyZoneVisuals(this.simZone);
    if (isChapterZoneId(this.simZone)) questEventAction('enterZone', this.simZone);

    this.groundGfx = this.add.graphics().setDepth(-500);
    this.worldFxGfx = this.add.graphics().setDepth(2000);
    this.topGfx = this.add.graphics().setDepth(3000);
    this.weatherGfx = this.add.graphics().setScrollFactor(0).setDepth(8500);
    this.screenFxGfx = this.add.graphics().setScrollFactor(0).setDepth(8600);
    this.setupWeather(this.simZone);
    this.maybePlayChapterIntro(this.simZone);

    const cam = this.cameras.main;
    cam.setBackgroundColor('#07080c');
    cam.setBounds(0, 0, ISO_WIDTH, ISO_HEIGHT);
    this.applyZoom();
    this.snapCamera();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    registerGameBridge({ restartRun: () => this.restartRun(), restAtHub: () => this.restAtHub() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);

    if (import.meta.env.DEV) {
      (window as unknown as { __duskhollow?: unknown }).__duskhollow = {
        scene: () => this,
        sim: () => this.sim,
        state: () => getUiState(),
        pointer: () => {
          const p = this.input.activePointer;
          return {
            x: p.x,
            y: p.y,
            leftDown: p.leftButtonDown(),
            rightDown: p.rightButtonDown(),
            isDown: p.isDown,
            buttons: p.buttons,
            zoom: this.cameras.main.zoom,
            scrollX: this.cameras.main.scrollX,
            scrollY: this.cameras.main.scrollY,
          };
        },
        screenOf: (gx: number, gy: number) => {
          const iso = isoProject(gx, gy);
          const cam = this.cameras.main;
          const view = cam.worldView;
          return { x: (iso.x - view.x) * cam.zoom, y: (iso.y - view.y) * cam.zoom };
        },
        // Dev-only: drive the scene loop manually when a background tab throttles rAF to 0 fps.
        tick: (frames = 1, dtMs = 1000 / 60) => {
          for (let i = 0; i < frames; i += 1) this.update(0, dtMs);
          return {
            zone: this.simZone,
            simTime: this.sim.time,
            wave: this.sim.wave,
            waveState: this.sim.waveState,
            enemies: this.sim.enemies.map((e) => ({ kind: e.kind, state: e.state, hp: Math.round(e.hp) })),
            boss: this.sim.boss ? { phase: this.sim.boss.phase, zones: this.sim.boss.zones.length } : null,
          };
        },
        // Dev-only: audio diagnostics (preload counts, failed files, active music scene).
        audio: () => ({
          sfxLoaded: sfx.loadedCount(),
          sfxFailed: sfx.failedNames(),
          musicScene: audioDirector.getScene(),
          musicTracksLoaded: audioDirector.loadedTrackCount(),
        }),
        // D-21 / D-28: dev-only virtual stick / tap-button diagnostics.
        touch: () => ({
          move: virtualInput.getMove(),
          attackHeld: virtualInput.isAttackHeld(),
          rmbHeld: virtualInput.isRmbHeld(),
          targetMode: virtualInput.getTargetMode(),
        }),
      };
    }

    this.publishHud(true);
  }

  private onShutdown(): void {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.keys.dispose();
    virtualInput.reset();
    this.clearVfxSprites();
    this.clearEliteLabels();
    this.destroyFloaters();
    this.lootSprites.clear();
    registerGameBridge(null);
  }

  /** D-4: Elowen's free town blessing — refill life, potions and dodge charges without touching the wave. */
  private restAtHub(): void {
    const p = this.sim.player;
    if (p.dead) return;
    p.hp = p.maxHp;
    p.potions = PLAYER.potion.charges;
    p.potionCooldown = 0;
    p.dodgeCharges = PLAYER.dodge.charges;
    p.dodgeRecharge = 0;
    this.publishHud(true);
  }

  private onResize(): void {
    this.applyZoom();
  }

  /**
   * D-28 follow-up: screen-space Y offset from the viewport centre (positive = hero lower on screen).
   * The old -64 px put the hero one full sprite-height too high, where top HUD text / wave banners
   * could overlap their body on phones. Shift down by one hero sprite height so the body clears it.
   */
  private followOffsetY(zoom = this.cameras.main.zoom || 1): number {
    const display = classAtlas(this.sim.kit.id)?.display ?? 124;
    return -64 + display * zoom;
  }

  private applyZoom(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    // D-22: allow phone-sized viewports to zoom out further. The old floor of 1.02 made the
    // battlefield look oversized on iPhone landscape/portrait (390 CSS px tall).
    const minZoom = w < 700 || h < 500 ? 0.58 : 1.02;
    const zoom = clamp(Math.min(w / 1180, h / 700), minZoom, 1.65);
    const cam = this.cameras.main;
    cam.setZoom(zoom);
    cam.setFollowOffset(0, this.followOffsetY(zoom) / zoom);
  }

  private snapCamera(): void {
    const pos = isoProject(this.sim.player.pos.x, this.sim.player.pos.y);
    this.followTarget.x = pos.x;
    this.followTarget.y = pos.y;
    const cam = this.cameras.main;
    const zoom = cam.zoom;
    const offsetY = this.followOffsetY(zoom);
    cam.stopFollow();
    cam.startFollow(this.followTarget, false, 0.14, 0.14);
    cam.setFollowOffset(0, offsetY / zoom);
    cam.centerOn(pos.x, pos.y - offsetY / zoom);
  }

  private restartRun(): void {
    const ui = getUiState();
    const target = this.resolveSimZone(ui.zoneId);
    this.sim = this.buildSim(ui, target);
    this.simZone = target;
    this.lastSyncedBuild = ui.build;
    this.lastSyncedEquipment = ui.profile.equipment;
    this.resetRunState();
    this.applyZoneVisuals(target);
    this.snapCamera();
    this.cameras.main.fadeIn(260, 7, 8, 12);
    this.publishHud(true);
  }

  private destroyFloaters(): void {
    for (const floater of this.floaters) floater.obj.destroy();
    this.floaters = [];
  }

  // -------------------------------------------------------------------------
  // Frame loop
  // -------------------------------------------------------------------------

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05) || 1 / 60;
    this.visualTime += dt;

    let ui = getUiState();
    // D-5: react to zone transitions (hub → ch1-a, ch1-a → ch1-b, boss → hub, chapter → proving, …).
    const wantedZone = this.resolveSimZone(ui.zoneId);
    if (wantedZone !== this.simZone) {
      this.enterZone(wantedZone);
      ui = getUiState();
    }
    this.syncBuild(ui);
    // D-25 (D): forward the Rift 2.0 stability/deepen decision from the dialog to the live simulation.
    if (ui.riftChoiceDecision && ui.riftChoiceDecision.id !== this.lastRiftChoiceDecisionId) {
      const decision = ui.riftChoiceDecision;
      this.lastRiftChoiceDecisionId = decision.id;
      this.sim.resolveRiftChoice(decision.choice);
      ackRiftChoiceDecisionAction(decision.id);
      ui = getUiState();
    }
    // In Cinderhold (zoneId === 'hub') the DOM hub covers the canvas: freeze simulation/FX without rebuilding the sim,
    // so leaving the hub resumes the proving-ground run where it stopped. Elowen's blessing republishes the HUD.
    const inHub = ui.zoneId === 'hub';
    const riftChoiceOpen = ui.riftChoice !== null || ui.riftChoiceDecision !== null;
    const active =
      ui.phase === 'playing' &&
      !ui.pauseOpen &&
      !ui.dead &&
      !ui.buildOpen &&
      !ui.inventoryOpen &&
      !inHub &&
      !riftChoiceOpen;
    const frozen =
      ui.phase !== 'playing' || ui.pauseOpen || ui.buildOpen || ui.inventoryOpen || inHub || riftChoiceOpen;

    this.keys.setEnabled(active);
    if (!active) virtualInput.reset();

    if (!frozen) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      if (active) {
        this.tickSimulation(dt);
      }
      this.updateFx(dt);
      this.updateFloaters(dt);
      this.updateWeather(dt);
      this.updateLowHealthFeedback(dt, ui);
      this.publishHud(false, dt);
    }

    this.renderAll(getUiState());
  }

  /** Push loadout / variant / talent / equipment changes into the live simulation. */
  private syncBuild(ui: UiState): void {
    const gearChanged = ui.profile.equipment !== this.lastSyncedEquipment;
    const buildChanged = ui.build !== this.lastSyncedBuild;
    if (!gearChanged && !buildChanged) return;
    this.lastSyncedBuild = ui.build;
    this.lastSyncedEquipment = ui.profile.equipment;
    this.sim.setBuild(ui.build, getGearStats());
    this.publishHud(true);
  }

  private tickSimulation(dt: number): void {
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }

    const base = this.buildInput();
    // D-22 (A2): boss phase / defeat presentation slow motion (fixed 35% sim speed).
    this.accumulator += dt * (this.slowMoTimer > 0 ? 0.35 : 1);

    let steps = 0;
    let first = true;
    while (this.accumulator >= FIXED_DT && steps < 4) {
      const actions = first ? [...this.keys.drainActions(), ...virtualInput.drainActions()] : [];
      const frame: FrameInput = first ? { ...base, actions } : base;
      this.sim.step(FIXED_DT, frame);
      this.accumulator -= FIXED_DT;
      steps += 1;
      first = false;
      if (this.sim.player.dead) break;
    }

    if (steps > 0) {
      if (this.accumulator > FIXED_DT) this.accumulator = 0;
      this.handleEvents();
      this.updateFootsteps();
    }
  }

  /** D-6: four-variant footstep cycle driven by the player's movePhase (never touches sim.rng). */
  private updateFootsteps(): void {
    const p = this.sim.player;
    if (p.dead) return;
    const step = Math.floor(p.movePhase / Math.PI);
    const prev = this.lastFootstepStep;
    if (step === prev) return;
    this.lastFootstepStep = step;
    if (prev === -999) return;
    this.footstepIndex = (this.footstepIndex + 1) % 4;
    // Sfx.play adds ±5% random pitch for footstep* samples.
    sfx.play(`footstep${this.footstepIndex + 1}` as SfxName);
  }

  private buildInput(): FrameInput {
    if (getUiState().settings.touchControls) {
      const player = this.sim.player;
      const touchMove = virtualInput.getMove();
      const axes = Math.hypot(touchMove.x, touchMove.y) > 0 ? touchMove : this.keys.getScreenAxes();
      const move = screenDirToGround(axes.x, axes.y);

      // D-28: the target button picks normal mobs or strong (elite/boss) enemies; basic attack
      // and all skills auto-aim at that target (or straight ahead when the arena is empty).
      const target = selectTouchTarget(this.sim.enemies, player.pos, virtualInput.getTargetMode());
      const aim = target
        ? { x: target.pos.x, y: target.pos.y }
        : { x: player.pos.x + player.facing.x * 6, y: player.pos.y + player.facing.y * 6 };
      // Buffer a quick tap until the player is idle so it lands right after the current action.
      const attackTap = player.action.kind === 'idle' ? virtualInput.consumeAttackTap() : false;
      const primaryHeld = virtualInput.isAttackHeld() || attackTap;

      // D-21: dodge always extends the LEFT movement stick direction (current, else last held, else facing).
      let dodgeDir: Vec2 | undefined;
      if (virtualInput.hasPendingAction('dodge')) {
        const currentAxes = Math.hypot(axes.x, axes.y) > 0 ? axes : virtualInput.getLastMove();
        if (Math.hypot(currentAxes.x, currentAxes.y) > 0) {
          dodgeDir = screenDirToGround(currentAxes.x, currentAxes.y);
        } else {
          dodgeDir = { x: player.facing.x, y: player.facing.y };
        }
      }

      return {
        move,
        aim,
        primaryHeld,
        secondaryHeld: virtualInput.isRmbHeld(),
        dodgeDir,
        actions: [],
      };
    }

    const pointer = this.input.activePointer;
    const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const ground = screenToGround(wp.x, wp.y);
    const aim = { x: clamp(ground.x, 0.4, COLS - 0.4), y: clamp(ground.y, 0.4, ROWS - 0.4) };
    const axes = this.keys.getScreenAxes();
    const move = screenDirToGround(axes.x, axes.y);

    return {
      move,
      aim,
      primaryHeld: pointer.leftButtonDown(),
      secondaryHeld: pointer.rightButtonDown(),
      actions: [],
    };
  }

  // -------------------------------------------------------------------------
  // HUD bridge
  // -------------------------------------------------------------------------

  private publishHud(force: boolean, dt = 0): void {
    if (!force) {
      this.hudTimer -= dt;
      if (this.hudTimer > 0) return;
    }
    this.hudTimer = HUD_INTERVAL;

    const ui = getUiState();
    const sim = this.sim;
    const p = sim.player;

    const skills: HudState['skills'] = {};
    for (const id of sim.kit.skillIds) {
      const cost = sim.getSkillCost(id);
      skills[id] = {
        id,
        cooldown: p.cooldowns[id] ?? 0,
        cooldownTotal: sim.getSkillCooldownTotal(id),
        cost,
        affordable: p.resource >= cost,
      };
    }

    const hud: HudState = {
      hp: p.hp,
      maxHp: p.maxHp,
      resource: p.resource,
      maxResource: p.maxResource,
      potions: p.potions,
      potionCooldown: p.potionCooldown,
      potionCooldownTotal: PLAYER.potion.cooldown,
      dodgeCharges: p.dodgeCharges,
      dodgeMaxCharges: PLAYER.dodge.charges,
      dodgeRecharge: p.dodgeRecharge,
      dodgeRechargeTotal: sim.getDodgeRechargeTotal(),
      wave: sim.wave,
      waveState: sim.waveState,
      waveTimer: Math.max(0, sim.waveTimer),
      enemiesRemaining: sim.enemies.length,
      kills: sim.kills,
      bestWave: ui.hud.bestWave,
      guardTimer: p.guardTimer,
      unbrokenTimer: p.unbrokenTimer,
      dead: p.dead,
      skills,
      chapterZone: isChapterZoneId(sim.zoneId) ? sim.zoneId : sim.zoneId === 'rift' ? 'rift' : null,
      chapterWave: sim.wave,
      chapterWavesTotal: sim.chapterWavesTotal,
      chapterCleared: sim.encounterCleared,
      boss: this.currentBossHud(),
      provingTrials: sim.getProvingTrialStacks(),
      provingMilestone: sim.getNextProvingMilestone(),
      emberStreak: sim.emberStreak,
      emberStreakTimer: sim.emberStreakTimer,
      riftDepth: sim.zoneId === 'rift' ? sim.riftDepth : 0,
    };
    setHud(hud);
  }

  /** D-5 / D-7: live boss id / phase / HP for the DOM boss bar. */
  private currentBossHud(): HudState['boss'] {
    const boss = this.sim.getBossEnemy();
    const rt = this.sim.boss;
    if (!boss || !rt) return null;
    return { id: rt.bossId, phase: rt.phase, hp: Math.max(0, boss.hp), maxHp: boss.maxHp };
  }

  // -------------------------------------------------------------------------
  // Simulation events → FX, audio, UI
  // -------------------------------------------------------------------------

  private handleEvents(): void {
    const events = this.sim.drainEvents();
    if (events.length === 0) return;

    const settings = getUiState().settings;
    let forceHud = false;

    for (const ev of events) {
      switch (ev.type) {
        case 'hit-enemy': {
          this.onEnemyHitFx(ev, settings);
          if (ev.killed) forceHud = true;
          break;
        }
        case 'hit-player': {
          const iso = isoProject(ev.pos.x, ev.pos.y);
          if (settings.damageNumbers) {
            this.addFloater(iso.x + this.fxRng.range(-6, 6), iso.y - 76, `-${ev.amount}`, ev.guarded ? '#ffc2b0' : '#ff7a7a', ev.heavy ? 28 : 23);
          }
          pulseHurt();
          this.shake(ev.heavy ? 230 : 140, ev.heavy ? 0.014 : 0.0075);
          if (ev.heavy) this.hitStop = Math.max(this.hitStop, 0.05);
          sfx.play('hurt');
          forceHud = true;
          break;
        }
        case 'enemy-died': {
          this.spawnAshBurst(ev.pos, ev.kind);
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.kind === 'knight' ? 1.25 : 0.85,
            age: 0,
            duration: 0.36,
            color: ev.kind === 'knight' ? C.violet : C.violetDark,
            width: 2.4,
            fill: false,
          });
          // D-19: additive VFX atlas burst — heavy enemies get the fire-smoke blast, regular ones the gold burst.
          if (isBossEnemyKind(ev.kind)) {
            this.spawnVfxFrame('goldShockwave', ev.pos, { display: 320, duration: 0.72, yOffset: 2 });
            this.spawnVfxFrame('goldFlare', ev.pos, { display: 240, duration: 0.7, yOffset: -22 });
          } else if (
            ev.kind === 'knight' ||
            ev.kind === 'archivist' ||
            ev.kind === 'furnaceKnight' ||
            ev.kind === 'eclipseAcolyte' ||
            ev.kind === 'hollowSentinel'
          ) {
            this.spawnVfxFrame('fireSmoke', ev.pos, { display: 150, duration: 0.5, yOffset: -10, alpha: 0.9 });
          } else {
            this.spawnVfxFrame('goldBurst', ev.pos, { display: 104, duration: 0.42, yOffset: -18 });
          }
          sfx.play('enemyDie');
          questEventAction('kill', ev.kind);
          codexDiscoverAction('monsters', ev.kind);
          if (ev.elite) recordEliteKillAction();
          forceHud = true;
          break;
        }
        case 'xp-gain': {
          const paragonBefore = getUiState().build.paragon ?? 0;
          const levels = gainXpAction(ev.amount);
          const buildAfter = getUiState().build;
          const paragonUp = (buildAfter.paragon ?? 0) - paragonBefore;
          if (settings.damageNumbers) {
            const iso = isoProject(ev.pos.x, ev.pos.y);
            const lift = ev.pos.y > 13 ? 58 : 96;
            this.addFloater(iso.x + this.fxRng.range(-8, 8), iso.y - lift, `+${ev.amount} XP`, '#ffe08a', 14);
          }
          if (levels > 0) {
            pushBanner('banner.levelUp', { level: getUiState().build.level });
            sfx.play('levelUp');
            const pos = { ...this.sim.player.pos };
            this.fx.push({
              kind: 'ring',
              pos,
              radius: 1.7,
              age: 0,
              duration: 0.62,
              color: C.amberBright,
              width: 5,
              fill: true,
            });
            this.spawnHealMotes(pos, 12, C.amberBright);
            // D-19: level-up arcane ring + gold flare from the VFX atlas.
            this.spawnVfxFrame('arcaneRing', pos, { display: 168, duration: 0.72, yOffset: 4, alpha: 0.9 });
            this.spawnVfxFrame('goldFlare', pos, { display: 136, duration: 0.55, yOffset: -28, alpha: 0.95, depth: 2006 });
          } else if (paragonUp > 0) {
            // D-25 (D): Lv 30 overflow XP raises paragon levels.
            pushBanner('banner.paragonUp', { paragon: buildAfter.paragon });
            sfx.play('levelUp');
            const pos = { ...this.sim.player.pos };
            this.spawnVfxFrame('arcaneRing', pos, { display: 168, duration: 0.72, yOffset: 4, alpha: 0.9 });
            this.spawnVfxFrame('goldFlare', pos, { display: 136, duration: 0.55, yOffset: -28, alpha: 0.95, depth: 2006 });
          }
          forceHud = true;
          break;
        }
        case 'player-died': {
          setDead(true);
          pulseHurt();
          this.shake(420, 0.016);
          sfx.play('death');
          forceHud = true;
          break;
        }
        case 'cast': {
          const pos = { ...this.sim.player.pos };
          const kit = this.sim.kit;
          if (ev.skill === 'basic') {
            if (kit.basic.kind === 'melee') {
              this.fx.push({
                kind: 'slash',
                pos,
                facing: { ...ev.facing },
                radius: 2.1,
                arcRad: 1.92,
                age: 0,
                duration: 0.2,
                color: C.amberPale,
                color2: C.steel,
              });
            } else {
              // Ranged basic attack: a small muzzle ring; the bolt itself is drawn from sim.projectiles.
              this.fx.push({
                kind: 'ring',
                pos,
                radius: 0.6,
                age: 0,
                duration: 0.16,
                color: kit.id === 'gloamhunter' ? C.teal : C.ember,
                width: 2.4,
                fill: false,
              });
            }
            // D-6: the Gloamhunter's basic attack is the crossbow (arrowFire); melee keeps swing.
            if (kit.basic.kind === 'projectile' && kit.id === 'gloamhunter') sfx.play('arrowFire');
            else sfx.play('swing');
          } else if (ev.skill === 'rivingArc') {
            this.fx.push({
              kind: 'slash',
              pos,
              facing: { ...ev.facing },
              radius: 3.05,
              arcRad: 2.16,
              age: 0,
              duration: 0.29,
              color: C.amberBright,
              color2: C.amberDeep,
            });
            this.spawnArcEmbers(pos, ev.facing, 2.7, 2.1, 12);
            sfx.play('slash');
          } else if (ev.skill === 'bulwarkAdvance') {
            this.fx.push({
              kind: 'streak',
              from: pos,
              dir: { ...ev.facing },
              distance: SKILL_DEFS.bulwarkAdvance.distance,
              age: 0,
              duration: 0.32,
              color: C.amberBright,
            });
            sfx.play('dodge');
          } else if (ev.skill === 'oathfireBrand') {
            this.fx.push({
              kind: 'slash',
              pos,
              facing: { ...ev.facing },
              radius: 3.4,
              arcRad: 1.45,
              age: 0,
              duration: 0.24,
              color: C.violetPale,
              color2: C.gloam,
            });
            sfx.play('brand');
          } else if (ev.skill === 'cinderSweep') {
            this.fx.push({
              kind: 'ring',
              pos,
              radius: 2.7,
              age: 0,
              duration: 0.4,
              color: C.amberDeep,
              width: 4,
              fill: false,
            });
            sfx.play('sweep');
          } else if (ev.skill === 'unbroken') {
            this.spawnHealMotes(pos, 6, C.amberBright);
            sfx.play('unbroken');
          } else if (ev.skill === 'gravebreaker') {
            this.fx.push({
              kind: 'streak',
              from: pos,
              dir: { ...ev.facing },
              distance: 1.2,
              age: 0,
              duration: 0.2,
              color: C.amber,
            });
            this.spawnHealMotes(pos, 4, C.amberBright);
            sfx.play('swing');
          } else if (ev.skill === 'piercingShot') {
            this.fx.push({
              kind: 'streak',
              from: pos,
              dir: { ...ev.facing },
              distance: 3.2,
              age: 0,
              duration: 0.2,
              color: C.teal,
            });
            this.spawnToneMotes(pos, ev.facing, 8, [C.tealPale, C.teal, C.tealDeep]);
            sfx.play('arrowFire');
          } else if (ev.skill === 'fanOfThorns') {
            this.fx.push({
              kind: 'slash',
              pos,
              facing: { ...ev.facing },
              radius: 1.9,
              arcRad: 0.95,
              age: 0,
              duration: 0.2,
              color: C.thorn,
              color2: C.moss,
            });
            this.spawnArcEmbers(pos, ev.facing, 1.8, 0.95, 8, [C.thorn, C.teal, C.moss]);
            sfx.play('arrowFire');
          } else if (ev.skill === 'huntersMark') {
            sfx.play('huntersMark');
          } else if (ev.skill === 'smokeVeil') {
            sfx.play('smokeVeil');
          } else if (ev.skill === 'venomFlask') {
            sfx.play('swing');
          } else if (ev.skill === 'riftVolley') {
            sfx.play('arrowFire');
          } else if (ev.skill === 'kindle') {
            sfx.play('kindleBurst');
          } else if (ev.skill === 'frostveilNova') {
            sfx.play('frostNova');
          } else if (ev.skill === 'ashenWard') {
            sfx.play('wardGain');
          } else if (ev.skill === 'meteorSigil') {
            sfx.play('meteorWarn');
          } else if (ev.skill === 'gloamRift') {
            sfx.play('gloamRift');
          }
          break;
        }
        case 'brand-apply': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 0.8,
            age: 0,
            duration: 0.34,
            color: C.violetPale,
            width: 2.4,
            fill: false,
          });
          break;
        }
        case 'brand-detonate': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 1.05,
            age: 0,
            duration: 0.42,
            color: C.amberBright,
            width: 5.5,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.7, [C.amberBright, C.violetPale, C.amberDeep, C.white]);
          this.spawnVfxFrame('violetBurst', ev.pos, {
            display: Math.max(100, ev.radius * 135),
            duration: 0.46,
            yOffset: -6,
          });
          this.shake(170, 0.009);
          this.hitStop = Math.max(this.hitStop, 0.045);
          sfx.play('detonate');
          break;
        }
        case 'cinder-sweep': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 1.04,
            age: 0,
            duration: 0.38,
            color: C.amberDeep,
            width: 5,
            fill: true,
          });
          this.spawnArcEmbers(ev.pos, { x: 1, y: 0 }, ev.radius, Math.PI * 2, 18);
          this.spawnVfxFrame('fireRing', ev.pos, {
            display: Math.max(120, ev.radius * 130),
            duration: 0.5,
            yOffset: 2,
          });
          this.shake(110, 0.005);
          break;
        }
        case 'unbroken': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius,
            age: 0,
            duration: 0.55,
            color: C.amberBright,
            width: 3.5,
            fill: false,
          });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 1.05,
            age: 0,
            duration: 0.42,
            color: C.amberDeep,
            width: 5,
            fill: true,
          });
          this.spawnHealMotes(ev.pos, 10, C.amberBright);
          this.shake(120, 0.006);
          break;
        }
        case 'unbroken-counter': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 1.06,
            age: 0,
            duration: 0.36,
            color: C.amberDeep,
            width: 5,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.6, [C.amberBright, C.amberDeep, C.amberPale]);
          sfx.play('counter');
          break;
        }
        case 'talent-proc': {
          if (ev.proc === 'thorns') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 2.3,
              age: 0,
              duration: 0.28,
              color: C.amberPale,
              width: 2,
              fill: false,
            });
          } else if (ev.proc === 'lastStand') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 1.25,
              age: 0,
              duration: 0.5,
              color: C.brassLight,
              width: 6,
              fill: true,
            });
            sfx.play('guard');
          } else if (ev.proc === 'emberAvatar') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 2.2,
              age: 0,
              duration: 0.42,
              color: C.amberDeep,
              width: 4.5,
              fill: true,
            });
            sfx.play('sweep');
          } else if (ev.proc === 'burnSpread') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 1.6,
              age: 0,
              duration: 0.32,
              color: C.amber,
              width: 3,
              fill: false,
            });
          } else if (ev.proc === 'bellRing') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 3.6,
              age: 0,
              duration: 0.62,
              color: C.brassLight,
              width: 6,
              fill: true,
            });
            this.spawnImpactDebris(ev.pos, 2.4, [C.brassLight, C.amberPale, C.steel]);
            this.shake(240, 0.014);
            sfx.play('impact');
          } else if (ev.proc === 'markEcho') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 1.8,
              age: 0,
              duration: 0.36,
              color: C.teal,
              width: 3.4,
              fill: true,
            });
          } else if (ev.proc === 'poisonBurst') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 2.2,
              age: 0,
              duration: 0.42,
              color: C.poison,
              width: 3,
              fill: true,
            });
            this.spawnImpactDebris(ev.pos, 1.2, [C.poison, C.poisonDeep, C.thorn]);
          } else if (ev.proc === 'wardBurst') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 2.4,
              age: 0,
              duration: 0.44,
              color: C.ember,
              width: 5,
              fill: true,
            });
            this.spawnImpactDebris(ev.pos, 1.6, [C.ember, C.amberBright, C.frost, C.smoke]);
            this.shake(160, 0.009);
            sfx.play('impact');
          } else if (ev.proc === 'rebirth') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 1.5,
              age: 0,
              duration: 0.55,
              color: C.ember,
              width: 6,
              fill: true,
            });
            this.spawnHealMotes(ev.pos, 12, C.ember);
            sfx.play('guard');
          } else if (ev.proc === 'smokeBurst') {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: 2.4,
              age: 0,
              duration: 0.36,
              color: C.smoke,
              width: 3.6,
              fill: true,
            });
          }
          break;
        }
        case 'impact': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 1.06,
            age: 0,
            duration: 0.56,
            color: C.amberBright,
            width: 8,
            fill: true,
          });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 0.8,
            age: 0,
            duration: 0.4,
            color: C.amberPale,
            width: 3.5,
            fill: false,
          });
          this.spawnImpactDebris(ev.pos, ev.radius);
          // D-19: heavy impact shockwave + ground slam from the VFX atlas.
          this.spawnVfxFrame('goldShockwave', ev.pos, {
            display: Math.max(150, ev.radius * 132),
            duration: 0.55,
            yOffset: 2,
          });
          this.spawnVfxFrame('groundSlam', ev.pos, {
            display: Math.max(130, ev.radius * 112),
            duration: 0.46,
            yOffset: 2,
            alpha: 0.85,
          });
          this.shake(260, 0.017);
          this.hitStop = Math.max(this.hitStop, 0.07);
          sfx.play('impact');
          break;
        }
        case 'loot-pickup': {
          const locale = getUiState().settings.locale;
          const t = makeT(locale);
          if (ev.lootKind === 'gold') {
            addGoldAction(ev.gold ?? 0);
            sfx.play('coin');
          } else if (ev.lootKind === 'material' && ev.material) {
            addMaterialAction(ev.material, ev.amount ?? 0);
            sfx.play('pickup');
          } else if (ev.lootKind === 'item' && ev.item) {
            if (pickupItemAction(ev.item)) {
              if (ev.item.legendaryId) codexDiscoverAction('legendaries', ev.item.legendaryId);
              pushToast(
                'toast.itemPickup',
                { rarity: rarityLabel(t, ev.item.rarity), name: itemName(t, ev.item) },
                ev.item.rarity === 'common' ? 'info' : 'loot',
              );
              this.fx.push({
                kind: 'ring',
                pos: { ...ev.pos },
                radius: ev.item.rarity === 'legendary' ? 1.7 : 1.0,
                age: 0,
                duration: 0.46,
                color: ev.item.rarity === 'legendary' ? C.amberBright : C.amberPale,
                width: 3,
                fill: false,
              });
              // D-19: loot sparkle scaled by rarity (gold flare for legendary/set, dust for the rest).
              if (ev.item.rarity === 'legendary' || ev.item.rarity === 'set') {
                this.spawnVfxFrame('goldFlare', ev.pos, { display: 124, duration: 0.52, yOffset: -22 });
              } else if (ev.item.rarity === 'rare') {
                this.spawnVfxFrame('lootDust', ev.pos, { display: 92, duration: 0.42, yOffset: -6 });
              } else {
                this.spawnVfxFrame('lootDust', ev.pos, { display: 64, duration: 0.32, yOffset: -4, alpha: 0.75 });
              }
              // D-26: legendary / set pickups get a dedicated chime + shockwave.
              if (ev.item.rarity === 'legendary') {
                sfx.play('lootLegendary');
                this.spawnVfxFrame('goldShockwave', ev.pos, { display: 150, duration: 0.55, yOffset: 4 });
              } else if (ev.item.rarity === 'set') {
                sfx.play('lootSet');
                this.spawnVfxFrame('goldShockwave', ev.pos, { display: 136, duration: 0.52, yOffset: 4 });
              } else {
                sfx.play('pickup');
              }
            }
          }
          forceHud = true;
          break;
        }
        case 'loot-full': {
          pushToast('toast.inventoryFull', undefined, 'warn');
          sfx.play('deny');
          break;
        }
        case 'chest-open': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 1.5,
            age: 0,
            duration: 0.5,
            color: C.brassLight,
            width: 4,
            fill: true,
          });
          this.spawnHealMotes(ev.pos, 8, C.amberBright);
          this.spawnVfxFrame('lootDust', ev.pos, { display: 128, duration: 0.55, yOffset: -4 });
          this.spawnVfxFrame('goldFlare', ev.pos, { display: 112, duration: 0.55, yOffset: -26, alpha: 0.9 });
          sfx.play('guard');
          questEventAction('chest');
          break;
        }
        case 'dodge': {
          this.fx.push({
            kind: 'streak',
            from: { ...ev.pos },
            dir: { ...ev.dir },
            distance: PLAYER.dodge.distance,
            age: 0,
            duration: 0.28,
            color: C.amberPale,
          });
          // D-26: additive wind streak burst under the dash.
          this.spawnVfxFrame('dodgeTrail', ev.pos, { display: 148, duration: 0.34, yOffset: 0, alpha: 0.85 });
          sfx.play('dodge');
          break;
        }
        case 'potion': {
          const iso = isoProject(this.sim.player.pos.x, this.sim.player.pos.y);
          if (ev.amount > 0) this.addFloater(iso.x, iso.y - 88, `+${ev.amount}`, '#a8e6a3', 22);
          this.spawnHealMotes(this.sim.player.pos, 8, C.heal);
          // D-19/D-20: gold-green healing ring + radiant holy burst at the hero's feet.
          this.spawnVfxFrame('healRing', this.sim.player.pos, { display: 120, duration: 0.6, yOffset: 2, alpha: 0.9 });
          this.spawnVfxFrame('holyBurst', this.sim.player.pos, { display: 150, duration: 0.62, yOffset: -12, alpha: 0.88 });
          sfx.play('potion');
          forceHud = true;
          break;
        }
        case 'guard': {
          this.fx.push({
            kind: 'ring',
            pos: { ...this.sim.player.pos },
            radius: 0.95,
            age: 0,
            duration: 0.3,
            color: C.amberBright,
            width: 2.5,
            fill: false,
          });
          // D-26: golden aegis rune flash on guard.
          this.spawnVfxFrame('guardAegis', this.sim.player.pos, { display: 132, duration: 0.42, yOffset: 2, alpha: 0.9 });
          sfx.play('guard');
          break;
        }
        case 'spawn': {
          this.fx.push({ kind: 'spawn', pos: { ...ev.pos }, age: 0, duration: Math.max(0.35, ev.delay + 0.2) });
          break;
        }
        case 'wave-start': {
          if (isChapterZoneId(this.sim.zoneId) || this.sim.zoneId === 'rift') {
            pushBanner('banner.chapterWave', { wave: ev.wave, total: Math.max(1, this.sim.chapterWavesTotal) });
          } else {
            pushBanner('banner.wave', { wave: ev.wave });
          }
          sfx.play('waveStart');
          forceHud = true;
          break;
        }
        case 'wave-clear': {
          if (this.sim.zoneId === 'rift') {
            pushBanner('banner.riftWaveClear', { wave: ev.wave });
          } else if (!isChapterZoneId(this.sim.zoneId)) {
            recordBestWave(ev.wave, this.sim.build.classId);
            pushBanner('banner.waveClear', { wave: ev.wave });
          }
          questEventAction('wave');
          sfx.play('waveClear');
          forceHud = true;
          break;
        }
        // D-19 / D-25: proving-ground trial mutator gained after every 5th cleared wave (rare trials possible).
        case 'proving-trial': {
          const tt = makeT(getUiState().settings.locale);
          const rare = ev.rare === true || isRareProvingTrial(ev.trial);
          pushBanner(rare ? 'banner.provingRareTrial' : 'banner.provingTrial', {
            trial: tt(PROVING_TRIALS[ev.trial].nameKey),
          });
          if (rare) sfx.play('eliteSurge');
          forceHud = true;
          break;
        }
        // D-19 / D-25: proving-ground milestone cache after every 10th cleared wave (legendary every 20th, greater every 25th).
        case 'proving-milestone': {
          pushBanner(
            ev.greater
              ? 'banner.provingMilestoneGreater'
              : ev.legendary
                ? 'banner.provingMilestoneLegendary'
                : 'banner.provingMilestone',
            { wave: ev.wave },
          );
          sfx.play('questComplete');
          forceHud = true;
          break;
        }
        case 'enemy-strike': {
          if (
            ev.kind === 'knightSlam' ||
            ev.kind === 'archivistSlam' ||
            ev.kind === 'anvilSlam' ||
            ev.kind === 'eclipseSlam'
          ) {
            this.fx.push({
              kind: 'ring',
              pos: { ...ev.pos },
              radius: ev.radius * 1.04,
              age: 0,
              duration: 0.45,
              color: C.danger,
              width: 5.5,
              fill: true,
            });
            this.spawnImpactDebris(ev.pos, ev.radius * 0.72, [C.danger, 0x6b3f3c, C.stoneLight, C.slatePale]);
            this.spawnVfxFrame('groundSlam', ev.pos, {
              display: Math.max(110, ev.radius * 116),
              duration: 0.44,
              yOffset: 2,
              alpha: 0.85,
            });
            this.shake(170, 0.01);
            sfx.play('enemySlam');
          } else {
            this.fx.push({
              kind: 'enemySlash',
              pos: { ...ev.pos },
              facing: { ...ev.facing },
              radius: ev.radius,
              arcRad: ev.arcRad,
              age: 0,
              duration: 0.24,
            });
            this.shake(70, 0.003);
            if (ev.kind === 'briarSlash') sfx.play('briarhoundBite');
            else if (ev.kind === 'shrikeCry') sfx.play('shrikeCry');
            else sfx.play('enemySwing');
          }
          break;
        }
        case 'notice': {
          const t = makeT(getUiState().settings.locale);
          pushToast(NOTICE_KEYS[ev.reason], { resource: t(this.sim.kit.resource.nameKey) });
          sfx.play('deny');
          break;
        }
        // ------------------------------------------------------------ P2D FX
        case 'projectile-burst': {
          const tone = TONE_COLORS[ev.tone] ?? TONE_COLORS.bolt!;
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.projectile === 'venomFlask' ? 1.1 : 0.42,
            age: 0,
            duration: 0.2,
            color: tone.edge,
            width: 2.2,
            fill: false,
          });
          this.spawnToneMotes(ev.pos, { x: 1, y: 0 }, 4, [tone.core, tone.edge]);
          // D-6: projectile impact sounds — venom flask shatters, arrows thud (ember bolts use `hit`).
          if (ev.projectile === 'venomFlask') sfx.play('venomFlask');
          else if (ev.tone !== 'ember') sfx.play('arrowHit', { gain: 0.85 });
          break;
        }
        case 'mark-apply': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 0.85,
            age: 0,
            duration: 0.34,
            color: C.teal,
            width: 2.6,
            fill: false,
          });
          break;
        }
        case 'mark-burst': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 1.05,
            age: 0,
            duration: 0.4,
            color: C.tealPale,
            width: 5,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.6, [C.teal, C.tealPale, C.brassLight, C.white]);
          this.spawnVfxFrame('violetBurst', ev.pos, {
            display: Math.max(90, ev.radius * 125),
            duration: 0.42,
            yOffset: -6,
          });
          this.shake(140, 0.008);
          sfx.play('detonate');
          break;
        }
        case 'venom-cloud': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius,
            age: 0,
            duration: 0.42,
            color: C.poison,
            width: 3.2,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.6, [C.poison, C.poisonDeep, C.thorn, C.teal]);
          this.spawnVfxFrame('acidSplash', ev.pos, {
            display: Math.max(100, ev.radius * 125),
            duration: 0.46,
            yOffset: 2,
          });
          sfx.play('impact');
          break;
        }
        case 'smoke-cloud': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius,
            age: 0,
            duration: 0.5,
            color: C.smoke,
            width: 4,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.7, [C.smoke, C.steelDark, C.tealDeep, C.slatePale]);
          break;
        }
        case 'stealth-break': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius,
            age: 0,
            duration: 0.34,
            color: C.tealPale,
            width: 3,
            fill: false,
          });
          if (ev.stun > 0) {
            this.spawnImpactDebris(ev.pos, ev.radius * 0.6, [C.smoke, C.teal, C.tealPale]);
            this.shake(120, 0.006);
          }
          break;
        }
        case 'frost-nova': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 1.03,
            age: 0,
            duration: 0.46,
            color: C.frost,
            width: 5.5,
            fill: true,
          });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 0.7,
            age: 0,
            duration: 0.34,
            color: C.frostPale,
            width: 2.6,
            fill: false,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.7, [C.frost, C.frostPale, C.frostDeep, C.white]);
          this.spawnVfxFrame('frostRing', ev.pos, {
            display: Math.max(130, ev.radius * 132),
            duration: 0.5,
            yOffset: 2,
          });
          this.shake(130, 0.007);
          // frostNova SFX plays on the cast event; no second sweep here.
          break;
        }
        case 'kindle-burst': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * 1.04,
            age: 0,
            duration: 0.4,
            color: C.ember,
            width: 5.5,
            fill: ev.targets > 0,
          });
          if (ev.targets > 0) {
            this.spawnImpactDebris(ev.pos, ev.radius * 0.65, [C.ember, C.amberBright, C.amberDeep, C.frostPale]);
            this.spawnArcEmbers(ev.pos, { x: 1, y: 0 }, ev.radius, Math.PI * 2, 12 + ev.targets * 4);
            this.shake(150, 0.008);
            sfx.play('detonate');
          }
          break;
        }
        case 'ward-gain': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 1.25,
            age: 0,
            duration: 0.42,
            color: C.frost,
            width: 4,
            fill: true,
          });
          this.spawnHealMotes(ev.pos, 8, C.frostPale);
          // wardGain SFX plays on the cast event.
          forceHud = true;
          break;
        }
        case 'ward-end': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.burst ? ev.radius * 1.04 : 1.2,
            age: 0,
            duration: ev.burst ? 0.46 : 0.28,
            color: ev.burst ? C.ember : C.frost,
            width: ev.burst ? 5.5 : 2.6,
            fill: ev.burst,
          });
          if (ev.burst) {
            this.spawnImpactDebris(ev.pos, ev.radius * 0.65, [C.ember, C.amberPale, C.frost, C.smoke]);
            this.shake(160, 0.009);
            sfx.play('impact');
          }
          forceHud = true;
          break;
        }
        case 'meteor-sigil': {
          // meteorWarn SFX plays on the cast event.
          break;
        }
        case 'rift-open': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius,
            age: 0,
            duration: 0.55,
            color: C.violet,
            width: 4.5,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.5, [C.violet, C.violetPale, C.gloam, C.ember]);
          // D-26: additive gloam vortex swirl scaled to the rift radius.
          this.spawnVfxFrame('gloamVortex', ev.pos, {
            display: Math.max(120, Math.round(ev.radius * 96)),
            duration: 0.6,
            yOffset: 0,
            alpha: 0.85,
          });
          // gloamRift SFX plays on the cast event.
          break;
        }
        case 'volley-wave': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * (0.84 + 0.04 * ev.wave),
            age: 0,
            duration: 0.32,
            color: C.teal,
            width: 3.2,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.6, [C.teal, C.tealPale, C.steel, C.moss]);
          this.shake(70, 0.004);
          sfx.play('hitHeavy');
          break;
        }
        // ------------------------------------------------------------ D-5 chapter & boss
        case 'meteor-impact': {
          // D-19/D-20: falling meteor trail + ground slam dust burst + flame ring.
          this.spawnVfxFrame('meteorTrail', ev.pos, {
            display: Math.max(220, ev.radius * 128),
            duration: 0.55,
            yOffset: -76,
            alpha: 0.9,
            grow: 1.05,
          });
          this.spawnVfxFrame('groundSlam', ev.pos, {
            display: Math.max(150, ev.radius * 118),
            duration: 0.5,
            yOffset: 2,
          });
          this.spawnVfxFrame('fireRing', ev.pos, {
            display: Math.max(170, ev.radius * 138),
            duration: 0.58,
            yOffset: 2,
          });
          sfx.play('meteorImpact');
          this.shake(260, 0.016);
          break;
        }
        case 'zone-clear': {
          const locale = getUiState().settings.locale;
          const t = makeT(locale);
          const zoneName = isChapterZoneId(ev.zone) ? t(CHAPTER_ZONES[ev.zone].nameKey) : ev.zone;
          pushBanner('banner.zoneClear', { name: zoneName });
          forceHud = true;
          const nextZone = ev.next as ZoneId | null;
          if (nextZone) {
            // Let the zone-clear banner breathe (1.7 s wall-clock, independent of Phaser's rAF clock),
            // then advance to the next chapter zone; the next GameScene frame rebuilds the sim.
            window.setTimeout(() => {
              const cur = getUiState();
              if (cur.phase === 'playing' && cur.zoneId === ev.zone) setZoneAction(nextZone);
            }, 1700);
          }
          break;
        }
        case 'boss-spawn': {
          // D-20: boss intro subtitle + localized TTS one-liner (when the boss first appears).
          // D-22 (A2): 2 s letterboxed intro card with portrait, title and quote.
          pushSubtitleAction(`boss.${ev.boss}.intro` as LocaleKey);
          pushBossCardAction('intro', ev.boss);
          voiceOver.play(bossVoiceFile(ev.boss, settings.locale));
          forceHud = true;
          break;
        }
        case 'boss-telegraph': {
          const def = BOSSES[ev.boss];
          const keys = def.subtitleKeys;
          const subtitleKey: LocaleKey =
            ev.attack === 'slam'
              ? keys.slam
              : ev.attack === 'volley'
                ? keys.volley
                : ev.attack === 'nova'
                  ? keys.nova
                  : keys.hazard;
          pushSubtitleAction(subtitleKey);
          if (ev.attack === 'toll') {
            if (this.visualTime - this.lastBossStrikeAt > 0.35) {
              this.lastBossStrikeAt = this.visualTime;
              sfx.play('bellToll', { gain: 0.55 });
            }
          } else if (ev.attack === 'tide' || ev.attack === 'forge' || ev.attack === 'eclipse') {
            if (this.visualTime - this.lastBossStrikeAt > 0.3) {
              this.lastBossStrikeAt = this.visualTime;
              sfx.play('bellWarning', { gain: 0.7 });
            }
          } else if (this.visualTime - this.lastSubtitleAt > 0.25) {
            this.lastSubtitleAt = this.visualTime;
            sfx.play('bellWarning');
          }
          forceHud = true;
          break;
        }
        case 'boss-phase': {
          const def = BOSSES[ev.boss];
          const palette = this.bossFxPalette(def.id);
          sfx.play('bossPhase');
          // D-22 (A2): 0.38 s slow motion + phase card alongside the shockwave / subtitle.
          this.slowMoTimer = Math.max(this.slowMoTimer, 0.38);
          pushBossCardAction('phase', ev.boss, ev.phase);
          if (ev.phase === 3) {
            // D-26: phase III spoken line + longer subtitle, ducking music while it plays.
            pushSubtitleAction(`boss.${ev.boss}.phase3` as LocaleKey, undefined, 4800);
            voiceOver.play(bossPhase3VoiceFile(ev.boss, settings.locale));
          } else {
            pushSubtitleAction(def.subtitleKeys.phase2);
          }
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 3.2,
            age: 0,
            duration: 0.62,
            color: palette.ring,
            width: 6,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, 2.4, palette.debris);
          this.shake(280, 0.016);
          this.lastBossStrikeAt = this.visualTime;
          forceHud = true;
          break;
        }
        case 'boss-strike': {
          const isToll = ev.attack === 'toll';
          const isTide = ev.attack === 'tide';
          const isForge = ev.attack === 'forge';
          const isEclipse = ev.attack === 'eclipse';
          const isHazardStrike = isToll || isTide || isForge || isEclipse;
          const color = isToll
            ? C.frost
            : isTide
              ? C.teal
              : isForge
                ? C.amberBright
                : isEclipse
                  ? 0xd0c0ff
                  : ev.attack === 'nova'
                    ? C.violetPale
                    : C.danger;
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius * (isHazardStrike ? 1.0 : 1.05),
            age: 0,
            duration: isHazardStrike ? 0.42 : 0.5,
            color,
            width: isHazardStrike ? 4 : 6,
            fill: true,
          });
          this.spawnImpactDebris(
            ev.pos,
            ev.radius * (isHazardStrike ? 0.45 : 0.62),
            isToll
              ? [C.frost, C.frostPale, C.brassLight]
              : isTide
                ? [C.teal, C.tealPale, C.frost]
                : isForge
                  ? [C.amberBright, C.amberDeep, 0xffe08a, C.stoneLight]
                  : isEclipse
                    ? [0xb59cff, 0x7a5cff, C.frost, 0xd9c8ff]
                    : [C.danger, 0x6b3f3c, C.stoneLight, C.amberPale],
          );
          // D-19: element-matched VFX atlas burst for each boss strike.
          {
            const vfxDisplay = Math.max(150, ev.radius * 124);
            if (isToll) this.spawnVfxFrame('frostRing', ev.pos, { display: vfxDisplay, duration: 0.5, yOffset: 2 });
            else if (isTide) this.spawnVfxFrame('acidSplash', ev.pos, { display: vfxDisplay, duration: 0.5, yOffset: 2 });
            else if (isForge) this.spawnVfxFrame('fireRing', ev.pos, { display: vfxDisplay, duration: 0.52, yOffset: 2 });
            else if (isEclipse) {
              this.spawnVfxFrame('violetBurst', ev.pos, { display: vfxDisplay, duration: 0.5, yOffset: -4 });
              this.spawnVfxFrame('lightningStrike', ev.pos, {
                display: Math.max(200, ev.radius * 140),
                duration: 0.42,
                yOffset: -48,
                alpha: 0.92,
              });
            } else this.spawnVfxFrame('goldShockwave', ev.pos, { display: vfxDisplay, duration: 0.55, yOffset: 2 });
          }
          if (!isHazardStrike) {
            const strong = ev.attack === 'nova' || ev.attack === 'slam';
            this.shake(strong ? 240 : 120, strong ? 0.016 : 0.008);
            if (strong) this.hitStop = Math.max(this.hitStop, 0.05);
          }
          if (this.visualTime - this.lastBossStrikeAt > 0.12) {
            this.lastBossStrikeAt = this.visualTime;
            if (isToll) sfx.play('bellToll', { gain: 0.8 });
            else sfx.play('bossSlam', { gain: ev.attack === 'volley' || isTide || isForge || isEclipse ? 0.85 : 1 });
          }
          break;
        }
        case 'boss-defeated': {
          const def = BOSSES[ev.boss];
          const palette = this.bossFxPalette(def.id);
          // D-22 (A2): boss defeat slow motion (0.55 s) + defeat card + wider shockwave.
          this.slowMoTimer = Math.max(this.slowMoTimer, 0.55);
          pushBossCardAction('death', ev.boss);
          if (def.id === 'bellwarden') sfx.play('bellToll');
          else sfx.play('bossSlam', { gain: 1 });
          questEventAction('bossKill', ev.boss);
          completeChapterAction(def.chapterId);
          unlockAchievementAction('bellBreaker');
          pushBanner(CHAPTER_DEFS[def.chapterId].bannerKey);
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 4.5,
            age: 0,
            duration: 0.9,
            color: palette.ring,
            width: 7,
            fill: true,
          });
          this.spawnVfxFrame('goldFlare', ev.pos, { display: 280, duration: 0.9, yOffset: -24 });
          this.spawnVfxFrame('arcaneRing', ev.pos, { display: 320, duration: 0.9, yOffset: 4 });
          this.spawnVfxFrame('holyBurst', ev.pos, { display: 300, duration: 0.85, yOffset: -12, alpha: 0.85 });
          this.spawnVfxFrame('goldShockwave', ev.pos, { display: 420, duration: 0.95, yOffset: 4 });
          this.shake(420, 0.02);
          forceHud = true;
          break;
        }
        // ---- D-25 (D): Rift 2.0 stability / deepen choice & oath extraction ----
        case 'rift-choice': {
          presentRiftChoiceAction({ wave: ev.wave, total: ev.total, depth: ev.depth });
          sfx.play('uiOpen');
          forceHud = true;
          break;
        }
        case 'rift-deepen': {
          pushToast('toast.riftDeepen', { depth: ev.depth }, 'warn');
          sfx.play('portal');
          this.fx.push({
            kind: 'ring',
            pos: { ...this.sim.player.pos },
            radius: 1.9,
            age: 0,
            duration: 0.6,
            color: 0xb59cff,
            width: 4,
            fill: true,
          });
          this.shake(180, 0.008);
          forceHud = true;
          break;
        }
        case 'rift-extracted': {
          completeRiftAction({ extracted: true, depth: ev.depth });
          pushBanner('banner.riftExtract', { depth: ev.depth });
          sfx.play('portal');
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 3.2,
            age: 0,
            duration: 0.8,
            color: 0xffd27a,
            width: 6,
            fill: true,
          });
          this.spawnVfxFrame('goldFlare', ev.pos, { display: 230, duration: 0.8, yOffset: -24 });
          this.spawnVfxFrame('arcaneRing', ev.pos, { display: 280, duration: 0.8, yOffset: 4 });
          this.shake(300, 0.014);
          forceHud = true;
          break;
        }
        case 'rift-cleared': {
          // D-10: the echo boss fell — settle the rift run (rewards + summary dialog) instead of a chapter clear.
          const def = BOSSES[ev.boss];
          const palette = this.bossFxPalette(def.id);
          this.slowMoTimer = Math.max(this.slowMoTimer, 0.55);
          pushBossCardAction('death', ev.boss);
          if (def.id === 'bellwarden') sfx.play('bellToll');
          else sfx.play('bossSlam', { gain: 1 });
          completeRiftAction();
          pushBanner('banner.riftClear', { tier: ev.tier });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 4.5,
            age: 0,
            duration: 0.9,
            color: palette.ring,
            width: 7,
            fill: true,
          });
          this.spawnVfxFrame('goldFlare', ev.pos, { display: 280, duration: 0.9, yOffset: -24 });
          this.spawnVfxFrame('arcaneRing', ev.pos, { display: 320, duration: 0.9, yOffset: 4 });
          this.spawnVfxFrame('goldShockwave', ev.pos, { display: 420, duration: 0.95, yOffset: 4 });
          this.shake(420, 0.02);
          forceHud = true;
          break;
        }
        // ---- D-22 (A1): elite monsters & affix casts ----
        case 'elite-spawn': {
          const tt = makeT(getUiState().settings.locale);
          const affixName = tt(ELITE_AFFIXES[ev.affix].nameKey);
          pushToast('banner.eliteSpawn', { name: `${tt('elite.prefix')} · ${affixName}` }, 'warn');
          sfx.play('eliteSpawn');
          this.spawnVfxFrame('eliteAura', ev.pos, { display: 210, duration: 1.1, yOffset: 2, alpha: 0.9 });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 1.5,
            age: 0,
            duration: 0.52,
            color: ELITE_AFFIXES[ev.affix].color,
            width: 3.2,
            fill: true,
          });
          forceHud = true;
          break;
        }
        case 'elite-cast': {
          const color = ELITE_AFFIXES[ev.affix].color;
          sfx.play('eliteSurge', { gain: 0.8 });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.affix === 'summon' ? 1.35 : 1.05,
            age: 0,
            duration: 0.42,
            color,
            width: 2.4,
            fill: true,
          });
          if (ev.affix === 'frenzy') {
            this.spawnVfxFrame('fireRing', ev.pos, { display: 150, duration: 0.5, yOffset: -18, alpha: 0.9 });
          } else if (ev.affix === 'summon') {
            this.spawnVfxFrame('violetBurst', ev.pos, { display: 150, duration: 0.52, yOffset: -10, alpha: 0.9 });
          } else if (ev.affix === 'thorns') {
            this.spawnVfxFrame('violetBurst', ev.pos, { display: 96, duration: 0.35, yOffset: -12, alpha: 0.75 });
          } else if (ev.affix === 'wardOrbit') {
            this.spawnVfxFrame('frostRing', ev.pos, { display: 110, duration: 0.4, yOffset: -6, alpha: 0.8 });
          }
          break;
        }
        case 'elite-burst': {
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: ev.radius,
            age: 0,
            duration: 0.5,
            color: 0xffb347,
            width: 5,
            fill: true,
          });
          this.spawnImpactDebris(ev.pos, ev.radius * 0.7, [C.amberBright, C.amberDeep, 0xffe08a, C.stoneLight]);
          this.spawnVfxFrame('fireRing', ev.pos, { display: Math.max(190, ev.radius * 120), duration: 0.55, yOffset: 2 });
          this.spawnVfxFrame('fireSmoke', ev.pos, { display: 200, duration: 0.6, yOffset: -12, alpha: 0.9 });
          this.shake(250, 0.016);
          sfx.play('enemySlam');
          break;
        }
        case 'elite-pool': {
          this.spawnVfxFrame('violetBurst', ev.pos, { display: Math.max(130, ev.radius * 100), duration: 0.55, yOffset: 2, alpha: 0.85 });
          sfx.play('eliteSurge', { gain: 0.6 });
          break;
        }
        // ---- D-22 (A3): Ember Streak milestones ----
        case 'ember-streak': {
          forceHud = true;
          if (ev.streak >= 15) unlockAchievementAction('emberChain');
          if (ev.reward === 'heal') {
            pushBanner('banner.emberStreak', { n: ev.streak });
            pushToast('toast.emberStreakHeal', { n: ev.streak, amount: ev.amount ?? 0 }, 'loot');
            sfx.play('guard', { gain: 0.9 });
            this.spawnVfxFrame('healRing', this.sim.player.pos, { display: 150, duration: 0.6, yOffset: 2, alpha: 0.9 });
          } else if (ev.reward === 'resource') {
            pushBanner('banner.emberStreak', { n: ev.streak });
            pushToast('toast.emberStreakResource', { n: ev.streak, amount: ev.amount ?? 0 }, 'loot');
            sfx.play('pickup', { gain: 0.9 });
          } else if (ev.reward === 'gold') {
            pushBanner('banner.emberStreak', { n: ev.streak });
            pushToast('toast.emberStreakGold', { n: ev.streak, amount: ev.amount ?? 0 }, 'loot');
            sfx.play('coin');
          } else if (ev.streak >= 2) {
            const iso = isoProject(this.sim.player.pos.x, this.sim.player.pos.y);
            this.addFloater(
              iso.x + this.fxRng.range(-6, 6),
              iso.y - 104,
              `×${ev.streak}`,
              ev.streak >= 10 ? '#ffb347' : '#ffd58a',
              16 + Math.min(8, ev.streak),
            );
          }
          break;
        }
        // ---- D-24 (C): exploration interactables ----
        case 'shrine-bless': {
          pushToast('toast.shrineBless', {}, 'loot');
          sfx.play('guard');
          this.spawnVfxFrame('holyBurst', ev.pos, { display: 190, duration: 0.75, yOffset: -14, alpha: 0.9 });
          this.spawnVfxFrame('healRing', ev.pos, { display: 150, duration: 0.65, yOffset: 2, alpha: 0.9 });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 1.6,
            age: 0,
            duration: 0.6,
            color: C.amberBright,
            width: 3,
            fill: true,
          });
          questEventAction('shrine');
          forceHud = true;
          break;
        }
        case 'spring-heal': {
          pushToast('toast.springHeal', { amount: ev.amount }, 'loot');
          sfx.play('potion');
          this.spawnVfxFrame('healRing', ev.pos, { display: 170, duration: 0.7, yOffset: 2, alpha: 0.9 });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 1.3,
            age: 0,
            duration: 0.55,
            color: C.teal,
            width: 2.6,
            fill: true,
          });
          questEventAction('spring');
          forceHud = true;
          break;
        }
        case 'cursed-chest': {
          pushToast('toast.cursedChest', { amount: ev.hpCost }, 'warn');
          pulseHurt();
          this.shake(160, 0.008);
          sfx.play('impact');
          sfx.play('coin');
          this.spawnVfxFrame('violetBurst', ev.pos, { display: 210, duration: 0.65, yOffset: -8, alpha: 0.9 });
          this.spawnVfxFrame('goldFlare', ev.pos, { display: 170, duration: 0.65, yOffset: -24 });
          this.fx.push({
            kind: 'ring',
            pos: { ...ev.pos },
            radius: 1.7,
            age: 0,
            duration: 0.58,
            color: 0xb59cff,
            width: 3.6,
            fill: true,
          });
          questEventAction('cursedChest');
          forceHud = true;
          break;
        }
        case 'breakable-break': {
          pushToast('toast.breakable', {}, 'info');
          sfx.play('pickup');
          this.spawnImpactDebris(ev.pos, 0.45, [C.amberBright, C.amberDeep, C.stoneLight, C.slatePale]);
          this.spawnVfxFrame('lootDust', ev.pos, { display: 120, duration: 0.5, yOffset: -4, alpha: 0.9 });
          questEventAction('breakable');
          forceHud = true;
          break;
        }
        default:
          break;
      }
    }

    if (forceHud) {
      this.publishHud(true);
    }
  }

  private onEnemyHitFx(
    ev: Extract<SimEvent, { type: 'hit-enemy' }>,
    settings: Settings,
  ): void {
    const iso = isoProject(ev.pos.x, ev.pos.y);
    const lift =
      ev.enemyKind === 'archivist' || ev.enemyKind === 'furnaceKnight' || ev.enemyKind === 'eclipseAcolyte'
        ? 138
        : ev.enemyKind === 'knight' || ev.enemyKind === 'hollowSentinel'
          ? 128
          : 82;
    let color = '#ffd58a';
    let size = 20;
    switch (ev.kind) {
      case 'burn':
        color = '#ffb160';
        size = 15;
        break;
      case 'rivingArc':
        color = '#ffd27a';
        size = 22;
        break;
      case 'oathfireBrand':
        color = '#d8b8ff';
        size = 16;
        break;
      case 'cinderSweep':
      case 'thorns':
        color = '#ffb160';
        size = ev.kind === 'thorns' ? 15 : 22;
        break;
      case 'unbrokenCounter':
        color = '#ffcf8a';
        size = 20;
        break;
      case 'gravebreaker':
        color = '#fff0c8';
        size = 28;
        break;
      case 'brandDetonate':
        color = '#ffe08a';
        size = 27;
        break;
      case 'talentNova':
        color = '#ffe4b0';
        size = 20;
        break;
      case 'piercingShot':
        color = '#b8f2e6';
        size = 24;
        break;
      case 'fanOfThorns':
        color = '#c8e39a';
        size = 18;
        break;
      case 'huntersMark':
        color = '#9fe8d8';
        size = 15;
        break;
      case 'venomFlask':
        color = '#b8f28a';
        size = 20;
        break;
      case 'riftVolley':
        color = '#b8f2e6';
        size = 20;
        break;
      case 'markExplode':
        color = '#d6fff6';
        size = 26;
        break;
      case 'poison':
        color = '#9be36a';
        size = 14;
        break;
      case 'kindle':
        color = '#ffb36b';
        size = 25;
        break;
      case 'frostveilNova':
        color = '#aee3ff';
        size = 21;
        break;
      case 'ashenWard':
        color = '#ffc98a';
        size = 15;
        break;
      case 'meteorSigil':
        color = '#fff0c8';
        size = 30;
        break;
      case 'gloamRift':
        color = '#d3b9ff';
        size = 17;
        break;
      default:
        break;
    }
    if (ev.heavy && ev.kind !== 'burn' && ev.kind !== 'brandDetonate' && !ev.crit) size += 2;
    if (ev.crit) {
      color = '#fff3c4';
      size += 4;
      // D-26: crit star burst + dedicated crit ping + tiny extra hit-stop.
      this.spawnVfxFrame('critStar', ev.pos, { display: 92, duration: 0.34, yOffset: -26, alpha: 0.95 });
      this.hitStop = Math.max(this.hitStop, 0.03);
      if (this.visualTime - this.lastCritSfxTime > 0.05) {
        this.lastCritSfxTime = this.visualTime;
        sfx.play('crit', { gain: 0.85 });
      }
    }
    const text = ev.crit ? `${ev.amount}!` : String(ev.amount);

    if (settings.damageNumbers) {
      this.addFloater(iso.x + this.fxRng.range(-13, 13), iso.y - lift + this.fxRng.range(-8, 6), text, color, size);
    }

    this.spawnHitSparks(ev.pos, ev.kind, ev.heavy);

    if (ev.kind === 'gravebreaker' || ev.kind === 'brandDetonate' || ev.kind === 'meteorSigil' || ev.kind === 'markExplode') {
      this.hitStop = Math.max(this.hitStop, 0.045);
      sfx.play('hitHeavy');
    } else if (
      ev.kind === 'rivingArc' ||
      ev.kind === 'bulwark' ||
      ev.kind === 'cinderSweep' ||
      ev.kind === 'piercingShot' ||
      ev.kind === 'riftVolley' ||
      ev.kind === 'kindle' ||
      ev.kind === 'venomFlask'
    ) {
      this.hitStop = Math.max(this.hitStop, 0.032);
      this.shake(90, 0.0035);
      // D-6: arrow hits use the dedicated arrowHit sample; melee / spell impacts keep hitHeavy.
      if (ev.kind === 'piercingShot') sfx.play('arrowHit');
      else sfx.play('hitHeavy');
    } else if (ev.kind === 'basic' || ev.kind === 'fanOfThorns' || ev.kind === 'frostveilNova') {
      this.hitStop = Math.max(this.hitStop, 0.024);
      this.shake(55, 0.002);
      if (ev.kind === 'fanOfThorns' || (ev.kind === 'basic' && this.sim.kit.id === 'gloamhunter')) sfx.play('arrowHit');
      else sfx.play('hit');
    } else if (ev.kind === 'unbrokenCounter' || ev.kind === 'talentNova' || ev.kind === 'huntersMark') {
      sfx.play('hit');
    } else if (
      ev.kind === 'burn' ||
      ev.kind === 'thorns' ||
      ev.kind === 'poison' ||
      ev.kind === 'ashenWard' ||
      ev.kind === 'gloamRift'
    ) {
      // DoT ticks can hit several enemies on the same frame; avoid stacking SFX.
      if (this.visualTime - this.lastBurnSfxTime > 0.09) {
        this.lastBurnSfxTime = this.visualTime;
        sfx.play('burnHit');
      }
    } else if (ev.kind === 'oathfireBrand') {
      sfx.play('hit');
    }
  }

  /** Per-boss FX palette used for phase rings, defeat bursts and impact debris. */
  private bossFxPalette(bossId: BossId): { ring: number; debris: number[] } {
    if (bossId === 'curator') return { ring: C.tealPale, debris: [C.teal, C.tealPale, C.frost, 0x8fb8e8] };
    if (bossId === 'regent') return { ring: C.amberPale, debris: [C.amberDeep, C.amberBright, C.amberPale, 0xfff0c8] };
    if (bossId === 'sovereign') return { ring: 0xd9c8ff, debris: [0x7a5cff, 0xb59cff, 0xd9c8ff, C.ember] };
    return { ring: C.violetPale, debris: [C.violet, C.violetPale, C.brassLight, C.ember] };
  }

  /** D-5: place / animate a boss phase portrait (640 px transparent PNG, origin 0.5/0.94). */
  private placeBossSprite(
    id: string,
    texKey: string,
    x: number,
    y: number,
    depth: number,
    e: EnemyState,
    time: number,
  ): void {
    let img = this.actorSprites.get(id);
    if (!img) {
      img = this.add.image(x, y, texKey);
      this.actorSprites.set(id, img);
    }
    if (img.texture.key !== texKey) img.setTexture(texKey);
    const display = 214;
    const src = this.textures.get(texKey).getSourceImage() as { width?: number } | undefined;
    const natural = Math.max(1, src?.width ?? 640);
    const bob = e.state === 'chase' ? Math.sin(time * 2.4) * 2.2 : Math.sin(time * 5.2) * 1.2;
    const windupShake =
      e.state === 'windup' ? Math.sin(time * 36) * 2.4 : e.state === 'recover' ? Math.sin(time * 26) * 1.2 : 0;
    img.setOrigin(0.5, 0.94).setScale(display / natural).setDepth(depth).setVisible(true).setAlpha(1);
    img.setPosition(x + windupShake, y + 10 + bob);
    if (e.hitFlash > 0) img.setTint(0xffe6d0).setTintMode(Phaser.TintModes.FILL);
    else if (e.frozenTimer > 0) img.setTint(0xa8dcff).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (e.state === 'stunned') img.setTint(0xc9b6ff).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (img.isTinted) img.clearTint();
  }

  /**
   * D-7: placeholder boss sprite for bosses without dedicated portraits (e.g. the Tidebound Curator).
   * Reuses a delivered actor atlas at boss scale with a phase-dependent multiply tint.
   */
  private placeBossAtlasSprite(
    id: string,
    def: ActorAtlasDef,
    frame: string,
    x: number,
    y: number,
    depth: number,
    e: EnemyState,
    time: number,
    baseTint: number,
  ): void {
    let img = this.actorSprites.get(id);
    if (!img) {
      img = this.add.image(x, y, def.key, frame);
      this.actorSprites.set(id, img);
    } else if (img.texture.key !== def.key) {
      img.setTexture(def.key, frame);
    } else if (img.frame.name !== frame) {
      img.setFrame(frame);
    }
    const display = 196;
    const bob = e.state === 'chase' ? Math.sin(time * 2.2) * 2.0 : Math.sin(time * 4.8) * 1.2;
    const windupShake = e.state === 'windup' ? Math.sin(time * 34) * 2.2 : 0;
    img.setOrigin(def.anchorX, def.anchorY).setScale(display / def.cell).setDepth(depth).setVisible(true).setAlpha(1);
    img.setPosition(x + windupShake, y + bob * 0.5);
    if (e.hitFlash > 0) img.setTint(0xfff0e0).setTintMode(Phaser.TintModes.FILL);
    else if (e.frozenTimer > 0) img.setTint(0xa8dcff).setTintMode(Phaser.TintModes.MULTIPLY);
    else if (e.state === 'stunned') img.setTint(0xc9b6ff).setTintMode(Phaser.TintModes.MULTIPLY);
    else img.setTint(baseTint).setTintMode(Phaser.TintModes.MULTIPLY);
  }

  private shake(durationMs: number, intensity: number): void {
    if (!getUiState().settings.screenShake) return;
    this.cameras.main.shake(durationMs, intensity, true);
  }

  // -------------------------------------------------------------------------
  // FX spawning
  // -------------------------------------------------------------------------

  private addFloater(x: number, y: number, text: string, color: string, fontSize: number): void {
    if (this.floaters.length > 48) {
      const oldest = this.floaters.shift();
      oldest?.obj.destroy();
    }
    const obj = this.add
      .text(x, y, text, {
        fontFamily: '"Georgia", "Times New Roman", serif',
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
        color,
        stroke: '#120c09',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(3000 + this.floaters.length);
    this.floaters.push({ obj, age: 0, life: 0.72, vx: this.fxRng.range(-14, 14) });
  }

  private addParticle(p: Particle): void {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push(p);
  }

  private spawnHitSparks(pos: Vec2, kind: HitKind, heavy: boolean): void {
    const palette: number[] = [];
    let count = 8;
    let speed = 2.6;

    switch (kind) {
      case 'basic':
        palette.push(C.amberPale, C.amberBright, C.steel);
        count = 8;
        break;
      case 'rivingArc':
      case 'cinderSweep':
        palette.push(C.amberBright, C.amberDeep, C.amberPale, 0xffe9b0);
        count = 13;
        speed = 3.2;
        break;
      case 'bulwark':
        palette.push(C.amberBright, C.steel, C.amberPale);
        count = 10;
        speed = 3.0;
        break;
      case 'gravebreaker':
      case 'brandDetonate':
        palette.push(C.amberPale, C.white, C.amberBright, C.amberDeep);
        count = 18;
        speed = 4.0;
        break;
      case 'oathfireBrand':
        palette.push(C.violetPale, C.violet, C.amberPale);
        count = 10;
        speed = 2.4;
        break;
      case 'unbrokenCounter':
        palette.push(C.amberDeep, C.amberBright, C.amberPale);
        count = 12;
        speed = 3.4;
        break;
      case 'talentNova':
        palette.push(C.amberBright, C.amberPale, C.brassLight);
        count = 10;
        speed = 3.0;
        break;
      case 'thorns':
      case 'burn':
        palette.push(C.amber, C.amberDeep, C.amberBright);
        count = 3;
        speed = 1.3;
        break;
      case 'piercingShot':
      case 'riftVolley':
        palette.push(C.tealPale, C.teal, C.tealDeep, C.white);
        count = 12;
        speed = 3.2;
        break;
      case 'fanOfThorns':
        palette.push(C.thorn, C.moss, C.teal, C.mossDark);
        count = 7;
        speed = 2.2;
        break;
      case 'huntersMark':
        palette.push(C.tealPale, C.teal, C.brassLight);
        count = 8;
        speed = 2.4;
        break;
      case 'venomFlask':
        palette.push(C.poison, C.poisonDeep, C.thorn, C.teal);
        count = 12;
        speed = 2.8;
        break;
      case 'markExplode':
        palette.push(C.tealPale, C.white, C.teal, C.brassLight);
        count = 16;
        speed = 3.8;
        break;
      case 'poison':
        palette.push(C.poison, C.poisonDeep, C.thorn);
        count = 3;
        speed = 1.2;
        break;
      case 'kindle':
        palette.push(C.ember, C.amberBright, C.amberDeep, C.frostPale);
        count = 15;
        speed = 3.6;
        break;
      case 'frostveilNova':
        palette.push(C.frost, C.frostPale, C.frostDeep, C.white);
        count = 10;
        speed = 2.6;
        break;
      case 'ashenWard':
        palette.push(C.ember, C.amber, C.smoke);
        count = 4;
        speed = 1.4;
        break;
      case 'meteorSigil':
        palette.push(C.amberPale, C.white, C.ember, C.amberDeep);
        count = 20;
        speed = 4.2;
        break;
      case 'gloamRift':
        palette.push(C.violetPale, C.violet, C.gloam);
        count = 4;
        speed = 1.4;
        break;
    }
    if (heavy && kind !== 'burn') count += 4;

    for (let i = 0; i < count; i += 1) {
      const angle = this.fxRng.range(0, Math.PI * 2);
      const sp = this.fxRng.range(speed * 0.35, speed);
      const life = this.fxRng.range(0.24, heavy ? 0.55 : 0.42);
      this.addParticle({
        x: pos.x + this.fxRng.range(-0.15, 0.15),
        y: pos.y + this.fxRng.range(-0.15, 0.15),
        z: this.fxRng.range(28, 52),
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp,
        vz: this.fxRng.range(60, heavy ? 250 : 170),
        life,
        maxLife: life,
        size: this.fxRng.range(1.8, heavy ? 4.4 : 3.4),
        color: this.fxRng.pick(palette),
        gravity: 420,
        drag: 2.4,
      });
    }
  }

  private spawnAshBurst(pos: Vec2, kind: EnemyKind): void {
    const palette = kind === 'knight' ? [C.violet, C.violetDark, C.slatePale, C.stoneLight, C.iron] : [C.violet, C.clothLight, C.violetDark, C.slate, C.bone];
    for (let i = 0; i < 16; i += 1) {
      const angle = this.fxRng.range(0, Math.PI * 2);
      const sp = this.fxRng.range(0.5, 2.0) * (kind === 'knight' ? 1.25 : 1);
      const life = this.fxRng.range(0.45, 0.95);
      this.addParticle({
        x: pos.x + this.fxRng.range(-0.2, 0.2),
        y: pos.y + this.fxRng.range(-0.2, 0.2),
        z: this.fxRng.range(8, kind === 'knight' ? 80 : 52),
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp,
        vz: this.fxRng.range(20, 95),
        life,
        maxLife: life,
        size: this.fxRng.range(2.2, kind === 'knight' ? 5.4 : 4.4),
        color: this.fxRng.pick(palette),
        gravity: 150,
        drag: 1.9,
      });
    }
    // A couple of dying embers.
    for (let i = 0; i < 4; i += 1) {
      const life = this.fxRng.range(0.5, 0.9);
      this.addParticle({
        x: pos.x + this.fxRng.range(-0.1, 0.1),
        y: pos.y + this.fxRng.range(-0.1, 0.1),
        z: this.fxRng.range(35, 70),
        vx: this.fxRng.range(-0.6, 0.6),
        vy: this.fxRng.range(-0.6, 0.6),
        vz: this.fxRng.range(50, 120),
        life,
        maxLife: life,
        size: this.fxRng.range(1.6, 2.8),
        color: this.fxRng.pick([C.amberBright, C.amber]),
        gravity: -30,
        drag: 1.2,
      });
    }
  }

  private spawnImpactDebris(pos: Vec2, radius: number, palette?: number[]): void {
    const colors = palette ?? [C.amberBright, C.amberDeep, C.amberPale, C.stoneLight, C.slatePale, C.steelDark];
    for (let i = 0; i < 24; i += 1) {
      const angle = this.fxRng.range(0, Math.PI * 2);
      const r = this.fxRng.range(0.15, radius * 0.55);
      const sp = this.fxRng.range(1.2, 4.4);
      const life = this.fxRng.range(0.35, 0.72);
      this.addParticle({
        x: pos.x + Math.cos(angle) * r,
        y: pos.y + Math.sin(angle) * r,
        z: this.fxRng.range(4, 22),
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp,
        vz: this.fxRng.range(85, 285),
        life,
        maxLife: life,
        size: this.fxRng.range(2.2, 5.2),
        color: this.fxRng.pick(colors),
        gravity: 520,
        drag: 1.6,
      });
    }
  }

  private spawnArcEmbers(
    pos: Vec2,
    facing: Vec2,
    radius: number,
    arcRad: number,
    count: number,
    palette: number[] = [C.amberBright, C.amberDeep, C.amberPale],
  ): void {
    const base = Math.atan2(facing.y, facing.x);
    for (let i = 0; i < count; i += 1) {
      const a = base + this.fxRng.range(-arcRad / 2, arcRad / 2);
      const r = this.fxRng.range(radius * 0.45, radius);
      const life = this.fxRng.range(0.28, 0.52);
      this.addParticle({
        x: pos.x + Math.cos(a) * r,
        y: pos.y + Math.sin(a) * r,
        z: this.fxRng.range(20, 52),
        vx: Math.cos(a) * this.fxRng.range(0.4, 1.5),
        vy: Math.sin(a) * this.fxRng.range(0.4, 1.5),
        vz: this.fxRng.range(35, 130),
        life,
        maxLife: life,
        size: this.fxRng.range(2, 4),
        color: this.fxRng.pick(palette),
        gravity: 260,
        drag: 1.8,
      });
    }
  }

  /** Small directional burst of class-coloured motes (muzzle sparks, burst rings). */
  private spawnToneMotes(pos: Vec2, dir: Vec2, count: number, palette: number[]): void {
    const base = Math.atan2(dir.y, dir.x);
    for (let i = 0; i < count; i += 1) {
      const a = base + this.fxRng.range(-0.9, 0.9);
      const life = this.fxRng.range(0.2, 0.4);
      this.addParticle({
        x: pos.x + this.fxRng.range(-0.1, 0.1),
        y: pos.y + this.fxRng.range(-0.1, 0.1),
        z: this.fxRng.range(22, 40),
        vx: Math.cos(a) * this.fxRng.range(0.8, 2.6),
        vy: Math.sin(a) * this.fxRng.range(0.8, 2.6),
        vz: this.fxRng.range(30, 110),
        life,
        maxLife: life,
        size: this.fxRng.range(1.6, 3.2),
        color: this.fxRng.pick(palette),
        gravity: 180,
        drag: 2.2,
      });
    }
  }

  private spawnHealMotes(pos: Vec2, count: number, color: number): void {
    for (let i = 0; i < count; i += 1) {
      const life = this.fxRng.range(0.5, 0.85);
      this.addParticle({
        x: pos.x + this.fxRng.range(-0.3, 0.3),
        y: pos.y + this.fxRng.range(-0.3, 0.3),
        z: this.fxRng.range(20, 70),
        vx: this.fxRng.range(-0.25, 0.25),
        vy: this.fxRng.range(-0.25, 0.25),
        vz: this.fxRng.range(35, 85),
        life,
        maxLife: life,
        size: this.fxRng.range(2, 3.6),
        color: i % 2 === 0 ? color : C.amberPale,
        gravity: -20,
        drag: 0.8,
      });
    }
  }

  // -------------------------------------------------------------------------
  // FX updates
  // -------------------------------------------------------------------------

  private updateFx(dt: number): void {
    this.burnEmberTimer -= dt;
    if (this.burnEmberTimer <= 0 && this.sim.burnPatches.length > 0) {
      this.burnEmberTimer = 0.075;
      for (const patch of this.sim.burnPatches) {
        const a = this.fxRng.range(0, Math.PI * 2);
        const r = Math.sqrt(this.fxRng.next()) * patch.radius * 0.9;
        const life = this.fxRng.range(0.35, 0.7);
        this.addParticle({
          x: patch.pos.x + Math.cos(a) * r,
          y: patch.pos.y + Math.sin(a) * r,
          z: 4,
          vx: this.fxRng.range(-0.2, 0.2),
          vy: this.fxRng.range(-0.2, 0.2),
          vz: this.fxRng.range(45, 105),
          life,
          maxLife: life,
          size: this.fxRng.range(1.6, 3.2),
          color: this.fxRng.pick([C.amberBright, C.amberDeep, C.amber]),
          gravity: -12,
          drag: 0.6,
        });
      }
    }

    for (const fx of this.fx) fx.age += dt;
    this.fx = this.fx.filter((fx) => fx.age < fx.duration);

    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= p.gravity * dt;
      const dragFactor = Math.max(0, 1 - p.drag * dt);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      if (p.z < 0) {
        p.z = 0;
        p.vz *= -0.25;
        p.vx *= 0.55;
        p.vy *= 0.55;
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // D-19: additive VFX atlas sprites — grow slightly and fade out over their lifetime.
    if (this.vfxSprites.length > 0) {
      const alive: VfxSprite[] = [];
      for (const s of this.vfxSprites) {
        s.age += dt;
        const t = clamp(s.age / s.duration, 0, 1);
        s.img.setScale(s.fromScale + (s.toScale - s.fromScale) * easeOutCubic(t));
        s.img.setAlpha(s.alpha * (1 - t * t));
        if (s.age >= s.duration) s.img.destroy();
        else alive.push(s);
      }
      this.vfxSprites = alive;
    }
  }

  private updateFloaters(dt: number): void {
    if (this.floaters.length === 0) return;
    for (const f of this.floaters) {
      f.age += dt;
      f.obj.y -= 54 * dt;
      f.obj.x += f.vx * dt;
      const t = clamp(f.age / f.life, 0, 1);
      f.obj.setAlpha(1 - t * t);
      f.obj.setScale(0.82 + 0.34 * easeOutCubic(clamp(f.age / 0.14, 0, 1)));
    }
    const alive: Floater[] = [];
    for (const f of this.floaters) {
      if (f.age >= f.life) f.obj.destroy();
      else alive.push(f);
    }
    this.floaters = alive;
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  private renderAll(ui: UiState): void {
    const sim = this.sim;
    const time = this.visualTime;
    const pIso = isoProject(sim.player.pos.x, sim.player.pos.y);
    this.followTarget.x = pIso.x;
    this.followTarget.y = pIso.y;
    // Boss fight: push the hero further below centre so the boss and its telegraphs stay visible above.
    // Normal fights: offset down by one hero sprite height from the old -64 px framing (D-28 follow-up).
    const zoom = this.cameras.main.zoom || 1;
    this.cameras.main.setFollowOffset(0, (sim.boss ? 96 : this.followOffsetY(zoom)) / zoom);

    this.groundGfx.clear();
    this.worldFxGfx.clear();
    this.topGfx.clear();

    this.drawGround(this.groundGfx, time, ui);
    this.drawWorld(time);
    this.drawOverlay(this.topGfx);
    this.syncEliteLabels();
    this.drawWeather(time, ui);
    this.drawScreenFx(time, ui);
  }

  private drawGround(g: G, time: number, ui: UiState): void {
    const sim = this.sim;
    const p = sim.player;

    // Warm ambient pools around brazier obstacles.
    for (const ob of sim.arena.obstacles) {
      if (ob.kind !== 'brazier') continue;
      const iso = isoProject(ob.pos.x, ob.pos.y);
      const base = isoEllipseRadii(ob.footRadius);
      const pulse = 0.5 + 0.5 * Math.sin(time * 8 + ob.pos.x);
      g.fillStyle(C.amber, 0.035 + pulse * 0.015);
      g.fillEllipse(iso.x, iso.y + 4, base.rx * 5.6, base.ry * 5.6);
      g.fillStyle(C.amberBright, 0.045 + pulse * 0.02);
      g.fillEllipse(iso.x, iso.y + 2, base.rx * 2.8, base.ry * 2.8);
    }

    // Aim reticle (ground-projected broken ring).
    if (ui.phase === 'playing' && !ui.dead && !p.dead) {
      const pts = groundCircle(sim.aim, 0.56, 28);
      const pulse = 0.72 + 0.16 * Math.sin(time * 5);
      for (const [a, b] of [
        [0, 6],
        [9, 15],
        [18, 24],
      ] as const) {
        strokeOpen(g, pts.slice(a, b + 1), C.amberPale, 2.2, pulse);
      }
      const c = isoProject(sim.aim.x, sim.aim.y);
      g.fillStyle(C.amberBright, 0.9);
      g.fillCircle(c.x, c.y, 2.4);
    }

    // D-26: Ember Streak flame aura under the hero at 5+ chain (additional rings at 10 / 15).
    if (!p.dead && sim.emberStreak >= 5) {
      const heroIso = isoProject(p.pos.x, p.pos.y);
      const tier = Math.min(3, Math.floor(sim.emberStreak / 5));
      const flamePulse = 0.5 + 0.5 * Math.sin(time * 8);
      for (let k = 0; k < tier; k += 1) {
        const rr = isoEllipseRadii(0.74 + k * 0.17 + 0.05 * flamePulse);
        g.lineStyle(2.2 - k * 0.4, k % 2 === 0 ? C.amberBright : C.ember, (0.36 - k * 0.08) * (0.7 + 0.3 * flamePulse));
        g.strokeEllipse(heroIso.x, heroIso.y + 3, rr.rx * 2, rr.ry * 2);
      }
    }

    // Shadows: obstacles, active enemies, hero.
    for (const ob of sim.arena.obstacles) {
      const iso = isoProject(ob.pos.x, ob.pos.y);
      drawShadow(g, iso.x, iso.y, ob.footRadius * 0.95, 0.46);
    }
    // D-22 (A1): elite ground auras (gold/violet rings + affix-coloured outer ring).
    for (const e of sim.enemies) {
      if (!e.elite || !e.affix || e.state === 'spawn') continue;
      const iso = isoProject(e.pos.x, e.pos.y);
      const pulse = 0.5 + 0.5 * Math.sin(time * 4 + e.id);
      const rr = isoEllipseRadii(e.radius * 2.2);
      g.fillStyle(0x7a4cff, 0.09 + 0.05 * pulse);
      g.fillEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
      g.lineStyle(2.6, ELITE_AFFIXES[e.affix].color, 0.55 + 0.25 * pulse);
      g.strokeEllipse(iso.x, iso.y + 2, rr.rx * 2.15, rr.ry * 2.15);
      g.lineStyle(1.4, 0xffd27a, 0.48 + 0.2 * pulse);
      g.strokeEllipse(iso.x, iso.y + 2, rr.rx * 1.72, rr.ry * 1.72);
    }

    // D-22 (A1): 暮蝕池 telegraphs (inward fill) and active pools.
    for (const h of sim.eliteHazards) {
      const iso = isoProject(h.pos.x, h.pos.y);
      const rr = isoEllipseRadii(h.radius);
      if (h.warnTimer > 0) {
        const prog = clamp(1 - h.warnTimer / Math.max(0.01, h.warnDuration), 0, 1);
        g.fillStyle(0x7a4cff, 0.06 + prog * 0.14);
        g.fillEllipse(iso.x, iso.y + 3, rr.rx * 2 * (0.35 + 0.65 * prog), rr.ry * 2 * (0.35 + 0.65 * prog));
        const pulse = 0.65 + 0.3 * Math.sin(time * 14);
        g.lineStyle(2.6, 0xc9a6ff, pulse);
        g.strokeEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
      } else {
        const fade = clamp(h.remaining / Math.max(0.01, h.duration), 0, 1);
        const pulse = 0.55 + 0.25 * Math.sin(time * 6 + h.id);
        g.fillStyle(0x6b3cff, 0.16 + 0.14 * fade);
        g.fillEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
        g.fillStyle(0x2a135c, 0.22 * fade);
        g.fillEllipse(iso.x, iso.y + 4, rr.rx * 1.35, rr.ry * 1.35);
        g.lineStyle(2.4, 0xb891ff, pulse * (0.4 + 0.5 * fade));
        g.strokeEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
      }
    }

    // D-24 (C): exploration interactables (shrine / healing spring / cursed chest / breakables).
    for (const it of sim.interactables) {
      if (it.used && (it.kind === 'breakable' || it.kind === 'cursedChest')) continue;
      const iso = isoProject(it.pos.x, it.pos.y);
      const pulse = 0.5 + 0.5 * Math.sin(time * 4 + iso.x * 0.05);
      const ready = it.cooldown <= 0;
      if (it.kind === 'shrine') {
        const rr = isoEllipseRadii(it.radius * 0.95);
        g.fillStyle(ready ? 0x86d7d2 : 0x4c5c66, ready ? 0.1 + 0.05 * pulse : 0.05);
        g.fillEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
        g.lineStyle(2.4, ready ? 0xffd27a : 0x6f7a80, ready ? 0.55 + 0.3 * pulse : 0.3);
        g.strokeEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
        g.fillStyle(ready ? 0xffe6a3 : 0x7f868a, ready ? 0.9 : 0.5);
        g.fillTriangle(iso.x, iso.y - 44 - pulse * 3, iso.x + 8, iso.y - 28, iso.x - 8, iso.y - 28);
        g.fillStyle(ready ? 0x86d7d2 : 0x5a6368, 0.8);
        g.fillRect(iso.x - 3, iso.y - 27, 6, 20);
        g.fillStyle(0x15161c, 0.85);
        g.fillEllipse(iso.x, iso.y + 2, 26, 11);
      } else if (it.kind === 'spring') {
        const rr = isoEllipseRadii(it.radius * 0.92);
        g.fillStyle(ready ? 0x3f9fb0 : 0x3c5960, ready ? 0.3 + 0.08 * pulse : 0.14);
        g.fillEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
        g.lineStyle(2, ready ? 0x9fe8ee : 0x5b7378, ready ? 0.6 : 0.3);
        g.strokeEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
        g.lineStyle(1.4, 0xcff7fa, ready ? 0.35 + 0.25 * pulse : 0.15);
        g.strokeEllipse(iso.x, iso.y + 3, rr.rx * 1.25 + pulse * 6, rr.ry * 1.25 + pulse * 3);
        g.lineStyle(1.2, 0xffffff, ready ? 0.22 : 0.1);
        g.strokeEllipse(iso.x, iso.y + 3, rr.rx * 0.65 + pulse * 3, rr.ry * 0.65 + pulse * 1.5);
      } else if (it.kind === 'cursedChest') {
        const rr = isoEllipseRadii(it.radius * 0.95);
        g.fillStyle(0x7a4cff, 0.12 + 0.06 * pulse);
        g.fillEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
        g.lineStyle(2.4, 0xb59cff, 0.55 + 0.25 * pulse);
        g.strokeEllipse(iso.x, iso.y + 3, rr.rx * 2, rr.ry * 2);
        g.fillStyle(0x181420, 0.96);
        g.fillRect(iso.x - 14, iso.y - 22, 28, 18);
        g.fillStyle(0x2c2540, 0.96);
        g.fillRect(iso.x - 14, iso.y - 30, 28, 9);
        g.lineStyle(1.6, 0xc9a6ff, 0.8);
        g.strokeRect(iso.x - 14, iso.y - 30, 28, 26);
        g.fillStyle(0xffe08a, 0.95);
        g.fillCircle(iso.x, iso.y - 17, 2.6);
      } else {
        // breakable
        const rr = isoEllipseRadii(0.55);
        g.fillStyle(0x2a2020, 0.5);
        g.fillEllipse(iso.x, iso.y + 2, rr.rx * 2, rr.ry * 2);
        g.fillStyle(0x6e5a46, 0.98);
        g.fillTriangle(iso.x - 12, iso.y - 2, iso.x - 4, iso.y - 24, iso.x + 5, iso.y - 2);
        g.fillStyle(0x8f7a5e, 0.95);
        g.fillTriangle(iso.x - 2, iso.y - 2, iso.x + 6, iso.y - 18, iso.x + 13, iso.y - 2);
        g.lineStyle(1.4, 0xffc66b, 0.35 + 0.25 * pulse);
        g.lineBetween(iso.x - 5, iso.y - 14, iso.x + 3, iso.y - 8);
      }
    }

    for (const e of sim.enemies) {
      if (e.state === 'spawn') continue;
      const iso = isoProject(e.pos.x, e.pos.y);
      const shadowScale = isBossEnemyKind(e.kind)
        ? 2.3
        : e.kind === 'knight' ||
            e.kind === 'archivist' ||
            e.kind === 'furnaceKnight' ||
            e.kind === 'hollowSentinel' ||
            e.kind === 'eclipseAcolyte'
          ? 1.25
          : e.kind === 'briarhound'
            ? 1.2
            : e.kind === 'shrike'
              ? 0.85
              : 1.05;
      drawShadow(g, iso.x, iso.y, e.radius * shadowScale * (e.elite ? 1.12 : 1), 0.45);
    }
    if (!p.dead) {
      const iso = isoProject(p.pos.x, p.pos.y);
      let lift = 0;
      if (p.action.kind === 'gravebreaker' && !p.action.landed) {
        lift = Math.sin(clamp(p.action.timer / p.action.jumpDuration, 0, 1) * Math.PI) * 76;
      }
      drawShadow(g, iso.x, iso.y, PLAYER.radius * 1.24, 0.5, lift);
    } else if (this.textures.exists(SCENE_PROPS['fallen-hero'].key)) {
      // D-18: raster fallen-hero cutout gets the same soft contact shadow as other scene props.
      const iso = isoProject(p.pos.x, p.pos.y);
      drawShadow(g, iso.x, iso.y, 0.72, 0.5);
    }

    // Guard ward ring under the hero.
    if (!p.dead && p.guardTimer > 0) {
      const guardPts = groundCircle(p.pos, 0.96, 30);
      const ga = 0.22 + 0.16 * Math.sin(time * 9);
      fillPath(g, guardPts, C.amberBright, 0.045);
      strokeClosed(g, guardPts, C.amberBright, 2.2, ga + 0.22);
    }

    // D-22 (A3): Ember Streak fire aura under the hero (stronger with a longer chain).
    if (!p.dead && sim.emberStreak >= 2) {
      const tierBoost = Math.min(0.35, (sim.emberStreak - 2) * 0.02);
      const streakPts = groundCircle(p.pos, 0.84 + tierBoost, 28);
      const pulse = 0.55 + 0.25 * Math.sin(time * 7);
      fillPath(g, streakPts, C.amberDeep, 0.06 + tierBoost * 0.12);
      strokeClosed(g, streakPts, sim.emberStreak >= 10 ? C.amberBright : C.amberDeep, 2.6, pulse);
      if (sim.emberStreak >= 5) {
        const inner = groundCircle(p.pos, 0.62 + tierBoost * 0.6, 24);
        strokeClosed(g, inner, C.amberBright, 1.6, pulse * 0.8);
      }
    }

    // Unbroken aura: double ember ward ring.
    if (!p.dead && p.unbrokenTimer > 0) {
      const outer = groundCircle(p.pos, 1.3, 32);
      const inner = groundCircle(p.pos, 1.02, 28);
      const pulse = 0.5 + 0.2 * Math.sin(time * 10);
      fillPath(g, outer, C.amberDeep, 0.075);
      strokeClosed(g, outer, C.amberDeep, 3, pulse + 0.2);
      strokeClosed(g, inner, C.amberBright, 2, 0.72);
    }

    // Searing Trail: slowed enemies get a frost-pale ring at their feet.
    for (const e of sim.enemies) {
      if (e.state === 'spawn' || e.slowTimer <= 0) continue;
      const ring = groundCircle(e.pos, e.radius + 0.26, 18);
      strokeClosed(g, ring, 0x86d7d2, 2, 0.7);
    }

    // Burning ground patches left by Riving Arc.
    for (const patch of sim.burnPatches) {
      const fade = clamp(Math.min(patch.remaining / 0.45, (patch.duration - patch.remaining) / 0.15), 0, 1);
      const flick = 0.82 + 0.18 * Math.sin(time * 11 + patch.pos.x * 3);
      const circlePts = groundCircle(patch.pos, patch.radius, 36);
      fillPath(g, circlePts, C.amberDeep, 0.075 * fade * flick);
      const inner = groundCircle(patch.pos, patch.radius * 0.68, 28);
      fillPath(g, inner, C.amber, 0.055 * fade * flick);
      for (let i = 0; i < 36; i += 4) {
        const seg = [circlePts[i] as Vec2, circlePts[(i + 1) % 36] as Vec2, circlePts[(i + 2) % 36] as Vec2];
        strokeOpen(g, seg, C.amberBright, 2.1, 0.36 * fade * flick);
      }
      // A couple of small flame tufts.
      for (let k = 0; k < 4; k += 1) {
        const a = time * 0.7 + k * 1.7 + patch.pos.x;
        const r = patch.radius * (0.2 + 0.22 * k);
        const fx = patch.pos.x + Math.cos(a) * r;
        const fy = patch.pos.y + Math.sin(a * 1.3) * r;
        const fIso = isoProject(fx, fy);
        const h = (10 + 5 * Math.sin(time * 14 + k)) * fade;
        g.fillStyle(C.amberDeep, 0.7 * fade);
        g.fillTriangle(fIso.x - 4, fIso.y, fIso.x, fIso.y - h, fIso.x + 4, fIso.y);
        g.fillStyle(C.amberPale, 0.8 * fade);
        g.fillTriangle(fIso.x - 1.8, fIso.y, fIso.x, fIso.y - h * 0.55, fIso.x + 1.8, fIso.y);
      }
    }

    // Spawn portals under emerging enemies.
    for (const e of sim.enemies) {
      if (e.state !== 'spawn') continue;
      const ring = groundCircle(e.pos, e.radius + 0.4, 24);
      const pulse = 0.72 + 0.28 * Math.sin(time * 9 + e.id);
      fillPath(g, ring, C.violetDark, 0.26);
      strokeClosed(g, ring, C.violet, 2.4, 0.55 * pulse);
      const inner = groundCircle(e.pos, (e.radius + 0.4) * 0.55, 20);
      fillPath(g, inner, C.gloam, 0.32);
      const up = isoProject(e.pos.x, e.pos.y);
      g.lineStyle(2, C.violetPale, 0.35 * pulse);
      g.lineBetween(up.x, up.y - 14 - pulse * 10, up.x, up.y + 2);
    }

    // Chest ground glow (closed chests invite interaction).
    {
      const chest = sim.chest;
      const cIso = isoProject(chest.pos.x, chest.pos.y);
      drawShadow(g, cIso.x, cIso.y, 0.56, 0.44);
      if (!chest.opened) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 4);
        g.fillStyle(C.amber, 0.06 + 0.04 * pulse);
        g.fillEllipse(cIso.x, cIso.y + 2, 58, 27);
      }
    }

    // Ground glows under dropped loot.
    for (const loot of sim.loot) {
      const lIso = isoProject(loot.pos.x, loot.pos.y);
      const color =
        loot.kind === 'gold'
          ? C.amberBright
          : loot.kind === 'material'
            ? (MATERIAL_COLORS[loot.material] ?? C.steel)
            : RARITY_COLORS[loot.item.rarity];
      g.fillStyle(color, loot.kind === 'item' ? 0.12 : 0.07);
      g.fillEllipse(lIso.x, lIso.y + 1, loot.kind === 'item' ? 32 : 20, loot.kind === 'item' ? 15 : 9);
    }

    // Enemy attack telegraphs.
    for (const e of sim.enemies) {
      if (e.state !== 'windup' || !e.telegraph) continue;
      const tele = e.telegraph;
      const progress = clamp(tele.elapsed / Math.max(0.01, tele.duration), 0, 1);
      if (tele.shape === 'cone') {
        const sector = groundSector(tele.center, tele.facing, tele.radius, tele.arcRad, 16);
        fillPath(g, sector, C.danger, 0.07 + 0.075 * progress);
        strokeClosed(g, sector, C.dangerBright, 2.2, 0.4 + 0.32 * progress);
        const sweep = groundArcPoints(tele.center, tele.facing, tele.radius * 0.74, tele.arcRad, 12, 0, Math.max(0.03, progress));
        strokeOpen(g, sweep, C.amberPale, 2.6, 0.65);
        const innerRing = groundArcPoints(tele.center, tele.facing, tele.radius, tele.arcRad, 16);
        strokeOpen(g, innerRing, C.dangerBright, 3.4, 0.55 + 0.35 * progress);
      } else {
        const circlePts = groundCircle(tele.center, tele.radius, 36);
        fillPath(g, circlePts, C.danger, 0.07 + 0.065 * progress);
        strokeClosed(g, circlePts, C.dangerBright, 2.4, 0.45 + 0.32 * progress);
        const filled = groundCircle(tele.center, Math.max(0.08, tele.radius * progress), 30);
        fillPath(g, filled, C.dangerBright, 0.11);
        const cIso = isoProject(tele.center.x, tele.center.y);
        g.lineStyle(2, C.amberPale, 0.7);
        g.lineBetween(cIso.x - 7, cIso.y - 3.5, cIso.x + 7, cIso.y + 3.5);
        g.lineBetween(cIso.x + 7, cIso.y - 3.5, cIso.x - 7, cIso.y + 3.5);
      }
    }

    // P2D persistent hazards: smoke, venom clouds, rifts, meteor sigils, volley zones, wards.
    this.drawHazardsGround(g, time);

    // Ground-projected FX: expanding rings and spawn bursts.
    for (const fx of this.fx) {
      const t = clamp(fx.age / fx.duration, 0, 1);
      if (fx.kind === 'ring') {
        const r = fx.radius * (0.22 + 0.8 * easeOutCubic(t));
        const pts = groundCircle(fx.pos, r, 36);
        const alpha = 1 - smoothstep(t);
        if (fx.fill) fillPath(g, pts, fx.color, alpha * 0.14);
        strokeClosed(g, pts, fx.color, Math.max(1, fx.width * (1 - t * 0.7)), alpha * 0.92);
        if (fx.fill) {
          const inner = groundCircle(fx.pos, r * 0.62, 30);
          strokeClosed(g, inner, fx.color, 1.6, alpha * 0.4);
        }
      } else if (fx.kind === 'spawn') {
        const r = 0.45 + 0.4 * easeOutCubic(t);
        const pts = groundCircle(fx.pos, r, 20);
        const alpha = (1 - t) * 0.6;
        strokeClosed(g, pts, C.violetPale, 2, alpha);
        fillPath(g, pts, C.violetDark, alpha * 0.25);
      }
    }
  }

  private drawWorld(time: number): void {
    const sim = this.sim;
    const p = sim.player;
    const fx = this.worldFxGfx;

    interface Drawable {
      y: number;
      vector?: (g: G) => void;
      sprite?: (depth: number) => void;
    }
    const drawables: Drawable[] = [];
    const usedSprites = new Set<string>();

    for (const ob of sim.arena.obstacles) {
      const iso = isoProject(ob.pos.x, ob.pos.y);
      // D-18: generated transparent prop cutouts (pillar / brazier / rubble), vector fallback when missing.
      const propId: ScenePropId = ob.kind === 'pillar' ? 'pillar' : ob.kind === 'brazier' ? 'brazier' : 'rubble';
      const propDef = SCENE_PROPS[propId];
      if (this.textures.exists(propDef.key)) {
        const key = `prop-${ob.id}`;
        const flicker = ob.kind === 'brazier';
        drawables.push({
          y: iso.y,
          sprite: (depth) => {
            usedSprites.add(key);
            const pulse = flicker ? 1 + 0.018 * Math.sin(time * 9 + iso.x * 0.1) : 1;
            this.placeSceneImage(key, propDef.key, iso.x, iso.y, depth, propDef.display * pulse, 0.5, propDef.anchorY);
          },
        });
      } else {
        drawables.push({ y: iso.y, vector: (g) => drawObstacle(g, iso.x, iso.y, ob, time) });
      }
    }

    {
      const chestIso = isoProject(sim.chest.pos.x, sim.chest.pos.y);
      const chestId: ScenePropId = sim.chest.opened ? 'chest-open' : 'chest-closed';
      const chestDef = SCENE_PROPS[chestId];
      if (this.textures.exists(chestDef.key)) {
        drawables.push({
          y: chestIso.y - 0.4,
          sprite: (depth) => {
            usedSprites.add('chest');
            this.placeSceneImage('chest', chestDef.key, chestIso.x, chestIso.y, depth, chestDef.display, 0.5, chestDef.anchorY);
          },
        });
      } else {
        drawables.push({ y: chestIso.y - 0.4, vector: (g) => this.drawChest(g, time) });
      }
    }

    for (const e of sim.enemies) {
      if (e.state === 'spawn') continue;
      const iso = isoProject(e.pos.x, e.pos.y);
      // D-5 / D-7 / D-8: bosses use their delivered phase portrait when available, otherwise a
      // boss-scaled atlas placeholder with a phase-dependent tint, and finally the vector fallback.
      if (isBossEnemyKind(e.kind)) {
        const phase: BossPhase = sim.boss?.phase ?? 1;
        const bossKey = this.bossTexKey(e.kind, phase);
        if (bossKey) {
          const key = `enemy-${e.id}`;
          drawables.push({
            y: iso.y,
            sprite: (depth) => {
              usedSprites.add(key);
              this.placeBossSprite(key, bossKey, iso.x, iso.y, depth, e, time);
            },
          });
          continue;
        }
        const bossAtlas = enemyAtlas(e.kind);
        if (bossAtlas && this.atlasesReady.has(bossAtlas.key)) {
          const frame = enemyFrame(bossAtlas, e.facing, e.movePhase, e.state === 'chase', time, e.id, false);
          const tints = BOSS_PHASE_TINTS[e.kind];
          const baseTint = tints ? (tints[Math.max(0, Math.min(2, phase - 1))] as number) : 0xffffff;
          const key = `enemy-${e.id}`;
          drawables.push({
            y: iso.y,
            sprite: (depth) => {
              usedSprites.add(key);
              this.placeBossAtlasSprite(key, bossAtlas, frame, iso.x, iso.y, depth, e, time, baseTint);
            },
          });
          continue;
        }
        drawables.push({ y: iso.y, vector: (g) => drawEnemy(g, iso.x, iso.y, e, time) });
        continue;
      }
      const def = enemyAtlas(e.kind);
      if (def && this.atlasesReady.has(def.key)) {
        const flying = (e.kind as string) === 'shrike';
        const frame = enemyFrame(def, e.facing, e.movePhase, e.state === 'chase', time, e.id, flying);
        const hover = flying ? -12 + Math.sin(time * 3.1 + e.id * 1.7) * 4.5 : 0;
        const bob = !flying && e.state !== 'chase' ? Math.sin(time * 2.1 + e.id) * 0.9 : 0;
        const flash = e.hitFlash > 0 ? 0xfff0e0 : null;
        const baseTint = ENEMY_TINTS[e.kind] ?? null;
        const tint = e.frozenTimer > 0 ? 0xa8dcff : e.state === 'stunned' ? 0xc9b6ff : baseTint;
        const key = `enemy-${e.id}`;
        drawables.push({
          y: iso.y,
          sprite: (depth) => {
            usedSprites.add(key);
            const eliteScale = e.elite ? ELITE_TUNING.scaleMult : 1;
            this.placeActorSprite(key, def, frame, iso.x, iso.y + hover + bob, depth, 1, tint, flash, eliteScale);
          },
        });
      } else {
        drawables.push({ y: iso.y, vector: (g) => drawEnemy(g, iso.x, iso.y, e, time) });
      }
    }

    if (!p.dead) {
      const iso = isoProject(p.pos.x, p.pos.y);
      let lift = 0;
      if (p.action.kind === 'gravebreaker' && !p.action.landed) {
        lift = Math.sin(clamp(p.action.timer / p.action.jumpDuration, 0, 1) * Math.PI) * 76;
      }
      const def = classAtlas(sim.kit.id);
      if (def && this.atlasesReady.has(def.key)) {
        const moving = Math.abs(p.movePhase - this.lastPlayerMovePhase) > 1e-4;
        this.lastPlayerMovePhase = p.movePhase;
        const frame = playerFrame(def, p.facing, p.movePhase, moving, time);
        const bob = moving ? 0 : Math.sin(time * 2.2) * 1.1;
        const alpha = p.stealthTimer > 0 ? 0.55 : 1;
        const flash = p.hitFlash > 0 ? 0xffe2cf : null;
        drawables.push({
          y: iso.y + 0.01 - lift * 0.08,
          sprite: (depth) => {
            usedSprites.add('player');
            this.placeActorSprite('player', def, frame, iso.x, iso.y - lift + bob, depth, alpha, null, flash);
          },
        });
      } else {
        drawables.push({ y: iso.y + 0.01 - lift * 0.08, vector: (g) => drawPlayer(g, iso.x, iso.y, p, time) });
      }
    }

    // Draw sorted drawables: vector entries get a pooled Graphics, sprite entries get the same depth slot.
    drawables.sort((a, b) => a.y - b.y);
    let poolIndex = 0;
    let order = 0;
    for (const d of drawables) {
      const depth = 100 + order;
      order += 1;
      if (d.sprite) {
        d.sprite(depth);
      } else if (d.vector) {
        let g = this.worldPool[poolIndex];
        if (!g) {
          g = this.add.graphics();
          this.worldPool.push(g);
        }
        poolIndex += 1;
        g.clear();
        g.setVisible(true);
        g.setDepth(depth);
        d.vector(g);
      }
    }
    for (let i = poolIndex; i < this.worldPool.length; i += 1) this.worldPool[i].setVisible(false);
    for (const [key, img] of this.actorSprites) {
      if (!usedSprites.has(key)) img.setVisible(false);
    }

    // Player attack crescents (rendered above actors for readability).
    for (const item of this.fx) {
      const t = clamp(item.age / item.duration, 0, 1);
      if (item.kind === 'slash') {
        const appear = clamp(item.age / 0.05, 0, 1);
        const fade = 1 - smoothstep(clamp((t - 0.3) / 0.7, 0, 1));
        const alpha = appear * fade;
        const outer = item.radius * (0.88 + 0.16 * easeOutCubic(t));
        const inner = outer * 0.52;
        const crescent = groundCrescent(item.pos, item.facing, outer, inner, item.arcRad, 18);
        fillPath(fx, crescent, item.color2, 0.26 * alpha);
        const edge = groundArcPoints(item.pos, item.facing, outer, item.arcRad, 18);
        strokeOpen(fx, edge, item.color, 5.4 * (0.5 + 0.5 * alpha), alpha * 0.95);
        const edgeInner = groundArcPoints(item.pos, item.facing, outer * 0.82, item.arcRad * 0.88, 14, 0.06, 0.94);
        strokeOpen(fx, edgeInner, C.white, 1.8, alpha * 0.7);
      } else if (item.kind === 'enemySlash') {
        const alpha = (1 - smoothstep(clamp((t - 0.25) / 0.75, 0, 1))) * clamp(item.age / 0.04, 0, 1);
        const outer = item.radius;
        fillPath(fx, groundCrescent(item.pos, item.facing, outer, outer * 0.55, item.arcRad, 14), C.danger, 0.2 * alpha);
        const edge = groundArcPoints(item.pos, item.facing, outer, item.arcRad, 14);
        strokeOpen(fx, edge, C.dangerBright, 4, 0.85 * alpha);
      } else if (item.kind === 'streak') {
        const alpha = (1 - smoothstep(clamp(t * 1.2, 0, 1))) * 0.8;
        const dx = item.dir.x;
        const dy = item.dir.y;
        const px = -dy;
        const py = dx;
        for (let k = 0; k < 3; k += 1) {
          const off = (k - 1) * 0.22;
          const startT = 0.05 * k;
          const endT = 0.72 - 0.12 * k;
          const a = { x: item.from.x + dx * item.distance * endT + px * off, y: item.from.y + dy * item.distance * endT + py * off };
          const b = { x: item.from.x + dx * item.distance * startT + px * off, y: item.from.y + dy * item.distance * startT + py * off };
          const aIso = isoProject(a.x, a.y);
          const bIso = isoProject(b.x, b.y);
          fx.lineStyle(3.5 - k * 0.7, item.color, alpha * (0.7 - k * 0.15));
          fx.lineBetween(aIso.x, aIso.y - 30, bIso.x, bIso.y - 26);
        }
      }
    }

    // Projectiles (bolts, piercing shots, thorns, flasks, ember bolts).
    this.drawProjectiles(fx, time);

    // Burst particles.
    for (const pt of this.particles) {
      const iso = isoProject(pt.x, pt.y);
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      const size = Math.max(0.6, pt.size * (0.45 + 0.55 * a));
      fx.fillStyle(pt.color, Math.min(1, a * 1.4) * 0.95);
      fx.fillCircle(iso.x, iso.y - pt.z, size);
    }

    this.drawLoot(fx, time);

    if (p.dead) {
      const iso = isoProject(p.pos.x, p.pos.y);
      const fallenDef = SCENE_PROPS['fallen-hero'];
      if (this.textures.exists(fallenDef.key)) {
        this.placeSceneImage('fallen-hero', fallenDef.key, iso.x, iso.y, 1990, fallenDef.display, 0.5, fallenDef.anchorY);
      } else {
        this.drawFallenHero(iso.x, iso.y);
      }
    }
  }

  private drawChest(g: G, time: number): void {
    const chest = this.sim.chest;
    const iso = isoProject(chest.pos.x, chest.pos.y);
    const x = iso.x;
    const y = iso.y;
    const glow = 0.5 + 0.5 * Math.sin(time * 5);

    const body = [
      { x: x - 20, y: y - 10 },
      { x: x, y: y - 20 },
      { x: x + 20, y: y - 10 },
      { x: x + 20, y: y + 2 },
      { x: x, y: y + 12 },
      { x: x - 20, y: y + 2 },
    ];
    fillPath(g, body, chest.opened ? 0x2c2118 : 0x3a2a1f, 1);
    strokeClosed(g, body, C.brass, 1.8, 0.85);

    if (chest.opened) {
      // Open lid tilted backwards.
      const lidBack = [
        { x: x - 20, y: y - 10 },
        { x: x, y: y - 20 },
        { x: x, y: y - 36 },
        { x: x - 20, y: y - 25 },
      ];
      fillPath(g, lidBack, 0x4a3526, 1);
      strokeClosed(g, lidBack, C.brass, 1.6, 0.7);
      const lidFront = [
        { x: x, y: y - 20 },
        { x: x + 20, y: y - 10 },
        { x: x + 20, y: y - 25 },
        { x: x, y: y - 36 },
      ];
      fillPath(g, lidFront, 0x2f2219, 1);
      // Faint embers still glowing inside.
      g.fillStyle(C.amberDeep, 0.22 + 0.12 * glow);
      g.fillEllipse(x, y - 9, 22, 8);
    } else {
      const lid = [
        { x: x - 20, y: y - 10 },
        { x: x, y: y - 20 },
        { x: x + 20, y: y - 10 },
        { x: x, y: y - 1 },
      ];
      fillPath(g, lid, 0x5a4130, 1);
      strokeClosed(g, lid, C.brassLight, 2, 0.9);
      g.fillStyle(C.brassLight, 0.95);
      g.fillRect(x - 3, y - 9, 6, 7);
      g.fillStyle(C.amberPale, 0.35 + 0.5 * glow);
      g.fillCircle(x - 22, y - 19 - glow * 3, 1.8);
      g.fillCircle(x + 18, y - 23 + glow * 2, 1.4);
    }
  }

  private drawLoot(g: G, time: number): void {
    const drawDiamond = (cx: number, cy: number, r: number, color: number, filled: boolean): void => {
      const trace = (): void => {
        g.beginPath();
        g.moveTo(cx, cy - r);
        g.lineTo(cx + r, cy);
        g.lineTo(cx, cy + r);
        g.lineTo(cx - r, cy);
        g.closePath();
      };
      if (filled) {
        g.fillStyle(color, 0.95);
        trace();
        g.fillPath();
      }
      trace();
      g.lineStyle(1.4, C.white, 0.72);
      g.strokePath();
    };

    const activeLoot = new Set<string>();
    for (const loot of this.sim.loot) {
      const iso = isoProject(loot.pos.x, loot.pos.y);
      const bob = Math.sin(time * 2.6 + loot.id * 1.7) * 2;

      if (loot.kind === 'gold') {
        // D-18: generated gold-coin pile cutout, vector ellipses fallback when missing.
        const goldDef = LOOT_ART.gold;
        if (this.textures.exists(goldDef.key)) {
          const id = `loot-${loot.id}`;
          activeLoot.add(id);
          this.placeLootImage(id, goldDef.key, iso.x, iso.y + 2, 2002, goldDef.display, 0.5, goldDef.anchorY);
          continue;
        }
        g.fillStyle(C.amber, 0.95);
        g.fillEllipse(iso.x - 4, iso.y - 1, 9, 5);
        g.fillEllipse(iso.x + 3, iso.y - 1, 9, 5);
        g.fillStyle(C.amberBright, 0.98);
        g.fillEllipse(iso.x, iso.y - 5, 8, 4.4);
        g.fillStyle(C.amberPale, 0.9);
        g.fillCircle(iso.x - 1.5, iso.y - 5.5, 1.1);
      } else if (loot.kind === 'material') {
        // D-18: generated ground material icons (emberDust / shard / gloamResidue), diamond fallback.
        const artId = materialLootArtId(loot.material);
        const matDef = artId ? LOOT_ART[artId] : null;
        if (matDef && this.textures.exists(matDef.key)) {
          const id = `loot-${loot.id}`;
          activeLoot.add(id);
          this.placeLootImage(id, matDef.key, iso.x, iso.y - 10 + bob * 0.5, 2002, matDef.display, 0.5, matDef.anchorY);
          continue;
        }
        const col = MATERIAL_COLORS[loot.material] ?? C.steel;
        const cy = iso.y - 10 + bob * 0.5;
        drawDiamond(iso.x, cy, 7, col, true);
        g.fillStyle(C.white, 0.55);
        g.fillCircle(iso.x - 2, cy - 2, 1.2);
      } else {
        const rarity = loot.item.rarity;
        const col = RARITY_COLORS[rarity] ?? C.steel;
        const h = rarity === 'legendary' || rarity === 'set' ? 86 : rarity === 'rare' ? 58 : rarity === 'magic' ? 38 : 22;
        // D-26: pulsing rarity light shaft (wider / brighter for rare+).
        const beamPulse = 0.75 + 0.25 * Math.sin(time * 4 + loot.id * 0.9);
        const beamW = rarity === 'legendary' || rarity === 'set' ? 14 : rarity === 'rare' ? 10 : 8;
        g.fillStyle(col, (rarity === 'legendary' || rarity === 'set' ? 0.18 : 0.12) * beamPulse);
        g.fillRect(iso.x - beamW, iso.y - h, beamW * 2, h);
        g.fillStyle(col, 0.13 * beamPulse);
        g.fillEllipse(iso.x, iso.y, beamW * 2.8, beamW);
        g.lineStyle(2.4, col, 0.62 * beamPulse);
        g.lineBetween(iso.x, iso.y - 4, iso.x, iso.y - h);
        g.lineStyle(1.2, C.white, 0.35);
        g.lineBetween(iso.x, iso.y - 10, iso.x, iso.y - h * 0.82);
        // Pedestal ring.
        g.fillStyle(C.ironDark, 0.85);
        g.fillEllipse(iso.x, iso.y, 18, 8);
        g.lineStyle(1.8, col, 0.85);
        g.strokeEllipse(iso.x, iso.y, 18, 8);

        // D-18: floating raster item icon in a rarity frame (falls back to vector rarity pips).
        const px = iso.x;
        const py = iso.y - h - 8 + bob;
        const texKey = itemLootTextureKey(loot.item.baseId);
        if (this.textures.exists(texKey)) {
          const size = rarity === 'legendary' || rarity === 'set' ? 44 : rarity === 'rare' ? 40 : 36;
          const id = `loot-${loot.id}`;
          activeLoot.add(id);
          g.fillStyle(0x06070b, 0.82);
          g.fillRect(px - size / 2 - 3, py - size / 2 - 3, size + 6, size + 6);
          g.lineStyle(2, col, 0.92);
          g.strokeRect(px - size / 2 - 3, py - size / 2 - 3, size + 6, size + 6);
          g.lineStyle(1, C.white, 0.22);
          g.strokeRect(px - size / 2 - 1.5, py - size / 2 - 1.5, size + 3, size + 3);
          this.placeLootImage(id, texKey, px, py, 2003, size, 0.5, 0.5);
          // Soft warm highlight over the dark-plate item icon so it stays readable on dark ground.
          this.topGfx.fillStyle(0xffe8cc, 0.14);
          this.topGfx.fillRect(px - size / 2, py - size / 2, size, size);
        } else if (rarity === 'common') {
          g.fillStyle(col, 0.95);
          g.fillCircle(px, py, 3.2);
        } else if (rarity === 'magic') {
          drawDiamond(px, py, 4.6, col, true);
        } else if (rarity === 'rare') {
          drawDiamond(px - 5, py, 4.2, col, true);
          drawDiamond(px + 5, py, 4.2, col, true);
        } else if (rarity === 'legendary') {
          drawDiamond(px, py, 6, col, true);
          drawDiamond(px - 9.5, py + 1, 3.4, col, false);
          drawDiamond(px + 9.5, py + 1, 3.4, col, false);
        } else {
          drawDiamond(px - 7, py, 4, col, true);
          drawDiamond(px, py - 3, 4.6, col, true);
          drawDiamond(px + 7, py, 4, col, true);
        }
      }
    }
    for (const [id, img] of this.lootSprites) {
      if (activeLoot.has(id)) continue;
      img.destroy();
      this.lootSprites.delete(id);
    }
  }

  private drawFallenHero(sx: number, sy: number): void {
    const g = this.worldFxGfx;
    g.fillStyle(C.shadow, 0.55);
    g.fillEllipse(sx, sy + 2, 68, 28);
    // Fallen cloak
    fillPath(
      g,
      [
        { x: sx - 30, y: sy + 2 },
        { x: sx - 16, y: sy - 13 },
        { x: sx + 18, y: sy - 12 },
        { x: sx + 34, y: sy + 1 },
        { x: sx + 12, y: sy + 9 },
        { x: sx - 12, y: sy + 8 },
      ],
      C.ironLight,
      0.95,
    );
    // Crimson sash
    fillPath(
      g,
      [
        { x: sx - 12, y: sy - 8 },
        { x: sx + 16, y: sy - 6 },
        { x: sx + 18, y: sy + 1 },
        { x: sx - 10, y: sy - 1 },
      ],
      C.crimson,
      0.9,
    );
    // Fallen blade
    g.lineStyle(8, C.steel, 0.85);
    g.lineBetween(sx - 42, sy + 9, sx + 44, sy - 7);
    g.lineStyle(2.4, C.amberBright, 0.45);
    g.lineBetween(sx - 30, sy + 6, sx + 26, sy - 4);
    // Fallen tower shield
    fillPath(
      g,
      [
        { x: sx + 26, y: sy - 12 },
        { x: sx + 48, y: sy - 10 },
        { x: sx + 52, y: sy + 1 },
        { x: sx + 36, y: sy + 8 },
        { x: sx + 24, y: sy - 1 },
      ],
      0x2b323f,
    );
    strokeClosed(
      g,
      [
        { x: sx + 26, y: sy - 12 },
        { x: sx + 48, y: sy - 10 },
        { x: sx + 52, y: sy + 1 },
        { x: sx + 36, y: sy + 8 },
        { x: sx + 24, y: sy - 1 },
      ],
      C.brass,
      2.2,
      0.85,
    );
    // Dying embers
    for (let i = 0; i < 4; i += 1) {
      const a = this.visualTime * 2.2 + i * 1.6;
      g.fillStyle(C.amberBright, 0.55 + 0.35 * Math.sin(this.visualTime * 7 + i));
      g.fillCircle(sx - 18 + i * 13 + Math.sin(a) * 2, sy - 16 - (i % 2) * 6, 1.8);
    }
  }

  private enemyBarWidth(kind: EnemyKind): number {
    return kind === 'knight' || kind === 'hollowSentinel'
      ? 62
      : kind === 'furnaceKnight'
        ? 64
        : kind === 'archivist' || kind === 'eclipseAcolyte'
          ? 62
          : isBossEnemyKind(kind)
            ? 84
            : kind === 'briarhound'
              ? 48
              : kind === 'shrike'
                ? 40
                : kind === 'drowned'
                  ? 46
                  : kind === 'slaghusk'
                    ? 48
                    : 42;
  }

  private enemyBarHeight(kind: EnemyKind): number {
    return kind === 'knight' || kind === 'hollowSentinel'
      ? 132
      : kind === 'furnaceKnight'
        ? 150
        : kind === 'archivist' || kind === 'eclipseAcolyte'
          ? 146
          : isBossEnemyKind(kind)
            ? 200
            : kind === 'briarhound'
              ? 82
              : kind === 'shrike'
                ? 92
                : kind === 'drowned'
                  ? 92
                  : kind === 'slaghusk'
                    ? 104
                    : 86;
  }

  /** D-22 (A1): localized "Elite · Affix" name prefix above each living elite's HP bar. */
  private syncEliteLabels(): void {
    const t = makeT(getUiState().settings.locale);
    const seen = new Set<number>();
    for (const e of this.sim.enemies) {
      if (!e.elite || !e.affix || e.state === 'spawn') continue;
      seen.add(e.id);
      let label = this.eliteLabels.get(e.id);
      if (!label) {
        label = this.add
          .text(0, 0, '', {
            fontFamily: '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ffe0a3',
            stroke: '#07080c',
            strokeThickness: 3,
          })
          .setOrigin(0.5, 1)
          .setDepth(7000);
        this.eliteLabels.set(e.id, label);
      }
      const affix = ELITE_AFFIXES[e.affix];
      label.setText(`★ ${t('elite.prefix')} · ${t(affix.nameKey)}`);
      label.setColor(`#${affix.color.toString(16).padStart(6, '0')}`);
      const iso = isoProject(e.pos.x, e.pos.y);
      const h = this.enemyBarHeight(e.kind) * ELITE_TUNING.scaleMult;
      label.setPosition(Math.round(iso.x), Math.round(iso.y - h - 15));
      label.setVisible(true);
    }
    for (const [id, label] of this.eliteLabels) {
      if (!seen.has(id)) {
        label.destroy();
        this.eliteLabels.delete(id);
      }
    }
  }

  private drawOverlay(g: G): void {
    for (const e of this.sim.enemies) {
      if (e.state === 'spawn') continue;
      const iso = isoProject(e.pos.x, e.pos.y);
      // D-8 / CH4 art packs: dedicated enemy sprites are taller than the old thrall/knight placeholders
      // (drowned ~92px, slaghusk ~104px, archivist/eclipseAcolyte ~146px, furnaceKnight ~150px; hollowSentinel ~132px above the feet).
      const eliteScale = e.elite ? ELITE_TUNING.scaleMult : 1;
      const w = this.enemyBarWidth(e.kind) * eliteScale;
      const h = this.enemyBarHeight(e.kind) * eliteScale;

      // Boss HP lives in the DOM boss bar; other enemies keep the canvas bar.
      if (!isBossEnemyKind(e.kind) && e.hp < e.maxHp) {
        const x = iso.x - w / 2;
        const y = iso.y - h;
        const ratio = clamp(e.hp / e.maxHp, 0, 1);
        const barColor =
          e.kind === 'knight'
            ? 0xa679e3
            : e.kind === 'hollowSentinel'
              ? 0xc8c6e8
              : e.kind === 'archivist'
                ? 0x4fb8c6
                : e.kind === 'eclipseAcolyte'
                  ? 0x9a7ce0
                  : e.kind === 'furnaceKnight'
                    ? 0xe08a2e
                    : 0xc9524c;
        const edgeColor =
          e.kind === 'knight'
            ? C.brassLight
            : e.kind === 'hollowSentinel'
              ? 0xd8d6ff
              : e.kind === 'archivist'
                ? C.tealPale
                : e.kind === 'eclipseAcolyte'
                  ? 0xd0b8ff
                  : e.kind === 'furnaceKnight'
                    ? C.amberPale
                    : C.danger;
        g.fillStyle(0x06070b, 0.82);
        g.fillRect(x - 1.5, y - 1.5, w + 3, 8);
        g.fillStyle(barColor, 1);
        g.fillRect(x, y, w * ratio, 5);
        g.fillStyle(C.white, 0.22);
        g.fillRect(x, y, w * ratio, 1.6);
        g.lineStyle(1.2, edgeColor, 0.55);
        g.strokeRect(x - 1.5, y - 1.5, w + 3, 8);
      }

      // Oathfire Brand mark: pulsing violet diamond above the head (shape, not just colour).
      if (e.brandTimer > 0) {
        const pulse = 0.75 + 0.25 * Math.sin(this.visualTime * 9 + e.id);
        const cx = iso.x;
        const cy = iso.y - h - 17;
        const r = 7.5 * (0.9 + 0.1 * pulse);
        g.fillStyle(C.violetPale, 0.9 * pulse);
        g.beginPath();
        g.moveTo(cx, cy - r);
        g.lineTo(cx + r, cy);
        g.lineTo(cx, cy + r);
        g.lineTo(cx - r, cy);
        g.closePath();
        g.fillPath();
        g.fillStyle(C.gloam, 1);
        g.fillCircle(cx, cy, 2.6);
        g.lineStyle(1.5, C.white, 0.65 * pulse);
        g.beginPath();
        g.moveTo(cx, cy - r);
        g.lineTo(cx + r, cy);
        g.lineTo(cx, cy + r);
        g.lineTo(cx - r, cy);
        g.closePath();
        g.strokePath();
      }

      // Taunted: two upward chevrons flanking the head.
      if (e.tauntTimer > 0) {
        const cy = iso.y - h - 6;
        g.lineStyle(2.2, C.dangerBright, 0.9);
        for (const dx of [-12, 12]) {
          g.beginPath();
          g.moveTo(iso.x + dx - 4, cy + 3);
          g.lineTo(iso.x + dx, cy - 3);
          g.lineTo(iso.x + dx + 4, cy + 3);
          g.strokePath();
        }
      }

      // Hunter's Mark: teal ring with an upward notch (shape, not just colour).
      if (e.markTimer > 0) {
        const pulse = 0.75 + 0.25 * Math.sin(this.visualTime * 8 + e.id * 1.3);
        const mx = iso.x - 16;
        const my = iso.y - h - 18;
        g.lineStyle(2.2, C.teal, 0.95 * pulse);
        g.strokeCircle(mx, my, 6.5);
        g.lineBetween(mx, my - 9, mx, my - 3);
        g.lineBetween(mx - 3, my - 6, mx, my - 9);
        g.lineBetween(mx + 3, my - 6, mx, my - 9);
      }
      // Poison stacks: green droplets with one pip per stack.
      if (e.poisonStacks > 0) {
        for (let i = 0; i < e.poisonStacks; i += 1) {
          const px = iso.x - ((e.poisonStacks - 1) * 4) + i * 8;
          const py = iso.y - h - 6;
          g.fillStyle(C.poison, 0.92);
          g.fillCircle(px, py, 2.4);
          g.fillTriangle(px - 2, py - 1, px, py - 6, px + 2, py - 1);
        }
      }
      // Kindle stacks: ember pips over the head.
      if (e.kindleStacks > 0) {
        for (let i = 0; i < e.kindleStacks; i += 1) {
          const kx = iso.x - ((e.kindleStacks - 1) * 4.5) + i * 9;
          const ky = iso.y - h - 22;
          g.fillStyle(i % 2 === 0 ? C.ember : C.amberBright, 0.95);
          g.fillTriangle(kx - 3.4, ky + 2.5, kx, ky - 5, kx + 3.4, ky + 2.5);
        }
      }
      // Chilled: pale blue ring; frozen: ice diamond with cross.
      if (e.frozenTimer > 0) {
        const fx = iso.x + 16;
        const fy = iso.y - h - 18;
        g.fillStyle(C.frostPale, 0.95);
        g.fillTriangle(fx, fy - 8, fx + 6, fy, fx, fy + 8);
        g.fillTriangle(fx, fy - 8, fx - 6, fy, fx, fy + 8);
        g.lineStyle(1.4, C.frostDeep, 0.9);
        g.lineBetween(fx - 6, fy, fx + 6, fy);
        g.lineBetween(fx, fy - 8, fx, fy + 8);
      } else if (e.chillTimer > 0) {
        g.lineStyle(2, C.frost, 0.85);
        g.strokeCircle(iso.x + 16, iso.y - h - 18, 5.5);
        g.lineBetween(iso.x + 16 - 3, iso.y - h - 18, iso.x + 16 + 3, iso.y - h - 18);
      }
    }
  }

  /** Ground-projected persistent hazards added in P2D. */
  private drawHazardsGround(g: G, time: number): void {
    const sim = this.sim;
    const p = sim.player;

    // Cinderweaver Ashen Ward aura ring under the hero.
    if (!p.dead && p.ward > 0 && p.wardTimer > 0) {
      const pts = groundCircle(p.pos, 1.82, 30);
      const pulse = 0.5 + 0.2 * Math.sin(time * 7);
      fillPath(g, pts, C.frost, 0.05);
      strokeClosed(g, pts, C.frost, 2.2, pulse + 0.25);
    }

    // Gloamhunter Smoke Veil cloud: layered translucent puffs.
    for (const cloud of sim.smokeClouds) {
      const fade = clamp(Math.min(cloud.remaining / 0.6, (cloud.duration - cloud.remaining) / 0.2 + 0.2), 0, 1);
      fillPath(g, groundCircle(cloud.pos, cloud.radius, 30), C.smoke, 0.2 * fade);
      fillPath(g, groundCircle(cloud.pos, cloud.radius * 0.72, 24), C.steelDark, 0.22 * fade);
      fillPath(g, groundCircle(cloud.pos, cloud.radius * 0.42, 20), C.tealDeep, 0.16 * fade);
      for (let k = 0; k < 5; k += 1) {
        const a = time * 0.5 + k * 1.26;
        const r = cloud.radius * (0.25 + 0.14 * k);
        const c = isoProject(cloud.pos.x + Math.cos(a) * r, cloud.pos.y + Math.sin(a) * r);
        g.fillStyle(C.steelDark, 0.16 * fade);
        g.fillEllipse(c.x, c.y - 6, 22 + k * 4, 11 + k * 2);
      }
    }

    // Venom clouds (Venom Flask).
    for (const cloud of sim.poisonClouds) {
      const fade = clamp(Math.min(cloud.remaining / 0.6, (cloud.duration - cloud.remaining) / 0.3 + 0.15), 0, 1);
      const ring = groundCircle(cloud.pos, cloud.radius, 30);
      fillPath(g, ring, C.poisonDeep, 0.12 * fade);
      fillPath(g, groundCircle(cloud.pos, cloud.radius * 0.66, 24), C.poison, 0.09 * fade);
      for (let i = 0; i < 30; i += 3) {
        const seg = [ring[i] as Vec2, ring[(i + 1) % 30] as Vec2, ring[(i + 2) % 30] as Vec2];
        strokeOpen(g, seg, C.poison, 2.2, 0.5 * fade);
      }
      for (let k = 0; k < 3; k += 1) {
        const a = cloud.pos.x * 3 + k * 2.1 + time * 0.6;
        const r = cloud.radius * (0.3 + 0.2 * k);
        const b = isoProject(cloud.pos.x + Math.cos(a) * r, cloud.pos.y + Math.sin(a * 1.4) * r);
        const rise = (time * 22 + k * 13) % 26;
        g.fillStyle(C.poison, 0.5 * fade);
        g.fillCircle(b.x, b.y - 10 - rise * fade, 2.4 + (k % 2));
      }
    }

    // Rift Volley target zone while waves are incoming / lingering.
    for (const v of sim.volleys) {
      const ring = groundCircle(v.pos, v.radius, 34);
      const pulse = 0.55 + 0.25 * Math.sin(time * 10);
      fillPath(g, ring, C.tealDeep, 0.1);
      strokeClosed(g, ring, C.teal, 2.8, pulse);
      strokeClosed(g, groundCircle(v.pos, v.radius * 0.5, 24), C.tealPale, 1.8, 0.6 * pulse);
      const c = isoProject(v.pos.x, v.pos.y);
      g.lineStyle(2, C.tealPale, 0.7);
      g.lineBetween(c.x - 8, c.y, c.x + 8, c.y);
      g.lineBetween(c.x, c.y - 4, c.x, c.y + 4);
    }

    // Gloam Rift: swirl of gloam and ember with rotating arcs.
    for (const rift of sim.rifts) {
      const fade = clamp(Math.min(rift.remaining / 0.5, (rift.duration - rift.remaining) / 0.3 + 0.2), 0, 1);
      const outer = groundCircle(rift.pos, rift.radius, 36);
      fillPath(g, outer, C.gloam, 0.2 * fade);
      strokeClosed(g, outer, C.violet, 3, 0.8 * fade);
      for (let k = 0; k < 3; k += 1) {
        const rr = rift.radius * (0.32 + 0.24 * k);
        const pts = groundCircle(rift.pos, rr, 20);
        const off = Math.floor(time * 14 + k * 5) % 20;
        const seg = Array.from({ length: 7 }, (_, j) => pts[(j + off) % 20] as Vec2);
        strokeOpen(g, seg, k % 2 === 0 ? C.violetPale : C.ember, 2.4, 0.65 * fade);
      }
      const core = isoProject(rift.pos.x, rift.pos.y);
      g.fillStyle(C.violetDark, 0.55 * fade);
      g.fillEllipse(core.x, core.y, 34, 16);
      g.fillStyle(C.violetPale, 0.8 * fade);
      g.fillCircle(core.x, core.y - 2, 3.2 + Math.sin(time * 9) * 0.8);
    }

    // Meteor Sigil telegraphs (ring filling as the meteor falls).
    for (const b of sim.meteorBlasts) {
      const progress = clamp(1 - b.timer / Math.max(0.01, b.delay), 0, 1);
      const circlePts = groundCircle(b.pos, b.radius, 36);
      fillPath(g, circlePts, C.danger, 0.08 + 0.08 * progress);
      strokeClosed(g, circlePts, b.twin ? C.ember : C.amberBright, 2.8, 0.5 + 0.4 * progress);
      const filled = groundCircle(b.pos, Math.max(0.08, b.radius * progress), 30);
      fillPath(g, filled, C.ember, 0.16);
      strokeClosed(g, filled, C.amberPale, 2.2, 0.75);
      const cIso = isoProject(b.pos.x, b.pos.y);
      g.lineStyle(2.4, C.amberPale, 0.75);
      g.lineBetween(cIso.x - 9, cIso.y, cIso.x + 9, cIso.y);
      g.lineBetween(cIso.x, cIso.y - 4.5, cIso.x, cIso.y + 4.5);
      const fall = 1 - progress;
      g.lineStyle(3, C.ember, 0.75 * (0.4 + progress));
      g.lineBetween(cIso.x + 26 * fall, cIso.y - 210 * fall, cIso.x + 4 * fall, cIso.y - 34 * fall);
    }

    // D-5 / D-7 / D-8: boss attack telegraphs + fixed-point arena hazards (from the boss runtime).
    const boss = sim.boss;
    if (boss) {
      for (const z of boss.zones) {
        const progress = clamp(1 - z.timer / Math.max(0.01, z.delay), 0, 1);
        const fill =
          z.kind === 'toll'
            ? 0x4a9a9a
            : z.kind === 'tide'
              ? 0x2a8aa0
              : z.kind === 'forge'
                ? 0x9a4a1c
                : z.kind === 'eclipse'
                  ? 0x4a3a8a
                  : z.kind === 'nova'
                    ? 0x7a4fb0
                    : C.danger;
        const edge =
          z.kind === 'toll'
            ? C.frost
            : z.kind === 'tide'
              ? C.tealPale
              : z.kind === 'forge'
                ? C.amberBright
                : z.kind === 'eclipse'
                  ? 0xd0c0ff
                  : z.kind === 'nova'
                    ? C.violetPale
                    : C.dangerBright;
        const outer = groundCircle(z.pos, z.radius, 40);
        fillPath(g, outer, fill, 0.08 + 0.1 * progress);
        strokeClosed(g, outer, edge, z.kind === 'nova' ? 3.8 : 2.8, 0.5 + 0.4 * progress);
        const filled = groundCircle(z.pos, Math.max(0.08, z.radius * progress), 34);
        fillPath(g, filled, fill, 0.16);
        strokeClosed(g, filled, edge, 2.2, 0.8);
        const cIso = isoProject(z.pos.x, z.pos.y);
        g.lineStyle(2.4, edge, 0.8);
        if (z.kind === 'toll') {
          // Bell glyph: small bell arc over a clapper dot.
          g.strokeCircle(cIso.x, cIso.y - 2, 6.5);
          g.lineBetween(cIso.x - 4, cIso.y + 5, cIso.x + 4, cIso.y + 5);
          g.fillStyle(edge, 0.9);
          g.fillCircle(cIso.x, cIso.y + 9, 2.2);
        } else if (z.kind === 'tide') {
          // Tide glyph: two ripple arcs over a droplet dot.
          g.beginPath();
          g.arc(cIso.x, cIso.y + 2, 7.5, Math.PI * 1.12, Math.PI * 1.88);
          g.strokePath();
          g.beginPath();
          g.arc(cIso.x, cIso.y + 5, 5, Math.PI * 1.1, Math.PI * 1.9);
          g.strokePath();
          g.fillStyle(edge, 0.9);
          g.fillCircle(cIso.x, cIso.y - 1.5, 2.2);
        } else if (z.kind === 'forge') {
          // Forge glyph: venting flame triangle over an ember core.
          g.beginPath();
          g.moveTo(cIso.x, cIso.y - 8);
          g.lineTo(cIso.x + 7.5, cIso.y + 5);
          g.lineTo(cIso.x - 7.5, cIso.y + 5);
          g.closePath();
          g.strokePath();
          g.fillStyle(edge, 0.9);
          g.fillCircle(cIso.x, cIso.y + 1, 2.4);
        } else if (z.kind === 'eclipse') {
          // Eclipse glyph: bright crescent (a dark disc bites the right side) with a cold diamond glint.
          g.fillStyle(edge, 0.94);
          g.fillCircle(cIso.x, cIso.y, 7.8);
          g.fillStyle(0x140f28, 0.94);
          g.fillCircle(cIso.x + 3.4, cIso.y - 1.2, 6.8);
          g.fillStyle(edge, 0.95);
          g.fillCircle(cIso.x + 2.0, cIso.y + 1.0, 1.8);
        } else {
          g.lineBetween(cIso.x - 9, cIso.y, cIso.x + 9, cIso.y);
          g.lineBetween(cIso.x, cIso.y - 4.5, cIso.x, cIso.y + 4.5);
        }
      }
    }
  }

  /** Draw live projectiles above actors. */
  private drawProjectiles(g: G, time: number): void {
    for (const proj of this.sim.projectiles) {
      const tone = TONE_COLORS[proj.tone] ?? TONE_COLORS.bolt!;
      const iso = isoProject(proj.pos.x, proj.pos.y);
      if (proj.targetPos) {
        // Lobbed flask: landing reticle + arcing bottle.
        const total = Math.max(0.01, proj.totalDistance ?? 0.01);
        const f = clamp(proj.traveled / total, 0, 1);
        const arcH = Math.sin(f * Math.PI) * 92;
        strokeClosed(g, groundCircle(proj.targetPos, 1.1, 20), tone.edge, 2, 0.55);
        g.fillStyle(tone.glow, 0.75);
        g.fillCircle(iso.x, iso.y - 28 - arcH, 6.5);
        g.fillStyle(tone.core, 0.95);
        g.fillCircle(iso.x - 1.5, iso.y - 30 - arcH, 3);
        continue;
      }
      const back = proj.kind === 'piercingShot' ? 1.15 : 0.55;
      const tail = isoProject(proj.pos.x - proj.dir.x * back, proj.pos.y - proj.dir.y * back);
      g.lineStyle(proj.kind === 'piercingShot' ? 5 : 3.4, tone.glow, 0.45);
      g.lineBetween(tail.x, tail.y - 28, iso.x, iso.y - 28);
      g.lineStyle(proj.kind === 'piercingShot' ? 2.6 : 1.8, tone.edge, 0.95);
      g.lineBetween(tail.x, tail.y - 28, iso.x, iso.y - 28);
      const pulse = 0.75 + 0.25 * Math.sin((time + proj.id) * 22);
      g.fillStyle(tone.glow, 0.35 * pulse);
      g.fillCircle(iso.x, iso.y - 28, proj.kind === 'piercingShot' ? 9 : 6.5);
      g.fillStyle(tone.core, 0.98);
      g.fillCircle(iso.x, iso.y - 28, proj.kind === 'piercingShot' ? 4.2 : 3.2);
      g.fillStyle(C.shadow, 0.22);
      g.fillEllipse(iso.x, iso.y + 2, 10, 5);
    }
  }
}
