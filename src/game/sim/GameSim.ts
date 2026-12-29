import { ENEMIES, PLAYER, WAVES, waveComposition, waveDamageScale, waveHpScale } from '../../content/combat';
import {
  BELLWARDEN,
  BOSSES,
  CHAPTER_ENCOUNTERS,
  CHAPTER_INTERMISSION,
  bossDefForEnemyKind,
  bossDefForZone,
  isBossEnemyKind,
  isBossZone,
  isChapterZoneId,
  type BossDef,
} from '../../content/chapter';
import { nextChapterZone } from './chapter';
import type { ZoneId } from './hub';
import {
  computeBuildMods,
  createDefaultBuild,
  EMPTY_GEAR_STATS,
  type BuildMods,
  type BuildState,
  type GearStats,
} from '../../content/build';
import { SKILL_DEFS, type ActiveSkillId, type LoadoutSlot } from '../../content/skills';
import { classKit, type ClassKit } from '../../content/classes';
import { CINDER_KINDLE_STACKS, CINDER_SKILL_DEFS, type CinderSkillId } from '../../content/classes/cinderweaver';
import { GLOAM_SKILL_DEFS, type GloamSkillId } from '../../content/classes/gloamhunter';
import { enemyXp } from '../../content/progression';
import {
  ELITE_TUNING,
  EMBER_STREAK,
  emberStreakReward,
  rollEliteAffix,
  type EliteAffixId,
} from '../../content/elites';
import { SET_DROP_CHANCE } from '../../content/sets';
import { EXPLORATION, explorationForZone } from '../../content/exploration';
import { cycleDef, difficultyDef, type CycleDef, type DifficultyDef } from '../../content/difficulty';
import {
  PROVING_MILESTONE_EVERY,
  PROVING_RARE_TRIAL_CHANCE,
  PROVING_RARE_TRIAL_EVERY,
  PROVING_RARE_TRIAL_IDS,
  PROVING_TRIAL_EVERY,
  PROVING_TRIAL_IDS,
  emptyProvingTrialMods,
  provingTrialMods,
  provingTrialStacks as stackProvingTrials,
  type ProvingTrialId,
  type ProvingTrialMods,
} from '../../content/proving';
import { riftDepthMods, type RiftDepthMods, type RiftRun } from '../../content/rift';
import { riftModsFor, riftTotalWaves, type RiftCombatMods } from './rift';
import type { MaterialId } from '../../content/items';
import { generateItem, type ItemInstance } from './items';
import {
  ARENA,
  arenaForZone,
  collides,
  findPath,
  hasLineOfSight,
  moveWithCollision,
  type ArenaDef,
} from './arena';
import {
  Rng,
  clamp,
  dist,
  distanceToSegment,
  inCone,
  length,
  lerpVec,
  normalize,
  sub,
  type Vec2,
} from './math';
import type {
  BossAttackKind,
  BossPhase,
  BossRuntime,
  BossZone,
  BufferedAction,
  BurnPatch,
  CastSkill,
  ChestState,
  EnemyAttackKind,
  EnemyKind,
  EnemyState,
  EliteHazardState,
  FrameInput,
  InteractableState,
  GroundLoot,
  HitKind,
  MeteorBlastState,
  NoticeReason,
  PlayerAttackAction,
  PlayerState,
  PoisonCloudState,
  ProjectileKind,
  ProjectileState,
  ProjectileTone,
  RiftState,
  SimEvent,
  SimOptions,
  SmokeCloudState,
  VolleyState,
} from './types';

const DEG = Math.PI / 180;
/** D-19: shared neutral proving-trial multipliers (never mutated). */
const EMPTY_PROVING_MODS: ProvingTrialMods = emptyProvingTrialMods();
/** D-25 (D): shared neutral rift depth modifiers (never mutated). */
const EMPTY_RIFT_DEPTH: RiftDepthMods = riftDepthMods(0);

type SkillStartResult = { ok: true } | { ok: false; reason: NoticeReason };

const ACTION_SLOTS: Record<'skill2' | 'skill3' | 'skill4', LoadoutSlot> = {
  skill2: 'Q',
  skill3: 'E',
  skill4: 'R',
};

function emptyCooldowns(kit: ClassKit): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of kit.skillIds) out[id] = 0;
  return out;
}

function rotateVec(v: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

interface EnemyAttackSpec {
  windup: number;
  damage: number;
  recover: number;
  cooldown: number;
  triggerRange: number;
  knockback: number;
  range?: number;
  arcDeg?: number;
  radius?: number;
}

function enemyAttackSpec(attack: EnemyAttackKind): EnemyAttackSpec {
  if (attack === 'thrallSlash') return ENEMIES.thrall.slash;
  if (attack === 'knightCleave') return ENEMIES.knight.cleave;
  if (attack === 'knightSlam') return ENEMIES.knight.slam;
  if (attack === 'briarSlash') return ENEMIES.briarhound.bite;
  if (attack === 'shrikeCry') return ENEMIES.shrike.cry;
  if (attack === 'drownedSlash') return ENEMIES.drowned.slash;
  if (attack === 'archivistSlam') return ENEMIES.archivist.slam;
  if (attack === 'slagSlash') return ENEMIES.slaghusk.slash;
  if (attack === 'anvilSlam') return ENEMIES.furnaceKnight.slam;
  if (attack === 'sentinelSlash') return ENEMIES.hollowSentinel.slash;
  if (attack === 'eclipseSlam') return ENEMIES.eclipseAcolyte.slam;
  if (attack === 'bellSlam') return ENEMIES.bellwarden.slam;
  // Boss volley / nova / toll zones are resolved by the BossRuntime; these specs only feed recover timings.
  if (attack === 'bellVolley') {
    return {
      windup: BELLWARDEN.volley.windup,
      damage: BELLWARDEN.volley.damage,
      recover: BELLWARDEN.volley.recover,
      cooldown: BELLWARDEN.attackCooldown[1],
      triggerRange: 8,
      knockback: BELLWARDEN.volley.knockback,
      radius: BELLWARDEN.volley.radius,
    };
  }
  if (attack === 'bellNova') {
    return {
      windup: BELLWARDEN.nova.windup,
      damage: BELLWARDEN.nova.damage,
      recover: BELLWARDEN.nova.recover,
      cooldown: BELLWARDEN.attackCooldown[2],
      triggerRange: BELLWARDEN.nova.radius,
      knockback: BELLWARDEN.nova.knockback,
      radius: BELLWARDEN.nova.radius,
    };
  }
  return {
    windup: BELLWARDEN.hazards.warn,
    damage: BELLWARDEN.hazards.damage,
    recover: 0,
    cooldown: 0,
    triggerRange: 0,
    knockback: 0.4,
    radius: BELLWARDEN.hazards.radius,
  };
}

/** Enemy attacks that resolve as a ground circle (telegraphed at the hero's position) instead of a cone. */
function isCircleAttack(attack: EnemyAttackKind): boolean {
  return attack === 'knightSlam' || attack === 'archivistSlam' || attack === 'anvilSlam' || attack === 'eclipseSlam';
}

const EMPTY_INPUT: FrameInput = {
  move: { x: 0, y: 0 },
  aim: { x: 16, y: 10 },
  primaryHeld: false,
  secondaryHeld: false,
  actions: [],
};

interface DamageOpts {
  heavy: boolean;
  knockback: number;
  knockDir?: Vec2;
  stun: number;
  /** DoT ticks and secondary procs cannot crit. Defaults to true. */
  canCrit?: boolean;
  /** True when hit by an Oathfire-spending skill → detonates Oathfire Brand marks. */
  spendSkill?: boolean;
  /** Guaranteed critical hit (Shadow Leap / Shadow Strike). */
  forceCrit?: boolean;
  /** Additional critical multiplier applied when the hit crits. */
  critMultBonus?: number;
}

/**
 * Pure gameplay simulation. No Phaser imports: runs in Node tests and is
 * stepped by the renderer at a fixed 60 Hz.
 *
 * P2D: class-agnostic core (resource pool, loadout, cooldowns, projectiles,
 * statuses) with per-class kit logic dispatched on `this.kit.id`.
 */
export class GameSim {
  readonly arena: ArenaDef;
  readonly zoneId: ZoneId;
  readonly rng: Rng;

  time = 0;
  player: PlayerState;
  enemies: EnemyState[] = [];
  burnPatches: BurnPatch[] = [];
  projectiles: ProjectileState[] = [];
  poisonClouds: PoisonCloudState[] = [];
  smokeClouds: SmokeCloudState[] = [];
  rifts: RiftState[] = [];
  meteorBlasts: MeteorBlastState[] = [];
  volleys: VolleyState[] = [];
  /** D-22 (A1): elite gloam-pool hazards. */
  eliteHazards: EliteHazardState[] = [];
  /** D-24 (C): chapter exploration objects (shrine / spring / cursed chest / breakables). */
  interactables: InteractableState[] = [];
  loot: GroundLoot[] = [];
  chest: ChestState;
  /** D-22 (A3): Ember Streak chain counter / timer / best chain this run. */
  emberStreak = 0;
  emberStreakTimer = 0;
  emberStreakBest = 0;
  /** D-5: Bellwarden runtime (null outside the boss fight / after victory). */
  boss: BossRuntime | null = null;
  /** D-5: true once the final wave of a chapter zone has been cleared. */
  encounterCleared = false;

  wave = 1;
  waveState: 'intermission' | 'active' = 'intermission';
  waveTimer: number;
  kills = 0;
  aim: Vec2 = { x: 16, y: 10 };

  build: BuildState;
  mods: BuildMods;
  readonly difficulty: DifficultyDef;
  /** D-10: re-oath cycle scaling (1–3). */
  readonly cycleDef: CycleDef;
  /** D-10: Gloam Rift run config (null outside `zoneId === 'rift'`). */
  readonly rift: RiftRun | null;
  /** D-10: aggregated rift affix/tier modifiers (all 1/0 when not in a rift). */
  readonly riftMods: RiftCombatMods;
  /** D-25 (D): Rift 2.0 depth stacks chosen via the stability/deepen choice. */
  riftDepth = 0;
  /** D-25 (D): true while the sim waits for the hero to bank or deepen after an elite wave. */
  riftAwaitingChoice = false;
  /** D-19: proving-ground trial mutators gained on every 5th cleared wave (empty outside proving). */
  provingTrials: ProvingTrialId[] = [];
  private provingModsCache: ProvingTrialMods | null = null;
  /** D-25 (D): dedicated RNG stream for rare proving-trial rolls (keeps the main rng sequence intact). */
  private readonly provingRng: Rng;

  private readonly autoWaves: boolean;
  private events: SimEvent[] = [];
  private input: FrameInput = EMPTY_INPUT;
  private buffered: { action: BufferedAction; expiresAt: number }[] = [];
  private nextEnemyId = 1;
  private nextLootId = 1;
  private nextProjectileId = 1;
  private nextVolleyId = 1;
  private nextHazardId = 1;
  private volleyHits = new Map<number, Map<number, number>>();
  private pickupCheck: (item: ItemInstance) => boolean;
  /** D-22 (A1): dedicated RNG stream for elite rolls so normal wave pacing stays deterministic. */
  private readonly eliteRng: Rng;

  constructor(options: SimOptions = {}) {
    const seed = options.seed ?? ((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0);
    this.rng = new Rng(seed);
    this.eliteRng = new Rng((seed ^ 0x9e3779b9) >>> 0);
    this.provingRng = new Rng((seed ^ 0x51ed270b) >>> 0);
    this.zoneId = options.zoneId ?? 'proving';
    this.cycleDef = cycleDef(options.cycle ?? 1);
    this.rift = this.zoneId === 'rift' ? (options.rift ?? null) : null;
    this.riftMods = riftModsFor(this.rift);
    this.arena = options.arena ?? arenaForZone(this.rift ? this.rift.arenaId : this.zoneId);
    this.autoWaves = options.autoWaves ?? true;
    this.waveTimer = options.firstWaveDelay ?? WAVES.firstDelay;
    this.build = options.build ?? createDefaultBuild();
    this.mods = computeBuildMods(this.build, EMPTY_GEAR_STATS);
    this.difficulty = difficultyDef(options.difficulty);
    this.pickupCheck = options.pickupCheck ?? (() => true);
    const chestPos = this.arena.chestPos ?? ARENA.chestPos ?? { x: 13.6, y: 14.8 };
    this.chest = { pos: { ...chestPos }, opened: false, cooldown: 0 };
    this.player = this.makePlayer();
    this.interactables = this.buildInteractables();
  }

  /** D-24 (C): resolve per-zone exploration offsets into collision-free positions. */
  private buildInteractables(): InteractableState[] {
    const def = explorationForZone(this.zoneId);
    if (!def) return [];
    const start = this.arena.playerStart;
    const place = (ox: number, oy: number): Vec2 => {
      for (let ring = 0; ring <= 4; ring += 1) {
        for (let step = 0; step < 8; step += 1) {
          const angle = (step * Math.PI) / 4 + ring * 0.4;
          const x = clamp(start.x + ox + Math.cos(angle) * ring * 1.25, 1.2, this.arena.cols - 1.2);
          const y = clamp(start.y + oy + Math.sin(angle) * ring * 1.25, 1.2, this.arena.rows - 1.2);
          if (!collides(this.arena, x, y, 0.42)) return { x, y };
        }
      }
      return { ...start };
    };
    const list: InteractableState[] = [];
    const base = { used: false, cooldown: 0, cooldownTotal: 0 };
    if (def.shrine) {
      list.push({ ...base, id: 'shrine', kind: 'shrine', pos: place(def.shrineOffset.x, def.shrineOffset.y), radius: 1.15, cooldownTotal: EXPLORATION.shrineCooldown });
    }
    if (def.spring) {
      list.push({ ...base, id: 'spring', kind: 'spring', pos: place(def.springOffset.x, def.springOffset.y), radius: 1.3, cooldownTotal: EXPLORATION.springCooldown });
    }
    if (def.cursedChest) {
      list.push({ ...base, id: 'cursedChest', kind: 'cursedChest', pos: place(def.cursedOffset.x, def.cursedOffset.y), radius: 1.15 });
    }
    for (let i = 0; i < def.breakables; i += 1) {
      const off = def.breakableOffsets[i] ?? { x: 0, y: 0 };
      list.push({
        ...base,
        id: `breakable-${i}`,
        kind: 'breakable',
        pos: place(off.x, off.y),
        radius: 0.55,
        material: def.breakMaterial,
        materialAmount:
          def.breakMaterialAmount[0] +
          ((this.zoneId.length + i) % (def.breakMaterialAmount[1] - def.breakMaterialAmount[0] + 1)),
      });
    }
    return list;
  }

  /** D-5 / D-10: total waves in the current chapter zone or rift (0 elsewhere). */
  get chapterWavesTotal(): number {
    if (this.zoneId === 'rift') return this.rift ? riftTotalWaves(this.rift) : 0;
    return isChapterZoneId(this.zoneId) ? CHAPTER_ENCOUNTERS[this.zoneId].length : 0;
  }

  // D-19 — proving-ground trial mutators (all 1 outside `zoneId === 'proving'`).
  get provingMods(): ProvingTrialMods {
    if (this.zoneId !== 'proving' || this.provingTrials.length === 0) return EMPTY_PROVING_MODS;
    if (!this.provingModsCache) this.provingModsCache = provingTrialMods(this.provingTrials);
    return this.provingModsCache;
  }

  /** D-19: active proving trials collapsed into ordered stacks for HUD badges. */
  getProvingTrialStacks(): { id: ProvingTrialId; stacks: number }[] {
    return this.zoneId === 'proving' ? stackProvingTrials(this.provingTrials) : [];
  }

  /** D-19: next wave that drops a proving milestone cache (null outside the proving ground). */
  getNextProvingMilestone(): number | null {
    if (this.zoneId !== 'proving') return null;
    return Math.max(PROVING_MILESTONE_EVERY, Math.ceil(this.wave / PROVING_MILESTONE_EVERY) * PROVING_MILESTONE_EVERY);
  }

  /** D-25 (D): active rift depth-stack modifiers (neutral outside rifts or at depth 0). */
  private get depthMods(): RiftDepthMods {
    return this.zoneId === 'rift' && this.riftDepth > 0 ? riftDepthMods(this.riftDepth) : EMPTY_RIFT_DEPTH;
  }

  // D-10 — effective scaling getters (difficulty × cycle × rift tier/affixes × D-19 proving trials × D-25 depth).
  private get enemyHpMult(): number {
    return (
      this.difficulty.enemyHpMult *
      this.cycleDef.enemyHpMult *
      this.riftMods.enemyHpMult *
      this.provingMods.enemyHpMult *
      this.depthMods.enemyHpMult
    );
  }

  private get enemyDmgMult(): number {
    return (
      this.difficulty.enemyDmgMult *
      this.cycleDef.enemyDmgMult *
      this.riftMods.enemyDmgMult *
      this.provingMods.enemyDmgMult *
      this.depthMods.enemyDmgMult
    );
  }

  private get rewardMult(): number {
    return (
      this.difficulty.rewardMult * this.cycleDef.rewardMult * this.riftMods.rewardMult * this.depthMods.rewardMult
    );
  }

  private get lootIlvlBonus(): number {
    return this.cycleDef.lootIlvlBonus + this.riftMods.lootIlvlBonus + this.depthMods.lootIlvlBonus;
  }

  /** D-5: the live Bellwarden enemy, if the boss fight is running. */
  getBossEnemy(): EnemyState | undefined {
    if (!this.boss) return undefined;
    return this.enemies.find((e) => e.id === this.boss?.enemyId && !e.dead);
  }

  /** The active class kit for the current build. */
  get kit(): ClassKit {
    return classKit(this.build.classId);
  }

  /** Bag-space predicate used before picking up a ground item. */
  setPickupCheck(check: (item: ItemInstance) => boolean): void {
    this.pickupCheck = check;
  }

  /** Apply a new loadout / talent / gear configuration to the live simulation. */
  setBuild(build: BuildState, gear: GearStats = EMPTY_GEAR_STATS): void {
    const prevMaxHp = this.player.maxHp;
    const prevMaxRes = this.player.maxResource;
    const wasDead = this.player.dead;
    this.build = build;
    this.mods = computeBuildMods(build, gear);
    const p = this.player;
    const kit = this.kit;
    const nextMaxHp = Math.round(PLAYER.maxHp * this.mods.maxHpMult + this.mods.maxHpFlat);
    const nextMaxRes = kit.resource.max + this.mods.maxResourceBonus;
    if (!wasDead) {
      if (nextMaxHp > prevMaxHp) p.hp = Math.min(nextMaxHp, p.hp + (nextMaxHp - prevMaxHp));
      p.hp = Math.min(p.hp, nextMaxHp);
    }
    if (nextMaxRes > prevMaxRes) p.resource = Math.min(nextMaxRes, p.resource + (nextMaxRes - prevMaxRes));
    p.resource = Math.min(p.resource, nextMaxRes);
    p.maxHp = nextMaxHp;
    p.maxResource = nextMaxRes;
    // Ensure every skill of the (possibly changed) kit has a cooldown slot.
    for (const id of kit.skillIds) {
      if (typeof p.cooldowns[id] !== 'number') p.cooldowns[id] = 0;
    }
    p.guardReduction = clamp(SKILL_DEFS.bulwarkAdvance.guardReduction + this.mods.fx.guardReductionBonus, 0, 0.9);
  }

  private makePlayer(): PlayerState {
    const kit = this.kit;
    const maxHp = Math.round(PLAYER.maxHp * this.mods.maxHpMult + this.mods.maxHpFlat);
    const maxResource = kit.resource.max + this.mods.maxResourceBonus;
    return {
      pos: { ...this.arena.playerStart },
      facing: normalize({ x: 1, y: -1 }),
      radius: PLAYER.radius,
      hp: maxHp,
      maxHp,
      resource: Math.min(maxResource, kit.resource.starting),
      maxResource,
      guardTimer: 0,
      guardReduction: SKILL_DEFS.bulwarkAdvance.guardReduction,
      unbrokenTimer: 0,
      unbrokenReduction: 0,
      lastStandCooldown: 0,
      iframes: 0,
      action: { kind: 'idle' },
      cooldowns: emptyCooldowns(kit),
      dodgeCharges: PLAYER.dodge.charges,
      dodgeRecharge: 0,
      potions: PLAYER.potion.charges,
      potionCooldown: 0,
      hitFlash: 0,
      lastCombatTime: 0,
      dead: false,
      movePhase: 0,
      stealthTimer: 0,
      stealthDuration: 0,
      smokeCritTimer: 0,
      ward: 0,
      wardTimer: 0,
      wardAbsorbed: 0,
      wardAuraTimer: 0,
      rebirthCooldown: 0,
    };
  }

  // -------------------------------------------------------------------------
  // Public helpers
  // -------------------------------------------------------------------------

  drainEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  // -------------------------------------------------------------------------
  // Modifier helpers (variant fx & talent stats of the active kit)
  // -------------------------------------------------------------------------

  private fxNum(key: string): number {
    return this.mods.variantFx[key] ?? 0;
  }

  private fxFlag(key: string): boolean {
    return this.mods.variantFlags[key] === true;
  }

  private tn(stat: string): number {
    return this.mods.talentStats[stat] ?? 0;
  }

  getSkillCooldownTotal(id: string): number {
    const kit = this.kit;
    if (kit.id === 'ironbound') {
      const fx = this.mods.fx;
      const def = SKILL_DEFS[id as ActiveSkillId];
      if (!def) return 1;
      let cd: number = def.cooldown;
      switch (id) {
        case 'rivingArc':
          cd += fx.arcCooldownBonus;
          break;
        case 'bulwarkAdvance':
          cd += fx.bulwarkCooldownBonus + this.mods.bulwarkCooldownBonus;
          break;
        case 'oathfireBrand':
          cd += fx.brandCooldownBonus;
          break;
        case 'gravebreaker':
          cd += fx.gravebreakerCooldownBonus;
          break;
        case 'unbroken':
          if (this.mods.unbrokenCapstone) cd -= 2;
          break;
        default:
          break;
      }
      return Math.max(1, cd);
    }
    if (kit.id === 'gloamhunter') {
      const def = GLOAM_SKILL_DEFS[id as GloamSkillId];
      if (!def) return 1;
      let cd: number = def.cooldown;
      switch (id) {
        case 'piercingShot':
          cd += this.fxNum('pierceCooldownBonus');
          break;
        case 'fanOfThorns':
          cd += this.fxNum('fanCooldownBonus');
          break;
        case 'huntersMark':
          cd += this.fxNum('markCooldownBonus');
          break;
        case 'smokeVeil':
          cd += this.fxNum('smokeCooldownBonus') + (this.tn('ghostForm') > 0 ? -2 : 0);
          break;
        default:
          break;
      }
      return Math.max(1, cd);
    }
    // Cinderweaver
    const def = CINDER_SKILL_DEFS[id as CinderSkillId];
    if (!def) return 1;
    let cd: number = def.cooldown;
    switch (id) {
      case 'kindle':
        if (this.tn('eternalFlame') > 0) cd -= 1.5;
        break;
      case 'frostveilNova':
        if (this.tn('winterDomain') > 0) cd -= 2;
        break;
      case 'meteorSigil':
        cd += this.fxNum('meteorCooldownBonus');
        break;
      case 'gloamRift':
        cd += this.fxNum('riftCooldownBonus');
        break;
      default:
        break;
    }
    return Math.max(1, cd);
  }

  getSkillCost(id: string): number {
    const kit = this.kit;
    if (kit.id === 'ironbound') {
      const fx = this.mods.fx;
      const def = SKILL_DEFS[id as ActiveSkillId];
      if (!def) return 0;
      switch (id) {
        case 'bulwarkAdvance':
          return Math.max(0, def.cost + fx.bulwarkCostBonus);
        case 'unbroken':
          return Math.max(0, def.cost + fx.unbrokenCostBonus);
        case 'gravebreaker':
          return Math.max(0, def.cost + fx.gravebreakerCostBonus);
        default:
          return def.cost;
      }
    }
    if (kit.id === 'gloamhunter') {
      const def = GLOAM_SKILL_DEFS[id as GloamSkillId];
      if (!def) return 0;
      switch (id) {
        case 'piercingShot':
          return Math.max(0, def.cost + this.fxNum('pierceCostBonus'));
        case 'fanOfThorns':
          return Math.max(0, def.cost + this.fxNum('fanCostBonus'));
        default:
          return def.cost;
      }
    }
    const def = CINDER_SKILL_DEFS[id as CinderSkillId];
    if (!def) return 0;
    switch (id) {
      case 'kindle':
        return Math.max(0, def.cost + this.fxNum('kindleCostBonus'));
      case 'gloamRift':
        return Math.max(0, def.cost + this.fxNum('riftCostBonus'));
      default:
        return def.cost;
    }
  }

  getDodgeRechargeTotal(): number {
    return PLAYER.dodge.recharge * this.mods.dodgeRechargeMult;
  }

  getPotionHeal(): number {
    return Math.round(PLAYER.potion.heal * this.mods.potionHealMult * this.riftMods.potionHealMult);
  }

  /** Spawn an enemy directly. Useful for tests and scripted encounters. */
  spawnEnemy(
    kind: EnemyKind,
    pos: Vec2,
    wave = this.wave,
    spawnDelay = 0,
    emitEvent = true,
    opts: { elite?: boolean; affix?: EliteAffixId } = {},
  ): EnemyState {
    const def = ENEMIES[kind];
    const elite = Boolean(opts.elite);
    const affix: EliteAffixId | null = elite ? (opts.affix ?? rollEliteAffix(this.eliteRng)) : null;
    const hp = Math.round(
      def.hp * waveHpScale(wave, kind) * this.enemyHpMult * (elite ? ELITE_TUNING.hpMult : 1),
    );
    const enemy: EnemyState = {
      id: this.nextEnemyId,
      kind,
      pos: { x: pos.x, y: pos.y },
      facing: normalize(sub(this.player.pos, pos)),
      radius: def.radius * (elite ? ELITE_TUNING.radiusMult : 1),
      hp,
      maxHp: hp,
      speed: def.speed * (elite ? ELITE_TUNING.speedMult : 1),
      state: spawnDelay > 0 ? 'spawn' : 'chase',
      stateTimer: 0,
      spawnTimer: spawnDelay,
      attackCooldown: 0.45,
      attackKind: null,
      slamCenter: null,
      telegraph: null,
      path: [],
      pathIndex: 0,
      repathTimer: 0,
      pathTarget: { x: pos.x, y: pos.y },
      hitFlash: 0,
      movePhase: 0,
      brandTimer: 0,
      tauntTimer: 0,
      slowTimer: 0,
      slowMult: 1,
      markTimer: 0,
      poisonStacks: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      kindleStacks: 0,
      kindleTimer: 0,
      chillTimer: 0,
      chillSlowMult: 1,
      frozenTimer: 0,
      elite,
      affix,
      affixTimer: elite && (affix === 'gloamPool' || affix === 'summon') ? 2.4 : 0,
      affixCooldown: 0,
      affixTriggered: false,
      dead: false,
    };
    this.nextEnemyId += 1;
    this.enemies.push(enemy);
    if (emitEvent) {
      this.events.push({ type: 'spawn', enemyId: enemy.id, kind, pos: { ...pos }, delay: spawnDelay });
      if (elite && affix) {
        this.events.push({ type: 'elite-spawn', enemyId: enemy.id, kind, affix, pos: { ...pos } });
      }
    }
    return enemy;
  }

  /** D-22: preferred elite target in a wave — the last regular enemy (usually the heaviest). */
  private pickEliteIndex(kinds: EnemyKind[]): number {
    return kinds.length > 0 ? kinds.length - 1 : -1;
  }

  getEnemyById(id: number): EnemyState | undefined {
    return this.enemies.find((e) => e.id === id);
  }

  // -------------------------------------------------------------------------
  // Main step
  // -------------------------------------------------------------------------

  step(dt: number, input: FrameInput): void {
    if (dt <= 0) return;

    this.input = input;
    this.aim = { x: input.aim.x, y: input.aim.y };
    this.time += dt;

    // Queue edge-triggered actions. Potions resolve at once.
    for (const action of input.actions) {
      if (action === 'potion') {
        this.tryDrinkPotion();
        continue;
      }
      if (this.buffered.length >= 3) this.buffered.shift();
      this.buffered.push({ action, expiresAt: this.time + PLAYER.buffering });
    }
    this.buffered = this.buffered.filter((entry) => entry.expiresAt >= this.time);

    this.tickPlayerTimers(dt);

    if (this.player.dead) return;

    this.processBuffered();

    if (this.player.action.kind === 'idle' && !this.player.dead) {
      this.updateIdleIntent(input, dt);
    }
    if (!this.player.dead) {
      this.updatePlayerAction(dt);
    }
    if (!this.player.dead) {
      this.updateInteractables(dt);
    }
    if (!this.player.dead) {
      this.updateWaves(dt);
    }
    if (!this.player.dead) {
      this.updateEnemies(dt);
      this.resolveBodyOverlaps();
    }
    this.updateEliteHazards(dt);
    this.updateBurnPatches(dt);
    this.updateProjectiles(dt);
    this.updateVolleys(dt);
    this.updatePoisonClouds(dt);
    this.updateRifts(dt);
    this.updateMeteorBlasts(dt);
    this.updateSmokeClouds(dt);
    this.updateWard(dt);
    this.updateLoot(dt);
    this.cleanupDead();
    this.checkWaveClear();
  }

  private emit(event: SimEvent): void {
    this.events.push(event);
  }

  private notice(reason: NoticeReason): void {
    this.events.push({ type: 'notice', reason });
  }

  private get moveSpeed(): number {
    return PLAYER.speed * this.mods.moveSpeedMult;
  }

  private tickPlayerTimers(dt: number): void {
    const p = this.player;
    // D-22 (A3): Ember Streak expires after a short kill-less window.
    if (this.emberStreak > 0) {
      this.emberStreakTimer -= dt;
      if (this.emberStreakTimer <= 0) {
        this.emberStreak = 0;
        this.emberStreakTimer = 0;
      }
    }
    // Ghost Form capstone: cooldowns tick faster while stealthed.
    const ghost = this.kit.id === 'gloamhunter' && this.tn('ghostForm') > 0 && p.stealthTimer > 0;
    const cdRate = this.mods.cooldownRate * (ghost ? 1.4 : 1);
    for (const id of Object.keys(p.cooldowns)) {
      const cur = p.cooldowns[id] ?? 0;
      if (cur > 0) p.cooldowns[id] = Math.max(0, cur - dt * cdRate);
    }
    p.guardTimer = Math.max(0, p.guardTimer - dt);
    p.unbrokenTimer = Math.max(0, p.unbrokenTimer - dt);
    p.lastStandCooldown = Math.max(0, p.lastStandCooldown - dt);
    p.rebirthCooldown = Math.max(0, p.rebirthCooldown - dt);
    p.iframes = Math.max(0, p.iframes - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.potionCooldown = Math.max(0, p.potionCooldown - dt);
    p.stealthTimer = Math.max(0, p.stealthTimer - dt);
    p.smokeCritTimer = Math.max(0, p.smokeCritTimer - dt);

    if (p.dodgeCharges < PLAYER.dodge.charges) {
      p.dodgeRecharge -= dt;
      if (p.dodgeRecharge <= 0) {
        p.dodgeCharges += 1;
        p.dodgeRecharge = p.dodgeCharges < PLAYER.dodge.charges ? this.getDodgeRechargeTotal() : 0;
      }
    }

    // Class resource: Oathfire decays out of combat; Focus / Ember regenerate.
    const res = this.kit.resource;
    const sinceCombat = this.time - p.lastCombatTime;
    if (res.regenPerSec > 0 || res.regenOutOfCombatPerSec > 0) {
      let rate = res.regenPerSec;
      if (sinceCombat >= res.regenDelay) rate += res.regenOutOfCombatPerSec;
      if (rate !== 0) {
        p.resource = clamp(
          p.resource + rate * this.mods.resourceGainMult * this.riftMods.resourceRegenMult * dt,
          0,
          p.maxResource,
        );
      }
    } else if (res.decayPerSec > 0 && sinceCombat > res.decayDelay) {
      p.resource = Math.max(0, p.resource - res.decayPerSec * dt);
    }
  }

  // -------------------------------------------------------------------------
  // Player actions & buffered input
  // -------------------------------------------------------------------------

  private processBuffered(): void {
    const p = this.player;
    for (let i = 0; i < this.buffered.length; ) {
      const entry = this.buffered[i] as { action: BufferedAction; expiresAt: number };
      if (entry.expiresAt < this.time) {
        this.buffered.splice(i, 1);
        continue;
      }

      if (entry.action === 'dodge') {
        if (
          p.action.kind === 'bulwark' ||
          p.action.kind === 'gravebreaker' ||
          p.action.kind === 'dodge' ||
          p.action.kind === 'unbroken' ||
          p.action.kind === 'veil'
        ) {
          i += 1;
          continue;
        }
        const res = this.tryStartDodge(this.input);
        if (!res.ok) this.notice(res.reason);
        this.buffered.splice(i, 1);
        if (p.action.kind !== 'idle') break;
        continue;
      }

      if (p.action.kind !== 'idle') {
        i += 1;
        continue;
      }

      const slot = ACTION_SLOTS[entry.action as 'skill2' | 'skill3' | 'skill4'];
      const skillId = this.build.loadout[slot];
      const res = this.tryStartSkill(skillId, this.input.aim);
      if (!res.ok) this.notice(res.reason);
      this.buffered.splice(i, 1);
      if (p.action.kind !== 'idle') break;
    }
  }

  private tryDrinkPotion(): void {
    const p = this.player;
    if (p.dead) return;
    if (p.potions <= 0) {
      this.notice('noPotions');
      return;
    }
    if (p.potionCooldown > 0) {
      this.notice('cooldown');
      return;
    }
    p.potions -= 1;
    p.potionCooldown = PLAYER.potion.cooldown;
    const heal = this.getPotionHeal();
    const healed = Math.min(heal, p.maxHp - p.hp);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    this.emit({ type: 'potion', pos: { ...p.pos }, amount: healed });
  }

  /** Direction toward the cursor, or the current facing when the cursor is on the player. */
  private aimDir(aim: Vec2): Vec2 {
    const p = this.player;
    const delta = sub(aim, p.pos);
    if (length(delta) > 0.12) return normalize(delta);
    return { ...p.facing };
  }

  private tryStartBasic(facing: Vec2): SkillStartResult {
    const p = this.player;
    if (p.action.kind !== 'idle') return { ok: false, reason: 'cooldown' };
    p.facing = normalize(facing);
    if (length(p.facing) < 0.01) p.facing = normalize({ x: 1, y: -1 });
    const def = this.kit.basic;

    // Gloamhunter stealth rules: striking from stealth breaks it; Shadow Strike
    // and Shadow Leap turn the first basic attack into a guaranteed crit.
    let forceCrit = false;
    let critBonus = 0;
    if (p.stealthTimer > 0) {
      if (this.tn('stealthCrit') > 0) forceCrit = true;
      this.breakStealth();
    }
    if (p.smokeCritTimer > 0 && this.fxFlag('smokeCrit')) {
      forceCrit = true;
      critBonus = 0.4;
      p.smokeCritTimer = 0;
    }

    p.action = {
      kind: 'attack',
      skill: 'basic',
      timer: 0,
      hitAt: def.hitAt,
      endAt: def.endAt,
      hitDone: false,
      facing: { ...p.facing },
      forceCrit,
      critBonus,
    };
    p.lastCombatTime = this.time;
    this.emit({ type: 'cast', skill: 'basic', pos: { ...p.pos }, facing: { ...p.facing } });
    return { ok: true };
  }

  /** Single entry point for all loaded active skills (RMB / Q / E / R slots). */
  private tryStartSkill(skillId: string, aim: Vec2): SkillStartResult {
    const p = this.player;
    if (p.action.kind !== 'idle') return { ok: false, reason: 'cooldown' };
    if (!this.kit.skillIds.includes(skillId)) return { ok: false, reason: 'locked' };
    if ((p.cooldowns[skillId] ?? 0) > 0) return { ok: false, reason: 'cooldown' };
    const cost = this.getSkillCost(skillId);
    if (p.resource < cost) return { ok: false, reason: 'noResource' };
    if (this.kit.id === 'ironbound') return this.tryStartIronboundSkill(skillId as ActiveSkillId, aim, cost);
    if (this.kit.id === 'gloamhunter') return this.tryStartGloamSkill(skillId as GloamSkillId, aim, cost);
    return this.tryStartCinderSkill(skillId as CinderSkillId, aim, cost);
  }

  /** Ironbound active skills (P2A behaviour, unchanged besides the generic resource field). */
  private tryStartIronboundSkill(skillId: ActiveSkillId, aim: Vec2, cost: number): SkillStartResult {
    const p = this.player;
    const fx = this.mods.fx;

    switch (skillId) {
      case 'rivingArc':
      case 'oathfireBrand':
      case 'cinderSweep': {
        const def = SKILL_DEFS[skillId];
        const dir = this.aimDir(aim);
        p.facing = length(dir) > 0.01 ? normalize(dir) : normalize({ x: 1, y: -1 });
        p.resource -= cost;
        p.cooldowns[skillId] = this.getSkillCooldownTotal(skillId);
        p.action = {
          kind: 'attack',
          skill: skillId,
          timer: 0,
          hitAt: def.hitAt,
          endAt: def.endAt,
          hitDone: false,
          facing: { ...p.facing },
        };
        p.lastCombatTime = this.time;
        this.emit({ type: 'cast', skill: skillId, pos: { ...p.pos }, facing: { ...p.facing } });
        if (cost > 0) this.onOathSkillSpent();
        return { ok: true };
      }
      case 'bulwarkAdvance': {
        const def = SKILL_DEFS.bulwarkAdvance;
        const dir = this.aimDir(aim);
        p.resource -= cost;
        p.cooldowns.bulwarkAdvance = this.getSkillCooldownTotal('bulwarkAdvance');
        p.guardTimer = def.guardDuration + fx.guardDurationBonus;
        p.guardReduction = clamp(def.guardReduction + fx.guardReductionBonus, 0, 0.9);
        p.facing = { ...dir };
        p.action = {
          kind: 'bulwark',
          timer: 0,
          dashDuration: def.dashDuration,
          recoverDuration: def.recoverDuration,
          dir,
          hitIds: new Set<number>(),
          trailDone: false,
        };
        p.lastCombatTime = this.time;
        this.emit({ type: 'cast', skill: 'bulwarkAdvance', pos: { ...p.pos }, facing: { ...dir } });
        this.emit({ type: 'guard', pos: { ...p.pos } });
        if (cost > 0) this.onOathSkillSpent();
        return { ok: true };
      }
      case 'gravebreaker': {
        const def = SKILL_DEFS.gravebreaker;
        const toAim = sub(aim, p.pos);
        const len = length(toAim);
        const dir = len > 0.15 ? normalize(toAim) : { ...p.facing };
        const target = this.findLandingPoint(dir, len);

        p.resource -= cost;
        p.cooldowns.gravebreaker = this.getSkillCooldownTotal('gravebreaker');
        p.facing = { ...dir };
        p.action = {
          kind: 'gravebreaker',
          timer: 0,
          jumpDuration: def.jumpDuration,
          recoverDuration: def.recoverDuration,
          from: { ...p.pos },
          to: target,
          dir,
          landed: false,
        };
        p.lastCombatTime = this.time;
        this.emit({ type: 'cast', skill: 'gravebreaker', pos: { ...p.pos }, facing: { ...dir } });
        if (cost > 0) this.onOathSkillSpent();
        return { ok: true };
      }
      case 'unbroken': {
        const def = SKILL_DEFS.unbroken;
        p.resource -= cost;
        p.cooldowns.unbroken = this.getSkillCooldownTotal('unbroken');
        p.facing = this.aimDir(aim);
        p.action = { kind: 'unbroken', timer: 0, duration: def.castDuration };
        p.lastCombatTime = this.time;
        this.emit({ type: 'cast', skill: 'unbroken', pos: { ...p.pos }, facing: { ...p.facing } });
        this.applyUnbroken();
        if (cost > 0) this.onOathSkillSpent();
        return { ok: true };
      }
      default:
        return { ok: false, reason: 'locked' };
    }
  }

  /** Gloamhunter active skills: commit resource + cooldown, then start the cast action. */
  private tryStartGloamSkill(skillId: GloamSkillId, aim: Vec2, cost: number): SkillStartResult {
    const p = this.player;

    if (skillId === 'huntersMark') {
      const markDef = GLOAM_SKILL_DEFS.huntersMark;
      const target = this.pickMarkTarget(aim);
      if (!target) return { ok: false, reason: 'noTarget' };
      this.breakStealthIfAny('skill');
      p.resource -= cost;
      p.cooldowns.huntersMark = this.getSkillCooldownTotal('huntersMark');
      p.facing = normalize(sub(target.pos, p.pos));
      p.action = {
        kind: 'attack', skill: 'huntersMark', timer: 0, hitAt: markDef.hitAt, endAt: markDef.endAt, hitDone: false,
        facing: { ...p.facing }, aim: { ...target.pos },
      };
      p.lastCombatTime = this.time;
      this.emit({ type: 'cast', skill: 'huntersMark', pos: { ...p.pos }, facing: { ...p.facing } });
      return { ok: true };
    }

    if (skillId === 'smokeVeil') {
      const veilDef = GLOAM_SKILL_DEFS.smokeVeil;
      this.breakStealthIfAny('skill');
      const dir = this.aimDir(aim);
      const distance = veilDef.distance + this.fxNum('smokeDistanceBonus');
      p.resource -= cost;
      p.cooldowns.smokeVeil = this.getSkillCooldownTotal('smokeVeil');
      p.facing = { ...dir };
      if (this.tn('smokeEvade') > 0) {
        p.iframes = Math.max(p.iframes, 0.6);
        p.dodgeCharges = Math.min(PLAYER.dodge.charges, p.dodgeCharges + 1);
      }
      const talent = this.tn('smokeDurationBonus');
      const cloudDuration = veilDef.cloudDuration + this.fxNum('smokeDurationBonus') + talent;
      const slowBonus = this.fxNum('smokeSlow');
      const cloudSlowMult =
        slowBonus > 0 ? 1 - slowBonus : this.tn('smokeCloudSlow') > 0 ? veilDef.cloudSlowMult : 1;
      this.smokeClouds.push({
        pos: { ...p.pos },
        radius: veilDef.cloudRadius,
        remaining: cloudDuration,
        duration: cloudDuration,
        slowMult: cloudSlowMult,
      });
      this.emit({ type: 'smoke-cloud', pos: { ...p.pos }, radius: veilDef.cloudRadius, duration: cloudDuration });
      const stealth = veilDef.stealthDuration + this.fxNum('smokeStealthBonus') + talent;
      p.stealthTimer = Math.max(p.stealthTimer, stealth);
      p.stealthDuration = Math.max(p.stealthDuration, stealth);
      if (this.fxFlag('smokeCrit')) p.smokeCritTimer = 4;
      p.action = {
        kind: 'veil', timer: 0, dashDuration: veilDef.dashDuration, recoverDuration: veilDef.recoverDuration, dir, distance,
      };
      p.lastCombatTime = this.time;
      this.emit({ type: 'cast', skill: 'smokeVeil', pos: { ...p.pos }, facing: { ...dir } });
      return { ok: true };
    }

    // Cast-time offensive skills aimed with the cursor.
    const def = GLOAM_SKILL_DEFS[skillId];
    this.breakStealthIfAny('skill');
    const dir = this.aimDir(aim);
    p.facing = length(dir) > 0.01 ? normalize(dir) : normalize({ x: 1, y: -1 });
    p.resource -= cost;
    p.cooldowns[skillId] = this.getSkillCooldownTotal(skillId);
    p.action = {
      kind: 'attack',
      skill: skillId,
      timer: 0,
      hitAt: def.hitAt,
      endAt: def.endAt,
      hitDone: false,
      facing: { ...p.facing },
      aim: { ...aim },
    };
    p.lastCombatTime = this.time;
    this.emit({ type: 'cast', skill: skillId, pos: { ...p.pos }, facing: { ...p.facing } });
    return { ok: true };
  }

  /** Cinderweaver active skills. */
  private tryStartCinderSkill(skillId: CinderSkillId, aim: Vec2, cost: number): SkillStartResult {
    const p = this.player;
    const def = CINDER_SKILL_DEFS[skillId];
    this.breakStealthIfAny('skill');
    const dir = this.aimDir(aim);
    p.facing = length(dir) > 0.01 ? normalize(dir) : normalize({ x: 1, y: -1 });
    p.resource -= cost;
    p.cooldowns[skillId] = this.getSkillCooldownTotal(skillId);
    p.action = {
      kind: 'attack',
      skill: skillId,
      timer: 0,
      hitAt: def.hitAt,
      endAt: def.endAt,
      hitDone: false,
      facing: { ...p.facing },
      aim: { ...aim },
    };
    p.lastCombatTime = this.time;
    this.emit({ type: 'cast', skill: skillId, pos: { ...p.pos }, facing: { ...p.facing } });
    return { ok: true };
  }

  private applyUnbroken(): void {
    const p = this.player;
    const def = SKILL_DEFS.unbroken;
    const fx = this.mods.fx;
    const capstone = this.mods.unbrokenCapstone;
    const duration = def.duration + fx.unbrokenDurationBonus + (capstone ? 1.5 : 0);
    p.unbrokenTimer = duration;
    p.unbrokenReduction = Math.min(
      0.85,
      def.reduction + fx.unbrokenReductionBonus + (capstone ? 0.1 : 0) + (this.mods.powers.has('ashenAegis') ? 0.1 : 0),
    );

    const tauntRadius = def.tauntRadius + fx.unbrokenTauntRadiusBonus;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, p.pos) <= tauntRadius + e.radius * 0.4) {
        e.tauntTimer = def.tauntDuration + (capstone ? 0.5 : 0);
        e.attackCooldown = Math.min(e.attackCooldown, 0.2);
        e.facing = normalize(sub(p.pos, e.pos));
      }
    }
    this.emit({ type: 'unbroken', pos: { ...p.pos }, radius: tauntRadius, duration });

    if (capstone) {
      for (const id of Object.keys(p.cooldowns) as ActiveSkillId[]) {
        if (id === 'unbroken') continue;
        p.cooldowns[id] = Math.max(0, p.cooldowns[id] - 2);
      }
    }
  }

  /** Ember Avatar capstone: every Oathfire-spending skill releases a small ember nova. */
  private onOathSkillSpent(): void {
    if (!this.mods.emberAvatar) return;
    const p = this.player;
    this.emit({ type: 'talent-proc', proc: 'emberAvatar', pos: { ...p.pos } });
    this.emit({ type: 'impact', pos: { ...p.pos }, radius: 2.2 });
    this.spawnBurnPatch(p.pos, 1.5, 2.0, Math.max(1, Math.round(12 * this.mods.burnDamageMult)), 0.45, 1, true);
    const dmg = 20 * this.mods.damageMult * this.mods.skillDamageMult;
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, p.pos) <= 2.2 + e.radius * 0.4) {
        const away = normalize(sub(e.pos, p.pos));
        this.damageEnemy(e, dmg, 'talentNova', {
          heavy: false,
          knockback: 0.3,
          knockDir: length(away) > 0.05 ? away : p.facing,
          stun: 0,
          canCrit: false,
        });
      }
    }
  }

  private findLandingPoint(dir: Vec2, requestedDist: number): Vec2 {
    const def = SKILL_DEFS.gravebreaker;
    const p = this.player;
    const wanted = clamp(requestedDist, def.minRange, def.maxRange);
    for (let d = wanted; d >= 0.35; d -= 0.25) {
      const candidate = { x: p.pos.x + dir.x * d, y: p.pos.y + dir.y * d };
      if (!collides(this.arena, candidate.x, candidate.y, p.radius + 0.02)) return candidate;
    }
    return { ...p.pos };
  }

  private tryStartDodge(input: FrameInput): SkillStartResult {
    const p = this.player;
    if (p.dodgeCharges <= 0) return { ok: false, reason: 'dodgeNotReady' };
    const def = PLAYER.dodge;
    const override = input.dodgeDir && length(input.dodgeDir) > 0.05 ? normalize(input.dodgeDir) : null;
    const dir = override ?? (length(input.move) > 0.1 ? normalize(input.move) : this.aimDir(input.aim));
    p.dodgeCharges -= 1;
    if (p.dodgeRecharge <= 0) p.dodgeRecharge = this.getDodgeRechargeTotal();
    p.iframes = Math.max(p.iframes, def.iframes);
    p.facing = { ...dir };
    p.action = {
      kind: 'dodge',
      timer: 0,
      duration: def.duration,
      recover: def.recover,
      dir,
    };
    this.emit({ type: 'dodge', pos: { ...p.pos }, dir: { ...dir } });
    return { ok: true };
  }

  // -------------------------------------------------------------------------
  // Idle intent (modern-only controls: WASD movement + held LMB / RMB)
  // -------------------------------------------------------------------------

  private updateIdleIntent(input: FrameInput, dt: number): void {
    // Held RMB always tries the skill loaded in the RMB slot.
    if (input.secondaryHeld) {
      const res = this.tryStartSkill(this.build.loadout.RMB, input.aim);
      if (res.ok) return;
    }
    if (input.primaryHeld && this.tryStartBasic(this.aimDir(input.aim)).ok) return;
    this.moveFromWasd(input, dt);
  }

  private moveFromWasd(input: FrameInput, dt: number): void {
    const p = this.player;
    if (length(input.move) < 0.05) return;
    const dir = normalize(input.move);
    const step = this.moveSpeed * dt;
    const moved = moveWithCollision(this.arena, p.pos, dir.x * step, dir.y * step, p.radius);
    const actuallyMoved = dist(p.pos, { x: moved.x, y: moved.y });
    p.pos.x = moved.x;
    p.pos.y = moved.y;
    p.facing = dir;
    p.movePhase += actuallyMoved * 11;
  }

  // -------------------------------------------------------------------------
  // Player action resolution
  // -------------------------------------------------------------------------

  private updatePlayerAction(dt: number): void {
    const p = this.player;
    const action = p.action;

    switch (action.kind) {
      case 'idle':
        return;

      case 'attack': {
        action.timer += dt;
        if (!action.hitDone && action.timer >= action.hitAt) {
          action.hitDone = true;
          switch (action.skill) {
            case 'basic':
              this.performBasicHit(action);
              break;
            case 'rivingArc':
              this.performRivingArcHit(action.facing);
              break;
            case 'oathfireBrand':
              this.performOathfireBrandHit(action.facing);
              break;
            case 'cinderSweep':
              this.performCinderSweepHit();
              break;
            // ---- Gloamhunter ----
            case 'piercingShot':
              this.performPiercingShot(action.facing);
              break;
            case 'fanOfThorns':
              this.performFanOfThorns(action.facing);
              break;
            case 'huntersMark':
              this.performHuntersMark(action.aim ?? action.facing);
              break;
            case 'venomFlask':
              this.performVenomFlask(action.aim ?? this.aim);
              break;
            case 'riftVolley':
              this.performRiftVolley(action.aim ?? this.aim);
              break;
            // ---- Cinderweaver ----
            case 'kindle':
              this.performKindle(action.aim ?? this.aim);
              break;
            case 'frostveilNova':
              this.performFrostveilNova();
              break;
            case 'ashenWard':
              this.performAshenWard();
              break;
            case 'meteorSigil':
              this.performMeteorSigil(action.aim ?? this.aim);
              break;
            case 'gloamRift':
              this.performGloamRift(action.aim ?? this.aim);
              break;
          }
        }
        if (action.timer >= action.endAt && p.action === action) {
          p.action = { kind: 'idle' };
        }
        return;
      }

      case 'veil': {
        action.timer += dt;
        if (action.timer <= action.dashDuration) {
          const step = (action.distance / action.dashDuration) * dt;
          const moved = moveWithCollision(this.arena, p.pos, action.dir.x * step, action.dir.y * step, p.radius);
          const actuallyMoved = dist(p.pos, { x: moved.x, y: moved.y });
          p.pos.x = moved.x;
          p.pos.y = moved.y;
          p.facing = { ...action.dir };
          p.movePhase += actuallyMoved * 11;
        }
        if (action.timer >= action.dashDuration + action.recoverDuration && p.action === action) {
          p.action = { kind: 'idle' };
        }
        return;
      }

      case 'bulwark': {
        const def = SKILL_DEFS.bulwarkAdvance;
        const fx = this.mods.fx;
        action.timer += dt;
        if (action.timer <= action.dashDuration) {
          const moveDir = action.dir;
          const step = (def.distance / action.dashDuration) * dt;
          const prev = { x: p.pos.x, y: p.pos.y };
          const moved = moveWithCollision(this.arena, p.pos, moveDir.x * step, moveDir.y * step, p.radius);
          p.pos.x = moved.x;
          p.pos.y = moved.y;
          p.facing = { ...moveDir };
          p.movePhase += dist(prev, p.pos) * 11;

          const dmg = def.damage * (1 + fx.bulwarkDamageMult) * this.mods.damageMult * this.mods.skillDamageMult;
          for (const e of [...this.enemies]) {
            if (e.dead || e.state === 'spawn' || action.hitIds.has(e.id)) continue;
            const closest = distanceToSegment(e.pos, prev, p.pos);
            if (closest.d <= def.hitRadius + e.radius) {
              action.hitIds.add(e.id);
              const knock = normalize(sub(e.pos, prev));
              const dir = length(knock) > 0.05 ? knock : moveDir;
              this.damageEnemy(e, dmg, 'bulwark', {
                heavy: false,
                knockback: def.knockback + fx.bulwarkKnockBonus,
                knockDir: dir,
                stun: def.stun + fx.bulwarkStunBonus,
                spendSkill: true,
              });
            }
          }
          if (fx.bulwarkBurnTrail && !action.trailDone && action.timer >= action.dashDuration * 0.55) {
            action.trailDone = true;
            const burnDmg = Math.max(1, Math.round(SKILL_DEFS.rivingArc.burnDamage * this.mods.burnDamageMult));
            this.spawnBurnPatch(p.pos, 1.5, 2.0, burnDmg, 0.45, 1, true);
          }
        }
        if (action.timer >= action.dashDuration + action.recoverDuration && p.action === action) {
          p.action = { kind: 'idle' };
        }
        return;
      }

      case 'gravebreaker': {
        action.timer += dt;
        if (!action.landed) {
          if (action.timer < action.jumpDuration) {
            const t = action.timer / action.jumpDuration;
            p.pos = lerpVec(action.from, action.to, t);
          } else {
            p.pos = { ...action.to };
            action.landed = true;
            this.performGravebreakerImpact(action.to, action.dir);
          }
        }
        if (action.timer >= action.jumpDuration + action.recoverDuration && p.action === action) {
          p.action = { kind: 'idle' };
        }
        return;
      }

      case 'unbroken': {
        action.timer += dt;
        if (action.timer >= action.duration && p.action === action) {
          p.action = { kind: 'idle' };
        }
        return;
      }

      case 'dodge': {
        const def = PLAYER.dodge;
        action.timer += dt;
        if (action.timer <= action.duration) {
          const step = (def.distance / action.duration) * dt;
          const moved = moveWithCollision(
            this.arena,
            p.pos,
            action.dir.x * step,
            action.dir.y * step,
            p.radius,
          );
          const actuallyMoved = dist(p.pos, { x: moved.x, y: moved.y });
          p.pos.x = moved.x;
          p.pos.y = moved.y;
          p.facing = { ...action.dir };
          p.movePhase += actuallyMoved * 11;
        }
        if (action.timer >= action.duration + action.recover && p.action === action) {
          p.action = { kind: 'idle' };
        }
        return;
      }
    }
  }

  private performBasicHit(action: PlayerAttackAction): void {
    const p = this.player;
    const facing = action.facing;
    const def = this.kit.basic;

    if (def.kind === 'projectile') {
      const isGloam = this.kit.id === 'gloamhunter';
      this.spawnProjectile({
        kind: isGloam ? 'bolt' : 'emberBolt',
        tone: isGloam ? 'bolt' : 'ember',
        skill: 'basic',
        pos: { ...p.pos },
        dir: { ...facing },
        speed: def.projectileSpeed,
        radius: def.projectileRadius,
        range: def.range,
        damage: def.damage * this.mods.basicDamageMult * this.mods.damageMult,
        pierce: def.projectilePierce,
        forceCrit: action.forceCrit === true,
        critBonus: action.critBonus ?? 0,
      });
      p.lastCombatTime = this.time;
      return;
    }

    const guardedBonus = p.guardTimer > 0 ? 1 + this.mods.guardedBasicBonus : 1;
    let hitAny = false;
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (inCone(p.pos, facing, e.pos, def.range + e.radius, def.arcDeg * DEG)) {
        hitAny = true;
        this.gainResource(def.resourceGainPerHit);
        let dmg = def.damage * this.mods.basicDamageMult * this.mods.damageMult * guardedBonus;
        if (this.mods.powers.has('brandbearersGauntlets') && e.brandTimer > 0) dmg *= 1.25;
        this.damageEnemy(e, dmg, 'basic', {
          heavy: false,
          knockback: def.knockback,
          knockDir: facing,
          stun: 0,
          forceCrit: action.forceCrit,
          critMultBonus: action.critBonus,
        });
      }
    }
    if (hitAny) p.lastCombatTime = this.time;
  }

  private performRivingArcHit(facing: Vec2): void {
    const p = this.player;
    const def = SKILL_DEFS.rivingArc;
    const fx = this.mods.fx;
    const range = def.range + fx.arcRangeBonus;
    const arcRad = (def.arcDeg + fx.arcDegBonus) * DEG;
    const dmg = def.damage * this.mods.damageMult * this.mods.skillDamageMult;
    const oathPerHit = def.oathGainPerHit + fx.arcOathBonus;
    let hitAny = false;
    let oathGain = 0;
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (inCone(p.pos, facing, e.pos, range + e.radius * 0.5, arcRad)) {
        hitAny = true;
        oathGain += oathPerHit;
        this.damageEnemy(e, dmg, 'rivingArc', {
          heavy: false,
          knockback: 0.32,
          knockDir: facing,
          stun: 0.12,
        });
      }
    }
    if (oathGain > 0) this.gainResource(oathGain);
    if (hitAny) p.lastCombatTime = this.time;

    const center = {
      x: p.pos.x + facing.x * def.burnCenterOffset,
      y: p.pos.y + facing.y * def.burnCenterOffset,
    };
    this.spawnBurnPatch(
      center,
      def.burnRadius + fx.burnRadiusBonus,
      def.burnDuration + fx.burnDurationBonus,
      Math.max(1, Math.round((def.burnDamage + fx.burnDamageBonus) * this.mods.burnDamageMult)),
      def.burnTickInterval,
      fx.burnSlowMult > 0 ? fx.burnSlowMult : 1,
      true,
    );
  }

  private performOathfireBrandHit(facing: Vec2): void {
    const p = this.player;
    const def = SKILL_DEFS.oathfireBrand;
    const fx = this.mods.fx;
    const range = def.range + fx.brandRangeBonus;
    const arcRad = (def.arcDeg + fx.brandArcBonus) * DEG;
    const duration = def.brandDuration + fx.brandDurationBonus;
    const dmg = def.damage * this.mods.damageMult * this.mods.skillDamageMult;
    let hitAny = false;
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (inCone(p.pos, facing, e.pos, range + e.radius * 0.5, arcRad)) {
        hitAny = true;
        e.brandTimer = Math.max(e.brandTimer, duration);
        this.emit({ type: 'brand-apply', enemyId: e.id, pos: { ...e.pos } });
        this.damageEnemy(e, dmg, 'oathfireBrand', {
          heavy: false,
          knockback: 0,
          knockDir: facing,
          stun: 0,
        });
      }
    }
    if (hitAny) p.lastCombatTime = this.time;
  }

  private performCinderSweepHit(): void {
    const p = this.player;
    const def = SKILL_DEFS.cinderSweep;
    const fx = this.mods.fx;
    const radius = def.radius + fx.sweepRadiusBonus;
    const dmg = def.damage * (1 + fx.sweepDamageMult) * this.mods.damageMult * this.mods.skillDamageMult;
    this.emit({ type: 'cinder-sweep', pos: { ...p.pos }, radius });

    let hits = 0;
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, p.pos) <= radius + e.radius * 0.5) {
        hits += 1;
        const away = normalize(sub(e.pos, p.pos));
        this.damageEnemy(e, dmg, 'cinderSweep', {
          heavy: false,
          knockback: def.knockback,
          knockDir: length(away) > 0.05 ? away : p.facing,
          stun: 0.1,
          spendSkill: true,
        });
      }
    }
    p.lastCombatTime = this.time;

    if (fx.sweepOathRefundPerHit > 0 && hits > 0) {
      this.gainResource(Math.min(fx.sweepOathRefundCap, fx.sweepOathRefundPerHit * hits));
    }

    const circlet = this.mods.powers.has('cinderCirclet');
    const extend = def.burnExtendBase + fx.sweepBurnExtendBonus + (circlet ? 0.8 : 0);
    const maxExtra = def.burnExtendMax + (circlet ? 0.8 : 0);
    const reach = radius + 2.2 + (circlet ? 0.7 : 0);
    for (const patch of this.burnPatches) {
      if (dist(patch.pos, p.pos) <= reach) {
        const room = Math.max(0, maxExtra - patch.extended);
        const add = Math.min(extend, room);
        if (add > 0) {
          patch.remaining += add;
          patch.extended += add;
          patch.duration = Math.max(patch.duration, patch.remaining);
        }
      }
    }

    const patchRadius = def.burnPatchRadius + (circlet ? 0.7 : 0);
    const patchDuration = def.burnPatchDuration + (fx.sweepBurnPatch ? 1.6 : 0);
    this.spawnBurnPatch(
      p.pos,
      patchRadius,
      patchDuration,
      Math.max(1, Math.round(def.burnPatchDamage * this.mods.burnDamageMult)),
      def.burnPatchTickInterval,
      fx.burnSlowMult > 0 ? fx.burnSlowMult : 1,
      true,
    );
  }

  private performGravebreakerImpact(impactPos: Vec2, dir: Vec2): void {
    const p = this.player;
    const def = SKILL_DEFS.gravebreaker;
    const fx = this.mods.fx;
    p.lastCombatTime = this.time;
    this.emit({ type: 'impact', pos: { ...impactPos }, radius: def.radius });

    const dmg = def.damage * (1 + fx.gravebreakerDamageMult) * this.mods.damageMult * this.mods.skillDamageMult;
    const stun = def.stun + fx.gravebreakerStunBonus;

    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, impactPos) <= def.radius + e.radius * 0.4) {
        const away = normalize(sub(e.pos, impactPos));
        const knockDir = length(away) > 0.05 ? away : dir;
        this.damageEnemy(e, dmg, 'gravebreaker', {
          heavy: true,
          knockback: def.knockback,
          knockDir,
          stun,
          spendSkill: true,
        });
      }
    }

    // Variant: Aftershock Ring — outer shockwave beyond the primary slam radius.
    if (fx.gravebreakerRing) {
      const ringDmg = 24 * this.mods.damageMult * this.mods.skillDamageMult;
      const inner = def.radius;
      const outer = def.radius + 1.9;
      this.emit({ type: 'impact', pos: { ...impactPos }, radius: outer });
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn') continue;
        const d = dist(e.pos, impactPos);
        if (d > inner && d <= outer + e.radius * 0.4) {
          const away = normalize(sub(e.pos, impactPos));
          this.damageEnemy(e, ringDmg, 'talentNova', {
            heavy: false,
            knockback: 0.9,
            knockDir: length(away) > 0.05 ? away : dir,
            stun: 0.2,
            canCrit: false,
          });
        }
      }
    }

    // Legendary: Bellwarden's Rebuke — an extra bell-shock ring on landing.
    if (this.mods.powers.has('bellwardenRebuke')) {
      this.emit({ type: 'talent-proc', proc: 'bellRing', pos: { ...impactPos } });
      this.emit({ type: 'impact', pos: { ...impactPos }, radius: 3.6 });
      const bellDmg = 26 * this.mods.damageMult * this.mods.skillDamageMult;
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn') continue;
        if (dist(e.pos, impactPos) <= 3.6 + e.radius * 0.4) {
          const away = normalize(sub(e.pos, impactPos));
          this.damageEnemy(e, bellDmg, 'talentNova', {
            heavy: false,
            knockback: 0.7,
            knockDir: length(away) > 0.05 ? away : dir,
            stun: 0.15,
            canCrit: false,
          });
        }
      }
    }

    // Variant: Crater — leaves a burning crater at the impact point.
    if (fx.gravebreakerCrater) {
      this.spawnBurnPatch(
        impactPos,
        2.4,
        3.0,
        Math.max(1, Math.round(8 * this.mods.burnDamageMult)),
        0.45,
        fx.burnSlowMult > 0 ? fx.burnSlowMult : 1,
        true,
      );
    }
  }

  private spawnBurnPatch(
    pos: Vec2,
    radius: number,
    duration: number,
    damage: number,
    tickInterval: number,
    slowMult: number,
    emit: boolean,
  ): void {
    const patch: BurnPatch = {
      pos: { x: pos.x, y: pos.y },
      radius,
      remaining: duration,
      duration,
      tickTimer: 0.3,
      tickInterval,
      damage,
      slowMult,
      extended: 0,
    };
    this.burnPatches.push(patch);
    if (emit) {
      this.emit({ type: 'burn-create', pos: { ...pos }, radius, duration });
    }
  }

  /** Generic class resource gain (scaled by resourceGainMult, e.g. Oathflow / Focus Spring). */
  private gainResource(amount: number): void {
    this.player.resource = Math.min(
      this.player.maxResource,
      this.player.resource + amount * this.mods.resourceGainMult,
    );
  }

  private damageEnemy(enemy: EnemyState, baseDamage: number, kind: HitKind, opts: DamageOpts): boolean {
    if (enemy.dead || enemy.state === 'spawn') return false;
    const fx = this.mods.fx;
    const kitId = this.kit.id;
    const isDot = kind === 'burn' || kind === 'poison';

    let dmg = baseDamage;
    // D-22 (A1): 護咒旋盾 — orbiting wards dampen incoming damage while the elite lives.
    if (enemy.affix === 'wardOrbit') dmg *= 1 - ELITE_TUNING.wardDamageReduction;
    if (this.riftMods.playerDmgMult !== 1) dmg *= this.riftMods.playerDmgMult;
    if (enemy.tauntTimer > 0 && fx.unbrokenTauntVulnerability > 0) dmg *= 1 + fx.unbrokenTauntVulnerability;
    if (this.mods.executePct > 0 && !isDot && enemy.hp / enemy.maxHp < 0.35) dmg *= 1 + this.mods.executePct;

    // Gloamhunter: Hunter's Mark amplifies damage dealt by the hunter.
    const wasMarked = enemy.markTimer > 0;
    const markedHit = kitId === 'gloamhunter' && wasMarked && kind !== 'markExplode';
    if (markedHit) {
      dmg *= 1 + GLOAM_SKILL_DEFS.huntersMark.bonus + this.fxNum('markBonus') + this.tn('markDamagePct');
      if (this.fxNum('markExecuteBonus') > 0 && enemy.hp / enemy.maxHp < 0.35) {
        dmg *= 1 + this.fxNum('markExecuteBonus');
      }
    }
    // Cinderweaver: frost amplifiers against chilled / frozen targets.
    if (kitId === 'cinderweaver' && (enemy.chillTimer > 0 || enemy.frozenTimer > 0)) {
      let amp = this.fxNum('novaFrostbite') + this.tn('frostAmp');
      if (enemy.frozenTimer > 0) amp += this.tn('shatter');
      if (this.tn('winterBreath') > 0) amp += 0.25;
      if (amp > 0) dmg *= 1 + amp;
    }

    let crit = false;
    if (opts.forceCrit) {
      crit = true;
      dmg *= this.mods.critMult + (opts.critMultBonus ?? 0);
    } else if (opts.canCrit !== false && !isDot && this.mods.critChance > 0 && this.rng.next() < this.mods.critChance) {
      crit = true;
      let critMult = this.mods.critMult;
      if (markedHit && this.tn('thornCapstone') > 0) critMult += 0.4;
      dmg *= critMult;
    }

    const amount = Math.max(1, Math.round(dmg));
    const wasBranded = enemy.brandTimer > 0;
    enemy.hp -= amount;
    enemy.hitFlash = Math.max(enemy.hitFlash, opts.heavy || crit ? 0.14 : 0.09);

    // Gloamhunter on-hit focus refunds (only once the hit actually lands).
    if (markedHit && !isDot) {
      if (this.fxNum('markFocusOnHit') > 0) this.gainResource(this.fxNum('markFocusOnHit'));
      if (this.tn('thornCapstone') > 0 && kind !== 'basic' && kind !== 'huntersMark') this.gainResource(4);
    }

    const killed = enemy.hp <= 0;
    if (killed) {
      enemy.hp = 0;
      enemy.dead = true;
      enemy.telegraph = null;
      enemy.attackKind = null;
      enemy.slamCenter = null;
      this.kills += 1;
    } else {
      // D-5 / D-7: crossing 66% / 33% HP advances the boss to its next phase.
      if (isBossEnemyKind(enemy.kind)) this.updateBossPhase(enemy);
      if (opts.stun > 0) this.stunEnemy(enemy, opts.stun);
      if (opts.knockback > 0) {
        let dir = opts.knockDir;
        if (!dir) {
          dir = normalize(sub(enemy.pos, this.player.pos));
          if (length(dir) < 0.05) dir = this.player.facing;
        }
        const kb = isBossEnemyKind(enemy.kind) ? opts.knockback * 0.12 : opts.knockback;
        const moved = moveWithCollision(
          this.arena,
          enemy.pos,
          dir.x * kb,
          dir.y * kb,
          enemy.radius,
        );
        enemy.pos.x = moved.x;
        enemy.pos.y = moved.y;
      }
    }

    this.emit({
      type: 'hit-enemy',
      enemyId: enemy.id,
      enemyKind: enemy.kind,
      pos: { ...enemy.pos },
      amount,
      kind,
      heavy: opts.heavy || crit,
      killed,
      crit,
    });

    // D-22 (A1): 荊棘反傷 — direct hits provoke a small retaliatory pulse (DoT ticks do not).
    if (
      enemy.affix === 'thorns' &&
      !isDot &&
      enemy.affixCooldown <= 0 &&
      !this.player.dead
    ) {
      enemy.affixCooldown = ELITE_TUNING.thornsCooldown;
      this.emit({ type: 'elite-cast', enemyId: enemy.id, affix: 'thorns', pos: { ...enemy.pos } });
      this.hitPlayer(ELITE_TUNING.thornsDamage, enemy.pos, 0, false);
    }

    if (killed) {
      this.emit({
        type: 'enemy-died',
        enemyId: enemy.id,
        kind: enemy.kind,
        pos: { ...enemy.pos },
        ...(enemy.elite ? { elite: true, affix: enemy.affix } : {}),
      });
      if (isBossEnemyKind(enemy.kind)) {
        // D-5 / D-7: boss defeat ends the encounter; rewards are granted by the store through the
        // `boss-defeated` event (no ground loot that could be left behind).
        const bossId =
          this.boss && this.boss.enemyId === enemy.id
            ? this.boss.bossId
            : (bossDefForEnemyKind(enemy.kind)?.id ?? 'bellwarden');
        if (this.boss && this.boss.enemyId === enemy.id) this.boss = null;
        this.encounterCleared = true;
        if (this.zoneId === 'rift' && this.rift) {
          // D-10: the echo boss ends the rift run — rewards are granted by the store on `rift-cleared`.
          this.emit({ type: 'rift-cleared', boss: bossId, tier: this.rift.tier, pos: { ...enemy.pos } });
        } else {
          this.emit({ type: 'boss-defeated', boss: bossId, pos: { ...enemy.pos } });
        }
      } else {
        if (this.mods.burnSpread && !isDot) this.tryBurnSpread(enemy);
        if (kitId === 'gloamhunter') this.onGloamKill(enemy);
        // D-22 (A1): 不穩 — volatile elites explode on death.
        if (enemy.affix === 'volatile') {
          const radius = ELITE_TUNING.volatileRadius;
          this.emit({ type: 'elite-burst', enemyId: enemy.id, affix: 'volatile', pos: { ...enemy.pos }, radius });
          if (!this.player.dead && dist(this.player.pos, enemy.pos) <= radius + this.player.radius * 0.35) {
            this.hitPlayer(ELITE_TUNING.volatileDamage, enemy.pos, 0.6, true);
          }
        }
        this.dropLootFor(enemy);
        // D-22 (A3): Ember Streak chain counter (2.5 s window).
        this.registerEmberStreak(enemy);
        // D-10 affix 無血之軀: every kill restores a fraction of max HP.
        if (this.riftMods.killHealPct > 0 && !this.player.dead) {
          this.player.hp = Math.min(
            this.player.maxHp,
            this.player.hp + Math.round(this.player.maxHp * this.riftMods.killHealPct),
          );
        }
      }
    }

    // Brand detonation: triggered by Oathfire-spending skills hitting a marked enemy.
    if (opts.spendSkill && wasBranded) {
      enemy.brandTimer = 0;
      this.detonateBrand(enemy);
    }
    return killed;
  }

  /** D-22 (A3): increment the Ember Streak and grant milestone rewards at 5 / 10 / 15+. */
  private registerEmberStreak(enemy: EnemyState): void {
    this.emberStreak += 1;
    this.emberStreakTimer = EMBER_STREAK.window;
    if (this.emberStreak > this.emberStreakBest) this.emberStreakBest = this.emberStreak;
    const reward = emberStreakReward(this.emberStreak);
    if (!reward) {
      this.emit({ type: 'ember-streak', streak: this.emberStreak, pos: { ...enemy.pos } });
      return;
    }
    const p = this.player;
    if (reward === 'heal') {
      if (p.dead) {
        this.emit({ type: 'ember-streak', streak: this.emberStreak, pos: { ...enemy.pos } });
        return;
      }
      const amount = Math.round(p.maxHp * EMBER_STREAK.healPct);
      p.hp = Math.min(p.maxHp, p.hp + amount);
      this.emit({ type: 'ember-streak', streak: this.emberStreak, pos: { ...enemy.pos }, reward, amount });
    } else if (reward === 'resource') {
      const before = p.resource;
      this.gainResource(EMBER_STREAK.resourceGain);
      const amount = Math.max(0, Math.round(p.resource - before));
      this.emit({ type: 'ember-streak', streak: this.emberStreak, pos: { ...enemy.pos }, reward, amount });
    } else {
      this.spawnLootGold(p.pos, EMBER_STREAK.goldAmount);
      this.emit({
        type: 'ember-streak',
        streak: this.emberStreak,
        pos: { ...enemy.pos },
        reward,
        amount: EMBER_STREAK.goldAmount,
      });
    }
  }

  private tryBurnSpread(enemy: EnemyState): void {
    const standingInFire = this.burnPatches.some((p) => dist(p.pos, enemy.pos) <= p.radius + 0.25);
    if (!standingInFire) return;
    this.emit({ type: 'talent-proc', proc: 'burnSpread', pos: { ...enemy.pos } });
    this.spawnBurnPatch(
      enemy.pos,
      1.6,
      2.0,
      Math.max(1, Math.round(6 * this.mods.burnDamageMult)),
      0.45,
      1,
      true,
    );
  }

  private detonateBrand(target: EnemyState): void {
    const def = SKILL_DEFS.oathfireBrand;
    const fx = this.mods.fx;
    const p = this.player;
    const band = this.mods.powers.has('oathkeepersBand');
    const radius = def.detonateRadius + fx.brandDetonateRadiusBonus;
    const base = def.detonateDamage * (1 + fx.brandDetonateMult) * (band ? 1.25 : 1) * this.mods.damageMult * this.mods.skillDamageMult;
    const splashRatio = def.detonateSplashRatio + fx.brandSplashBonus + this.mods.brandSplashPct;

    this.emit({ type: 'brand-detonate', pos: { ...target.pos }, radius });

    const refund = this.mods.brandOathRefund + (band ? 15 : 0);
    if (refund > 0) this.gainResource(refund);

    if (!target.dead) {
      this.damageEnemy(target, base, 'brandDetonate', {
        heavy: true,
        knockback: 0.45,
        stun: 0.25,
      });
    }

    if (splashRatio > 0) {
      for (const e of [...this.enemies]) {
        if (e.id === target.id || e.dead || e.state === 'spawn') continue;
        if (dist(e.pos, target.pos) <= radius + e.radius * 0.4) {
          const away = normalize(sub(e.pos, target.pos));
          this.damageEnemy(e, base * splashRatio, 'brandDetonate', {
            heavy: false,
            knockback: 0.35,
            knockDir: length(away) > 0.05 ? away : p.facing,
            stun: 0,
            canCrit: false,
          });
        }
      }
    }
  }

  private stunEnemy(enemy: EnemyState, duration: number): void {
    if (enemy.dead || enemy.state === 'spawn') return;
    // Bosses are only briefly staggered by crowd control (prevents stun-locking the boss).
    const effDuration = isBossEnemyKind(enemy.kind) ? Math.min(duration, 0.4) : duration;
    const remaining = enemy.state === 'stunned' ? enemy.stateTimer : 0;
    enemy.state = 'stunned';
    enemy.stateTimer = Math.max(remaining, effDuration);
    enemy.telegraph = null;
    enemy.attackKind = null;
    enemy.slamCenter = null;
    enemy.path = [];
    enemy.attackCooldown = Math.max(enemy.attackCooldown, 0.5);
  }

  // -------------------------------------------------------------------------
  // Waves
  // -------------------------------------------------------------------------

  private updateWaves(dt: number): void {
    if (!this.autoWaves) return;
    if (this.waveState !== 'intermission') return;
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) this.startWave();
  }

  private startWave(): void {
    const wave = this.wave;
    this.waveState = 'active';
    this.riftAwaitingChoice = false;
    this.emit({ type: 'wave-start', wave });

    // D-5 / D-7: chapter zones use scripted wave tables; boss arenas spawn their chapter boss.
    if (isChapterZoneId(this.zoneId)) {
      if (isBossZone(this.zoneId)) {
        const def = bossDefForZone(this.zoneId);
        if (def && !this.boss) this.spawnBoss({ ...def.spawnPos }, def);
        return;
      }
      const table = CHAPTER_ENCOUNTERS[this.zoneId];
      const entry = table[Math.min(wave - 1, table.length - 1)] as (typeof table)[number];
      const kinds: EnemyKind[] = [];
      for (const group of entry.enemies) {
        for (let i = 0; i < group.count; i += 1) kinds.push(group.kind);
      }
      this.spawnWaveKinds(kinds, wave);
      return;
    }

    // D-10: Gloam Rift — elite waves from the generated run, then the echo boss as the final wave.
    if (this.zoneId === 'rift') {
      const run = this.rift;
      if (!run) return;
      if (wave <= run.waves.length) {
        const entry = run.waves[Math.min(wave - 1, run.waves.length - 1)] as (typeof run.waves)[number];
        const kinds: EnemyKind[] = [];
        for (const group of entry.enemies) {
          for (let i = 0; i < group.count; i += 1) kinds.push(group.kind);
        }
        this.spawnWaveKinds(kinds, wave, { forceElite: true });
      } else if (!this.boss) {
        const def = BOSSES[run.bossId];
        this.spawnBoss({ ...def.spawnPos }, def);
      }
      return;
    }

    const roster = waveComposition(wave);
    const kinds: EnemyKind[] = [];
    for (const entry of roster) {
      for (let i = 0; i < entry.count; i += 1) kinds.push(entry.kind);
    }
    this.spawnWaveKinds(kinds, wave);
  }

  /** Shared spawn placement for proving-ground and chapter waves. */
  private spawnWaveKinds(kinds: EnemyKind[], wave: number, opts: { forceElite?: boolean } = {}): void {
    const capped = kinds.slice(0, WAVES.enemyCap);
    const far = this.arena.spawnPoints.filter((pt) => dist(pt, this.player.pos) >= 6.5);
    const pool = this.rng.shuffle([...(far.length >= 2 ? far : this.arena.spawnPoints)]);

    // D-22 (A1): normal waves have a 22% chance for one elite; rift elite waves force one.
    // The roll uses the dedicated elite RNG stream so existing wave/jitter determinism is unchanged.
    const eliteIndex =
      capped.length > 0 && (opts.forceElite || this.eliteRng.next() < ELITE_TUNING.spawnChance)
        ? this.pickEliteIndex(capped)
        : -1;
    const eliteAffix = eliteIndex >= 0 ? rollEliteAffix(this.eliteRng) : undefined;

    capped.forEach((kind, index) => {
      const base = pool[index % pool.length] as Vec2;
      let pos: Vec2 = { ...base };
      const jitter = { x: this.rng.range(-0.35, 0.35), y: this.rng.range(-0.35, 0.35) };
      const candidate = { x: base.x + jitter.x, y: base.y + jitter.y };
      if (!collides(this.arena, candidate.x, candidate.y, 0.46)) pos = candidate;
      const def = ENEMIES[kind];
      const eliteOpts = index === eliteIndex ? { elite: true, affix: eliteAffix } : {};
      this.spawnEnemy(kind, pos, wave, def.spawnDelay + index * 0.1, true, eliteOpts);
    });
  }

  /** D-5 / D-7: spawn a chapter boss and initialise its phase/attack runtime from its data definition. */
  private spawnBoss(pos: Vec2, def: BossDef): EnemyState {
    const boss = this.spawnEnemy(def.kind, pos, 1, ENEMIES[def.kind].spawnDelay, true);
    this.boss = {
      bossId: def.id,
      enemyId: boss.id,
      phase: 1,
      phaseShift: 0,
      cooldown: 1.6,
      action: null,
      actionTimer: 0,
      actionWindup: 0,
      actionRecover: 0,
      zones: [],
      hazardTimer: def.hazards.interval[1],
      hazardIndex: 0,
      addsSpawned: false,
      nextZoneId: 1,
    };
    // D-20: one-shot intro signal (voice line + subtitle in the presentation layer).
    this.emit({ type: 'boss-spawn', boss: def.id, pos: { ...pos } });
    return boss;
  }

  private checkWaveClear(): void {
    if (!this.autoWaves || this.player.dead) return;
    if (this.waveState !== 'active') return;
    if (this.enemies.length > 0) return;

    const cleared = this.wave;
    if (this.zoneId === 'rift') {
      const run = this.rift;
      if (!run || this.encounterCleared) return;
      // The final wave is the echo boss; the run only ends through `rift-cleared` (see damageEnemy).
      if (cleared > run.waves.length) return;
      const p = this.player;
      const bonusPotion = p.potions < PLAYER.potion.charges;
      if (bonusPotion) p.potions = Math.min(PLAYER.potion.charges, p.potions + WAVES.clearPotionGain);
      p.hp = Math.min(p.maxHp, p.hp + WAVES.clearHeal);
      this.emit({ type: 'wave-clear', wave: cleared, bonusPotion });
      this.wave = cleared + 1;
      this.waveState = 'intermission';
      // D-25 (D) Rift 2.0: pause after each elite wave so the hero chooses to bank or deepen.
      this.riftAwaitingChoice = true;
      this.waveTimer = 9999;
      this.emit({ type: 'rift-choice', wave: cleared, total: run.waves.length, depth: this.riftDepth });
      return;
    }
    if (isChapterZoneId(this.zoneId)) {
      // Boss arenas end through boss-defeated (see damageEnemy), not through an empty wave.
      if (isBossZone(this.zoneId)) return;
      const total = CHAPTER_ENCOUNTERS[this.zoneId].length;
      if (this.encounterCleared) return;
      const p = this.player;
      const bonusPotion = p.potions < PLAYER.potion.charges;
      if (bonusPotion) p.potions = Math.min(PLAYER.potion.charges, p.potions + WAVES.clearPotionGain);
      p.hp = Math.min(p.maxHp, p.hp + WAVES.clearHeal);
      this.emit({ type: 'wave-clear', wave: cleared, bonusPotion });
      if (cleared >= total) {
        this.encounterCleared = true;
        this.emit({ type: 'zone-clear', zone: this.zoneId, next: nextChapterZone(this.zoneId) });
        this.waveState = 'intermission';
        this.waveTimer = 9999;
      } else {
        this.wave = cleared + 1;
        this.waveState = 'intermission';
        this.waveTimer = CHAPTER_INTERMISSION;
      }
      return;
    }

    const p = this.player;
    const bonusPotion = p.potions < PLAYER.potion.charges;
    if (bonusPotion) p.potions = Math.min(PLAYER.potion.charges, p.potions + WAVES.clearPotionGain);
    p.hp = Math.min(p.maxHp, p.hp + WAVES.clearHeal);
    this.emit({ type: 'wave-clear', wave: cleared, bonusPotion });

    // D-19 / D-25: every 5th cleared wave adds a stacking trial mutator (rare trials can replace the roll at
    // wave 10+ and are guaranteed every 25th wave); every 10th drops a milestone cache.
    if (cleared % PROVING_TRIAL_EVERY === 0) {
      const rareGuaranteed = cleared % PROVING_RARE_TRIAL_EVERY === 0;
      const rareChance = cleared >= 10 && !rareGuaranteed && this.provingRng.next() < PROVING_RARE_TRIAL_CHANCE;
      const rare = rareGuaranteed || rareChance;
      const trial = rare
        ? this.provingRng.pick([...PROVING_RARE_TRIAL_IDS])
        : this.rng.pick([...PROVING_TRIAL_IDS]);
      this.provingTrials.push(trial);
      this.provingModsCache = null;
      this.emit({ type: 'proving-trial', wave: cleared, trial, ...(rare ? { rare: true } : {}) });
    }
    if (cleared % PROVING_MILESTONE_EVERY === 0 || cleared % PROVING_RARE_TRIAL_EVERY === 0) {
      this.grantProvingMilestone(cleared);
    }

    this.wave = cleared + 1;
    this.waveState = 'intermission';
    this.waveTimer = WAVES.intermission;
  }

  /**
   * D-25 (D): resolve the Rift 2.0 stability/deepen choice shown after each cleared elite wave.
   * `deepen` adds a depth stack (higher enemy scaling & rewards) and resumes the wave timer;
   * `bank` extracts with the accumulated depth and ends the run through `rift-extracted`.
   */
  resolveRiftChoice(choice: 'deepen' | 'bank'): boolean {
    if (this.zoneId !== 'rift' || !this.rift || !this.riftAwaitingChoice) return false;
    this.riftAwaitingChoice = false;
    if (choice === 'deepen') {
      this.riftDepth += 1;
      this.waveState = 'intermission';
      this.waveTimer = CHAPTER_INTERMISSION;
      this.emit({ type: 'rift-deepen', depth: this.riftDepth, wave: this.wave });
      return true;
    }
    this.encounterCleared = true;
    this.waveState = 'intermission';
    this.waveTimer = 9999;
    this.emit({
      type: 'rift-extracted',
      tier: this.rift.tier,
      depth: this.riftDepth,
      wave: Math.max(0, this.wave - 1),
      pos: { ...this.player.pos },
    });
    return true;
  }

  /**
   * D-19: drop a milestone cache at the player's feet (every 20th wave guarantees a legendary).
   * D-25: every 25th wave is a greater cache adding a guaranteed set piece and Gloam Residue.
   */
  private grantProvingMilestone(wave: number): void {
    const legendary = wave % (PROVING_MILESTONE_EVERY * 2) === 0;
    const greater = wave % PROVING_RARE_TRIAL_EVERY === 0;
    const pos = { ...this.player.pos };
    this.spawnLootGold(pos, 60 + wave * 4);
    this.spawnLootMaterial(pos, 'emberDust', 4 + Math.floor(wave / 10));
    this.spawnLootMaterial(pos, 'shard', 2 + Math.floor(wave / 10));
    const ilvl = Math.max(3, Math.min(30, 3 + Math.floor(wave * 0.8) + this.lootIlvlBonus));
    const item = generateItem(this.rng, ilvl, { rarity: legendary ? 'legendary' : 'rare' });
    this.spawnLootItem(pos, item);
    if (greater) {
      this.spawnLootMaterial(pos, 'gloamResidue', 2);
      this.spawnLootItem(pos, generateItem(this.rng, ilvl, { rarity: 'set' }));
    }
    this.emit({ type: 'proving-milestone', wave, legendary, ...(greater ? { greater: true } : {}) });
  }

  // -------------------------------------------------------------------------
  // Enemies
  // -------------------------------------------------------------------------

  private updateEnemies(dt: number): void {
    for (const enemy of [...this.enemies]) {
      if (enemy.dead) continue;
      if (this.player.dead) break;
      this.updateEnemy(enemy, dt);
    }
  }

  private updateEnemy(e: EnemyState, dt: number): void {
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    e.brandTimer = Math.max(0, e.brandTimer - dt);
    e.tauntTimer = Math.max(0, e.tauntTimer - dt);
    e.slowTimer = Math.max(0, e.slowTimer - dt);
    if (e.slowTimer <= 0) e.slowMult = 1;
    e.markTimer = Math.max(0, e.markTimer - dt);
    e.frozenTimer = Math.max(0, e.frozenTimer - dt);
    e.chillTimer = Math.max(0, e.chillTimer - dt);
    if (e.chillTimer <= 0) e.chillSlowMult = 1;
    e.kindleTimer = Math.max(0, e.kindleTimer - dt);
    if (e.kindleTimer <= 0) e.kindleStacks = 0;
    e.poisonTimer = Math.max(0, e.poisonTimer - dt);
    if (e.poisonTimer <= 0) {
      e.poisonStacks = 0;
      e.poisonTickTimer = 0;
    }

    if (e.state === 'spawn') {
      e.spawnTimer -= dt;
      if (e.spawnTimer <= 0) {
        e.state = 'chase';
        e.repathTimer = 0;
      }
      return;
    }

    // D-22 (A1): elite affixes (gloam pools, summons, orbiting wards, frenzy trigger).
    if (e.elite) this.updateEliteAffix(e, dt);

    // Poison DoT ticks even while stunned / recovering.
    if (e.poisonStacks > 0) {
      e.poisonTickTimer -= dt;
      while (e.poisonTickTimer <= 0 && !e.dead) {
        const def = GLOAM_SKILL_DEFS.venomFlask;
        e.poisonTickTimer += def.poisonTickInterval;
        const dmg =
          def.poisonTickDamage *
          e.poisonStacks *
          (1 + this.fxNum('flaskPoisonMult') + this.tn('poisonDamagePct')) *
          this.mods.damageMult *
          this.mods.skillDamageMult;
        this.damageEnemy(e, dmg, 'poison', { heavy: false, knockback: 0, stun: 0, canCrit: false });
      }
      if (e.dead) return;
    }

    if (e.state === 'stunned') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.repathTimer = 0;
      }
      return;
    }

    if (e.state === 'recover') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.repathTimer = 0;
      }
      return;
    }

    if (e.state === 'windup') {
      const tele = e.telegraph;
      if (tele) tele.elapsed += dt;
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const attackKind = e.attackKind;
        if (attackKind) {
          this.resolveEnemyAttack(e, attackKind);
          const spec = enemyAttackSpec(attackKind);
          e.state = 'recover';
          e.stateTimer = spec.recover;
          const frenzyCooldown =
            e.elite && e.affix === 'frenzy' && e.affixTriggered ? ELITE_TUNING.frenzyCooldownMult : 1;
          e.attackCooldown = spec.cooldown * frenzyCooldown;
        } else {
          e.state = 'chase';
        }
        e.telegraph = null;
        e.attackKind = null;
        e.slamCenter = null;
      }
      return;
    }

    // ---- D-5 / D-7: bosses run their own phase / telegraph / hazard state machine ----
    if (isBossEnemyKind(e.kind)) {
      this.updateBoss(e, dt);
      return;
    }

    // ---- chase ----
    const p = this.player;
    if (p.dead) return;
    const d = dist(e.pos, p.pos);

    // While the hero is stealthed (Smoke Veil), enemies cannot start attacks.
    if (e.attackCooldown <= 0 && p.stealthTimer <= 0) {
      if (e.kind === 'thrall') {
        if (d <= ENEMIES.thrall.slash.triggerRange) {
          this.beginEnemyAttack(e, 'thrallSlash');
          return;
        }
      } else if (e.kind === 'drowned') {
        if (d <= ENEMIES.drowned.slash.triggerRange) {
          this.beginEnemyAttack(e, 'drownedSlash');
          return;
        }
      } else if (e.kind === 'slaghusk') {
        if (d <= ENEMIES.slaghusk.slash.triggerRange) {
          this.beginEnemyAttack(e, 'slagSlash');
          return;
        }
      } else if (e.kind === 'briarhound') {
        if (d <= ENEMIES.briarhound.bite.triggerRange) {
          this.beginEnemyAttack(e, 'briarSlash');
          return;
        }
      } else if (e.kind === 'shrike') {
        if (d <= ENEMIES.shrike.cry.triggerRange) {
          this.beginEnemyAttack(e, 'shrikeCry');
          return;
        }
      } else if (e.kind === 'archivist') {
        if (d <= ENEMIES.archivist.slam.triggerRange) {
          this.beginEnemyAttack(e, 'archivistSlam');
          return;
        }
      } else if (e.kind === 'furnaceKnight') {
        if (d <= ENEMIES.furnaceKnight.slam.triggerRange) {
          this.beginEnemyAttack(e, 'anvilSlam');
          return;
        }
      } else if (e.kind === 'hollowSentinel') {
        if (d <= ENEMIES.hollowSentinel.slash.triggerRange) {
          this.beginEnemyAttack(e, 'sentinelSlash');
          return;
        }
      } else if (e.kind === 'eclipseAcolyte') {
        if (d <= ENEMIES.eclipseAcolyte.slam.triggerRange) {
          this.beginEnemyAttack(e, 'eclipseSlam');
          return;
        }
      } else {
        if (d <= ENEMIES.knight.cleave.triggerRange) {
          this.beginEnemyAttack(e, 'knightCleave');
          return;
        }
        if (d > 1.8 && d <= ENEMIES.knight.slam.triggerRange) {
          this.beginEnemyAttack(e, 'knightSlam');
          return;
        }
      }
    }

    // Path or direct pursuit
    let dest: Vec2 | null = null;
    let direct = false;
    if (hasLineOfSight(this.arena, e.pos, p.pos, e.radius)) {
      direct = true;
      dest = p.pos;
    } else {
      e.repathTimer -= dt;
      const needsPath =
        e.repathTimer <= 0 ||
        e.path.length === 0 ||
        e.pathIndex >= e.path.length ||
        dist(e.pathTarget, p.pos) > 0.8;
      if (needsPath) {
        e.path = findPath(this.arena, e.pos, p.pos, e.radius);
        e.pathTarget = { ...p.pos };
        e.pathIndex = 0;
        e.repathTimer = 0.4 + this.rng.range(0, 0.12);
      }
      while (e.pathIndex < e.path.length - 1 && dist(e.pos, e.path[e.pathIndex] as Vec2) < 0.3) {
        e.pathIndex += 1;
      }
      if (e.pathIndex < e.path.length) {
        const wp = e.path[e.pathIndex] as Vec2;
        if (dist(e.pos, wp) < 0.22) {
          e.pathIndex += 1;
          if (e.pathIndex >= e.path.length) {
            e.repathTimer = 0;
          }
        }
      }
      if (e.pathIndex < e.path.length) {
        dest = e.path[e.pathIndex] as Vec2;
      } else if (e.path.length > 0) {
        dest = e.path[e.path.length - 1] as Vec2;
      }
    }

    if (!dest) return;

    e.facing = normalize(sub(p.pos, e.pos));
    if (direct && d <= e.radius + p.radius + 0.08) return;

    let dir = normalize(sub(dest, e.pos));
    if (length(dir) < 0.05) return;

    // Separation steering from other enemies.
    let sepX = 0;
    let sepY = 0;
    for (const other of this.enemies) {
      if (other.id === e.id || other.dead) continue;
      const dx = e.pos.x - other.pos.x;
      const dy = e.pos.y - other.pos.y;
      const od = Math.hypot(dx, dy);
      const minD = e.radius + other.radius + 0.18;
      if (od > 1e-4 && od < minD) {
        const w = (minD - od) / minD;
        sepX += (dx / od) * w;
        sepY += (dy / od) * w;
      }
    }
    dir = normalize({ x: dir.x + sepX * 1.15, y: dir.y + sepY * 1.15 });

    // Smoke clouds (Smoke Veil variants / talents) slow enemies standing inside.
    let smokeMult = 1;
    for (const cloud of this.smokeClouds) {
      if (cloud.slowMult < 1 && dist(e.pos, cloud.pos) <= cloud.radius + e.radius * 0.4) {
        smokeMult = Math.min(smokeMult, cloud.slowMult);
      }
    }
    // Paralytic Venom: poisoned enemies move slower.
    const paraSlow = this.fxNum('flaskParalyzeSlow');
    const paralyzeMult = paraSlow > 0 && e.poisonStacks > 0 ? 1 - paraSlow : 1;
    // Stealthed hero: enemies lose track and shamble toward the last position.
    const stealthMult = p.stealthTimer > 0 ? 0.6 : 1;
    const speedMult =
      (e.slowTimer > 0 ? e.slowMult : 1) *
      (e.tauntTimer > 0 ? SKILL_DEFS.unbroken.tauntSpeedMult : 1) *
      smokeMult *
      paralyzeMult *
      stealthMult *
      (e.elite && e.affix === 'frenzy' && e.affixTriggered ? ELITE_TUNING.frenzySpeedMult : 1) *
      this.riftMods.enemySpeedMult *
      this.provingMods.enemySpeedMult;
    const step = e.speed * speedMult * dt;
    const moved = moveWithCollision(this.arena, e.pos, dir.x * step, dir.y * step, e.radius);
    const actuallyMoved = dist(e.pos, { x: moved.x, y: moved.y });
    e.pos.x = moved.x;
    e.pos.y = moved.y;
    e.movePhase += actuallyMoved * 9;

    if (moved.blocked) {
      e.repathTimer = 0;
    }
    if (direct && dist(e.pos, p.pos) <= e.radius + p.radius + 0.04) {
      // Slide out of the player if we ended up overlapping.
      const away = normalize(sub(e.pos, p.pos));
      if (length(away) > 0.05 && !collides(this.arena, e.pos.x + away.x * 0.08, e.pos.y + away.y * 0.08, e.radius)) {
        const out = moveWithCollision(this.arena, e.pos, away.x * 0.08, away.y * 0.08, e.radius);
        e.pos.x = out.x;
        e.pos.y = out.y;
      }
    }
  }

  private beginEnemyAttack(e: EnemyState, attackKind: EnemyAttackKind): void {
    const p = this.player;
    const spec = enemyAttackSpec(attackKind);
    const facing = normalize(sub(p.pos, e.pos));
    e.facing = length(facing) > 0.05 ? facing : { ...e.facing };
    e.state = 'windup';
    e.stateTimer = spec.windup;
    e.attackKind = attackKind;
    e.path = [];

    if (isCircleAttack(attackKind)) {
      const center = { x: p.pos.x, y: p.pos.y };
      e.slamCenter = center;
      e.telegraph = {
        shape: 'circle',
        center,
        facing: { ...e.facing },
        radius: spec.radius ?? 2,
        arcRad: 0,
        elapsed: 0,
        duration: spec.windup,
      };
    } else {
      e.telegraph = {
        shape: 'cone',
        center: { ...e.pos },
        facing: { ...e.facing },
        radius: spec.range ?? 2,
        arcRad: (spec.arcDeg ?? 90) * DEG,
        elapsed: 0,
        duration: spec.windup,
      };
    }
  }

  private resolveEnemyAttack(e: EnemyState, attackKind: EnemyAttackKind): void {
    const p = this.player;
    const spec = enemyAttackSpec(attackKind);
    const eliteDamageMult = e.elite
      ? ELITE_TUNING.dmgMult *
        (e.affix === 'frenzy' && e.affixTriggered ? ELITE_TUNING.frenzyDamageMult : 1)
      : 1;
    const damage = spec.damage * eliteDamageMult;

    if (isCircleAttack(attackKind)) {
      const center = e.slamCenter ?? e.pos;
      const radius = spec.radius ?? 2;
      const inRange = dist(p.pos, center) <= radius + p.radius * 0.5;
      const hit = inRange ? this.hitPlayer(damage, center, spec.knockback, true) : false;
      this.emit({
        type: 'enemy-strike',
        kind: attackKind,
        pos: { ...center },
        facing: { ...e.facing },
        radius,
        arcRad: 0,
        hit,
      });
      return;
    }

    const arcRad = (spec.arcDeg ?? 90) * DEG;
    const range = spec.range ?? 2;
    const inRange = inCone(e.pos, e.facing, p.pos, range + p.radius * 0.4, arcRad);
    const hit = inRange ? this.hitPlayer(damage, e.pos, spec.knockback, false) : false;
    this.emit({
      type: 'enemy-strike',
      kind: attackKind,
      pos: { ...e.pos },
      facing: { ...e.facing },
      radius: range,
      arcRad,
      hit,
    });
  }

  // -------------------------------------------------------------------------
  // D-5 / D-7 — Data-driven chapter boss encounter (Bellwarden, Tidebound Curator, …)
  // -------------------------------------------------------------------------

  private bossPhaseForRatio(def: BossDef, ratio: number): BossPhase {
    if (ratio > def.phaseThresholds[0]) return 1;
    if (ratio > def.phaseThresholds[1]) return 2;
    return 3;
  }

  /** Called from damageEnemy whenever a boss survives a hit; promotes phase at its HP thresholds. */
  private updateBossPhase(e: EnemyState): void {
    const rt = this.boss;
    if (!rt || rt.enemyId !== e.id || e.dead) return;
    const def = BOSSES[rt.bossId];
    const phase = this.bossPhaseForRatio(def, e.hp / Math.max(1, e.maxHp));
    if (phase <= rt.phase) return;
    rt.phase = phase;
    rt.phaseShift = def.phaseShift;
    rt.action = null;
    rt.actionTimer = 0;
    rt.zones = [];
    rt.cooldown = Math.max(rt.cooldown, 1.0);
    rt.hazardTimer = this.bossHazardInterval(def, phase);
    rt.hazardIndex = 0;
    e.telegraph = null;
    e.attackKind = null;
    e.state = 'chase';
    e.stateTimer = 0;
    this.emit({ type: 'boss-phase', boss: def.id, phase, pos: { ...e.pos } });
    if (phase === 3 && !rt.addsSpawned) {
      rt.addsSpawned = true;
      const pts = this.arena.spawnPoints;
      let addIndex = 0;
      for (const add of def.p3Adds) {
        for (let i = 0; i < add.count; i += 1) {
          const base = pts[(addIndex * 2 + 1) % pts.length] as Vec2;
          this.spawnEnemy(add.kind, { ...base }, 1, 0.65 + addIndex * 0.2, true);
          addIndex += 1;
        }
      }
    }
  }

  /** Seconds between fixed-point arena hazards for a phase (0 = no hazards yet). */
  private bossHazardInterval(def: BossDef, phase: BossPhase): number {
    return def.hazards.interval[phase - 1] ?? def.hazards.interval[2];
  }

  private beginBossAttack(e: EnemyState, rt: BossRuntime, attack: BossAttackKind): void {
    const def = BOSSES[rt.bossId];
    const p = this.player;
    const phaseIdx = rt.phase - 1;
    const dirRaw = sub(p.pos, e.pos);
    const dir = length(dirRaw) > 0.05 ? normalize(dirRaw) : { ...p.facing };
    const base = { timer: 0, delay: 0, damage: 0, knockback: 0, heavy: false };
    let primaryPos: Vec2 = { ...p.pos };
    let primaryRadius: number = def.slam.radius;

    if (attack === 'slam') {
      const s = def.slam;
      rt.zones.push({
        ...base,
        id: rt.nextZoneId++,
        kind: 'slam',
        pos: { ...p.pos },
        radius: s.radius,
        timer: s.windup,
        delay: s.windup,
        damage: s.damage,
        knockback: s.knockback,
        heavy: true,
      });
      rt.actionWindup = s.windup;
      rt.actionRecover = s.recover;
      primaryPos = { ...p.pos };
      primaryRadius = s.radius;
    } else if (attack === 'volley') {
      const v = def.volley;
      const count = v.count ?? 3;
      const spread = v.spread ?? 1.9;
      const perp = { x: -dir.y, y: dir.x };
      for (let i = 0; i < count; i += 1) {
        const off = (i - (count - 1) / 2) * spread;
        const pos = {
          x: clamp(p.pos.x + perp.x * off, 2.4, this.arena.cols - 2.4),
          y: clamp(p.pos.y + perp.y * off, 2.4, this.arena.rows - 2.4),
        };
        const stagger = i === 1 ? 0 : 0.16;
        rt.zones.push({
          ...base,
          id: rt.nextZoneId++,
          kind: 'volley',
          pos,
          radius: v.radius,
          timer: v.windup + stagger,
          delay: v.windup + stagger,
          damage: v.damage,
          knockback: v.knockback,
          heavy: false,
        });
      }
      rt.actionWindup = v.windup + 0.16;
      rt.actionRecover = v.recover;
      primaryPos = { ...p.pos };
      primaryRadius = v.radius;
    } else {
      const n = def.nova;
      rt.zones.push({
        ...base,
        id: rt.nextZoneId++,
        kind: 'nova',
        pos: { ...e.pos },
        radius: n.radius,
        timer: n.windup,
        delay: n.windup,
        damage: n.damage,
        knockback: n.knockback,
        heavy: true,
      });
      rt.actionWindup = n.windup;
      rt.actionRecover = n.recover;
      primaryPos = { ...e.pos };
      primaryRadius = n.radius;
    }

    rt.action = attack;
    rt.actionTimer = rt.actionWindup;
    rt.cooldown = (def.attackCooldown[phaseIdx] ?? def.attackCooldown[0]) + rt.actionWindup + rt.actionRecover;
    this.emit({
      type: 'boss-telegraph',
      boss: def.id,
      attack,
      phase: rt.phase,
      pos: primaryPos,
      radius: primaryRadius,
      windup: rt.actionWindup,
    });
  }

  /** Boss AI, executed from updateEnemy (state 'chase' only; stun / recover timers are handled above). */
  private updateBoss(e: EnemyState, dt: number): void {
    const rt = this.boss;
    if (!rt || rt.enemyId !== e.id) return;
    const def = BOSSES[rt.bossId];
    const p = this.player;

    // Resolve telegraph circles whose timers ran out (attack zones + fixed-point hazards).
    for (let i = rt.zones.length - 1; i >= 0; i -= 1) {
      const z = rt.zones[i] as BossZone;
      z.timer -= dt;
      if (z.timer > 0) continue;
      rt.zones.splice(i, 1);
      if (p.dead) continue;
      const inside = dist(p.pos, z.pos) <= z.radius + p.radius * 0.35;
      const hit = inside ? this.hitPlayer(z.damage, z.pos, z.knockback, z.heavy) : false;
      this.emit({ type: 'boss-strike', boss: def.id, attack: z.kind, pos: { ...z.pos }, radius: z.radius, hit });
    }
    if (e.state !== 'chase' || p.dead) return;
    const toPlayer = sub(p.pos, e.pos);
    if (length(toPlayer) > 0.05) e.facing = normalize(toPlayer);

    // Reeling after a phase transition.
    if (rt.phaseShift > 0) {
      rt.phaseShift = Math.max(0, rt.phaseShift - dt);
      return;
    }

    // Arena hazard: from phase 2 onward the boss's hazard kind strikes fixed points.
    const interval = this.bossHazardInterval(def, rt.phase);
    if (interval > 0) {
      rt.hazardTimer -= dt;
      if (rt.hazardTimer <= 0) {
        const hz = def.hazards;
        const pts = hz.points;
        const activeCount = rt.phase === 3 ? pts.length : Math.min(2, pts.length);
        const pt = pts[rt.hazardIndex % activeCount] as Vec2;
        rt.hazardIndex += 1;
        rt.zones.push({
          id: rt.nextZoneId++,
          kind: hz.kind,
          pos: { ...pt },
          radius: hz.radius,
          timer: hz.warn,
          delay: hz.warn,
          damage: hz.damage,
          knockback: 0.4,
          heavy: false,
        });
        this.emit({
          type: 'boss-telegraph',
          boss: def.id,
          attack: hz.kind,
          phase: rt.phase,
          pos: { ...pt },
          radius: hz.radius,
          windup: hz.warn,
        });
        rt.hazardTimer = interval;
      }
    }

    // Wind-up of the current attack: hold position until the telegraph resolves.
    if (rt.action) {
      rt.actionTimer -= dt;
      if (rt.actionTimer <= 0) {
        e.state = 'recover';
        e.stateTimer = rt.actionRecover;
        e.telegraph = null;
        e.attackKind = null;
        rt.action = null;
      }
      return;
    }

    rt.cooldown = Math.max(0, rt.cooldown - dt);
    const d = dist(e.pos, p.pos);
    if (rt.cooldown <= 0 && p.stealthTimer <= 0) {
      let choice: BossAttackKind | null = null;
      const roll = this.rng.next();
      if (rt.phase === 3 && d <= def.nova.radius - 0.5) {
        choice = roll < 0.42 ? 'nova' : roll < 0.74 ? 'volley' : 'slam';
      } else if (rt.phase >= 2 && d <= def.volley.triggerRange) {
        choice = roll < 0.55 ? 'volley' : 'slam';
      } else if (d <= def.slam.triggerRange) {
        choice = 'slam';
      }
      if (choice) {
        this.beginBossAttack(e, rt, choice);
        return;
      }
    }

    // Advance toward the hero (braziers only sit at the arena corners, so direct steering suffices).
    if (d <= e.radius + p.radius + 0.1) return;
    const dir = normalize(toPlayer);
    const speed =
      (def.speed[rt.phase - 1] ?? def.speed[0]) *
      (e.slowTimer > 0 ? e.slowMult : 1) *
      (p.stealthTimer > 0 ? 0.6 : 1) *
      this.riftMods.enemySpeedMult;
    const step = speed * dt;
    const moved = moveWithCollision(this.arena, e.pos, dir.x * step, dir.y * step, e.radius);
    const actuallyMoved = dist(e.pos, { x: moved.x, y: moved.y });
    e.pos.x = moved.x;
    e.pos.y = moved.y;
    e.movePhase += actuallyMoved * 4.5;
    e.speed = speed;
  }

  private hitPlayer(rawDamage: number, sourcePos: Vec2, knockback: number, heavy: boolean): boolean {
    const p = this.player;
    if (p.dead) return false;
    const airborne = p.action.kind === 'gravebreaker' && !p.action.landed;
    if (p.iframes > 0 || airborne) return false;

    const guarded = p.guardTimer > 0;
    const unbroken = p.unbrokenTimer > 0;
    let damage = rawDamage * waveDamageScale(this.wave) * this.enemyDmgMult * this.riftMods.playerTakenMult;
    damage *= this.mods.armorMult;
    if (guarded) damage *= 1 - p.guardReduction;
    if (unbroken) damage *= 1 - p.unbrokenReduction;
    damage *= 1 - this.mods.damageReduction;
    damage = Math.max(1, Math.round(damage));

    // Cinderweaver Ashen Ward absorbs damage before life is touched.
    let warded = false;
    if (p.ward > 0) {
      const absorbed = Math.min(p.ward, damage);
      p.ward -= absorbed;
      p.wardAbsorbed += absorbed;
      damage -= absorbed;
      warded = true;
    }

    p.hp = Math.max(0, p.hp - damage);
    p.hitFlash = 0.22;
    p.lastCombatTime = this.time;
    const hurtGain = this.kit.resource.hurtGain;
    if (hurtGain > 0) this.gainResource(hurtGain);

    const kbScale = guarded ? (this.mods.guardKnockbackImmune ? 0 : 0.45) : unbroken ? 0.6 : 1;
    const kb = knockback * kbScale;
    if (kb > 0) {
      let dir = normalize(sub(p.pos, sourcePos));
      if (length(dir) < 0.05) dir = { x: -p.facing.x, y: -p.facing.y };
      const moved = moveWithCollision(this.arena, p.pos, dir.x * kb, dir.y * kb, p.radius);
      p.pos.x = moved.x;
      p.pos.y = moved.y;
    }

    this.emit({ type: 'hit-player', amount: damage, pos: { ...p.pos }, heavy, guarded, warded });

    // A depleted ward breaks immediately (may burst with Ashen Burst / Undying Embers).
    if (warded && p.ward <= 0 && p.wardTimer > 0) {
      this.endWard();
    }

    if (p.hp > 0 && damage > 0) {
      // Unbroken: retaliate with an ember counter-nova on every hit taken.
      if (unbroken) this.performUnbrokenCounter();
      // Talent: Thorns — singe attackers when struck.
      if (this.mods.thornsDamage > 0) this.performThorns();
      // Talent: Last Stand — emergency guard when dropping below 35% health.
      if (
        this.mods.lastStand &&
        p.lastStandCooldown <= 0 &&
        p.hp / p.maxHp <= 0.35
      ) {
        p.lastStandCooldown = this.mods.lastStandCooldown;
        p.guardTimer = Math.max(p.guardTimer, 2.5);
        this.emit({ type: 'talent-proc', proc: 'lastStand', pos: { ...p.pos } });
        this.emit({ type: 'guard', pos: { ...p.pos } });
      }
      // Legendary: Last Ember Pendant — emergency Oathfire + guard (shares cooldown slot).
      if (
        this.mods.powers.has('lastEmberPendant') &&
        p.lastStandCooldown <= 0 &&
        p.hp / p.maxHp <= 0.3
      ) {
        p.lastStandCooldown = 18;
        p.guardTimer = Math.max(p.guardTimer, 1.5);
        this.gainResource(60);
        this.emit({ type: 'talent-proc', proc: 'lastStand', pos: { ...p.pos } });
        this.emit({ type: 'guard', pos: { ...p.pos } });
      }
      // Cinderweaver talent: Ashen Rebirth — emergency ward below 30% life.
      if (
        this.kit.id === 'cinderweaver' &&
        this.tn('emberRebirth') > 0 &&
        !warded &&
        p.rebirthCooldown <= 0 &&
        p.hp / p.maxHp <= 0.3
      ) {
        p.rebirthCooldown = 20;
        this.emit({ type: 'talent-proc', proc: 'rebirth', pos: { ...p.pos } });
        this.grantWard(p.maxHp * 0.25, 4);
      }
    }

    if (p.hp <= 0) {
      p.dead = true;
      p.action = { kind: 'idle' };
      p.unbrokenTimer = 0;
      p.stealthTimer = 0;
      p.ward = 0;
      p.wardTimer = 0;
      p.wardAuraTimer = 0;
      this.buffered = [];
      this.emit({ type: 'player-died', pos: { ...p.pos } });
    }
    return true;
  }

  private performUnbrokenCounter(): void {
    const p = this.player;
    const def = SKILL_DEFS.unbroken;
    const fx = this.mods.fx;
    const capstone = this.mods.unbrokenCapstone;
    const radius = def.counterRadius + fx.unbrokenCounterRadiusBonus + (capstone ? 0.4 : 0) + (this.mods.powers.has('ashenAegis') ? 0.8 : 0);
    const dmg =
      def.counterDamage *
      (1 + fx.unbrokenCounterMult + (capstone ? 0.4 : 0)) *
      this.mods.damageMult *
      this.mods.skillDamageMult;
    this.emit({ type: 'unbroken-counter', pos: { ...p.pos }, radius });
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, p.pos) <= radius + e.radius * 0.4) {
        const away = normalize(sub(e.pos, p.pos));
        this.damageEnemy(e, dmg, 'unbrokenCounter', {
          heavy: false,
          knockback: def.counterKnockback,
          knockDir: length(away) > 0.05 ? away : p.facing,
          stun: 0.15,
          canCrit: false,
        });
      }
    }
  }

  private performThorns(): void {
    const p = this.player;
    const dmg = this.mods.thornsDamage * this.mods.damageMult;
    this.emit({ type: 'talent-proc', proc: 'thorns', pos: { ...p.pos } });
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, p.pos) <= 2.3 + e.radius * 0.4) {
        this.damageEnemy(e, dmg, 'thorns', {
          heavy: false,
          knockback: 0,
          stun: 0,
          canCrit: false,
        });
      }
    }
  }

  private resolveBodyOverlaps(): void {
    const p = this.player;
    const active = this.enemies.filter((e) => !e.dead && e.state !== 'spawn');

    // Push enemies out of the player.
    for (const e of active) {
      const d = dist(e.pos, p.pos);
      const minD = e.radius + p.radius;
      if (d < minD) {
        const away = d > 1e-4 ? normalize(sub(e.pos, p.pos)) : { x: 1, y: 0 };
        const pushDist = minD - d + 0.005;
        const moved = moveWithCollision(this.arena, e.pos, away.x * pushDist, away.y * pushDist, e.radius);
        e.pos.x = moved.x;
        e.pos.y = moved.y;
      }
    }

    // Separate enemy pairs.
    for (let i = 0; i < active.length; i += 1) {
      const a = active[i] as EnemyState;
      for (let j = i + 1; j < active.length; j += 1) {
        const b = active[j] as EnemyState;
        const d = dist(a.pos, b.pos);
        const minD = a.radius + b.radius;
        if (d >= minD) continue;
        const away = d > 1e-4 ? normalize(sub(b.pos, a.pos)) : { x: 1, y: 0 };
        const push = (minD - d) * 0.5;
        const ma = moveWithCollision(this.arena, a.pos, -away.x * push, -away.y * push, a.radius);
        a.pos.x = ma.x;
        a.pos.y = ma.y;
        const mb = moveWithCollision(this.arena, b.pos, away.x * push, away.y * push, b.radius);
        b.pos.x = mb.x;
        b.pos.y = mb.y;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Projectiles (D-0): pure-data bolts swept against enemies every step
  // -------------------------------------------------------------------------

  private spawnProjectile(spec: {
    kind: ProjectileKind;
    tone: ProjectileTone;
    skill: CastSkill;
    pos: Vec2;
    dir: Vec2;
    speed: number;
    radius: number;
    range: number;
    damage: number;
    pierce?: number;
    volleyId?: number;
    forceCrit?: boolean;
    critBonus?: number;
    refundMarked?: number;
    refundCap?: number;
    consumeMark?: boolean;
    applyPoison?: number;
    targetPos?: Vec2;
    directStacks?: number;
    directRadius?: number;
    cloudRadius?: number;
    cloudDuration?: number;
    cloudSlowMult?: number;
  }): ProjectileState {
    let dir = normalize(spec.dir);
    if (length(dir) < 0.01) dir = { x: 1, y: 0 };
    const targetPos = spec.targetPos ? { ...spec.targetPos } : undefined;
    const proj: ProjectileState = {
      id: this.nextProjectileId++,
      kind: spec.kind,
      tone: spec.tone,
      skill: spec.skill,
      pos: { ...spec.pos },
      prevPos: { ...spec.pos },
      dir,
      speed: spec.speed,
      radius: spec.radius,
      range: spec.range,
      traveled: 0,
      damage: spec.damage,
      pierce: spec.pierce ?? 0,
      hitIds: [],
      age: 0,
      volleyId: spec.volleyId,
      forceCrit: spec.forceCrit,
      critBonus: spec.critBonus,
      refundMarked: spec.refundMarked,
      refundCap: spec.refundCap,
      refunded: 0,
      consumeMark: spec.consumeMark,
      applyPoison: spec.applyPoison,
      targetPos,
      totalDistance: targetPos ? dist(spec.pos, targetPos) : undefined,
      directStacks: spec.directStacks,
      directRadius: spec.directRadius,
      cloudRadius: spec.cloudRadius,
      cloudDuration: spec.cloudDuration,
      cloudSlowMult: spec.cloudSlowMult,
    };
    this.projectiles.push(proj);
    return proj;
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const proj = this.projectiles[i] as ProjectileState;
      proj.age += dt;
      proj.prevPos = { ...proj.pos };
      const step = proj.speed * dt;
      proj.traveled += step;

      // Lobbed projectiles (Venom Flask) fly straight to their landing point.
      if (proj.targetPos) {
        const total = Math.max(0.001, proj.totalDistance ?? 0.001);
        const remain = Math.max(0, total - proj.traveled);
        proj.pos = { x: proj.targetPos.x - proj.dir.x * remain, y: proj.targetPos.y - proj.dir.y * remain };
        if (proj.traveled >= total || proj.age > 5) {
          this.landVenomFlask(proj);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      proj.pos = { x: proj.pos.x + proj.dir.x * step, y: proj.pos.y + proj.dir.y * step };
      let remove = false;
      let hitSomething = false;
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn' || proj.hitIds.includes(e.id)) continue;
        const closest = distanceToSegment(e.pos, proj.prevPos, proj.pos);
        if (closest.d > proj.radius + e.radius) continue;
        proj.hitIds.push(e.id);
        hitSomething = true;
        this.onProjectileHit(proj, e);
        if (proj.pierce > 0) {
          proj.pierce -= 1;
        } else {
          remove = true;
          break;
        }
      }

      if (!remove && (proj.traveled >= proj.range || collides(this.arena, proj.pos.x, proj.pos.y, 0.05))) {
        remove = true;
        if (!hitSomething) {
          this.emit({ type: 'projectile-burst', pos: { ...proj.pos }, projectile: proj.kind, tone: proj.tone });
        }
      }
      if (remove) this.projectiles.splice(i, 1);
    }
  }

  private onProjectileHit(proj: ProjectileState, enemy: EnemyState): void {
    const p = this.player;
    const basic = this.kit.basic;
    const marked = enemy.markTimer > 0;
    let dmg = proj.damage;
    let kind: HitKind = 'basic';
    let consumeMark = false;

    switch (proj.kind) {
      case 'bolt':
        // Gloamhunter basic attack: restore Focus on hit.
        this.gainResource(basic.resourceGainPerHit);
        break;
      case 'emberBolt':
        // Cinderweaver basic attack: restore Ember on hit; Kindle stack applied below.
        this.gainResource(basic.resourceGainPerHit);
        break;
      case 'piercingShot':
        kind = 'piercingShot';
        if (proj.consumeMark && marked) {
          dmg *= 1.6;
          consumeMark = true;
        }
        break;
      case 'fanOfThorns': {
        kind = 'fanOfThorns';
        if (proj.volleyId != null) {
          let counts = this.volleyHits.get(proj.volleyId);
          if (!counts) {
            counts = new Map<number, number>();
            this.volleyHits.set(proj.volleyId, counts);
          }
          const n = counts.get(enemy.id) ?? 0;
          const table = GLOAM_SKILL_DEFS.fanOfThorns.repeatMult;
          const mult = table[Math.min(n, table.length - 1)] ?? 0.35;
          counts.set(enemy.id, n + 1);
          dmg *= mult;
        }
        break;
      }
      default:
        break;
    }

    const firstStrike = proj.hitIds.length === 1;
    this.damageEnemy(enemy, dmg, kind, {
      heavy: proj.kind === 'piercingShot',
      knockback: proj.kind === 'piercingShot' ? 0.22 : basic.knockback,
      knockDir: proj.dir,
      stun: 0,
      forceCrit: proj.forceCrit === true && firstStrike,
      critMultBonus: proj.critBonus ?? 0,
    });

    // Focus refunds for Piercing Shot on marked targets (capped per cast).
    if (proj.kind === 'piercingShot' && marked) {
      if ((proj.refundMarked ?? 0) > 0) {
        const cap = proj.refundCap ?? 1;
        const used = proj.refunded ?? 0;
        if (used < cap) {
          proj.refunded = used + 1;
          this.gainResource(proj.refundMarked ?? 0);
        }
      }
      if (consumeMark) {
        enemy.markTimer = 0;
        this.emit({ type: 'mark-burst', pos: { ...enemy.pos }, radius: 1.4 });
      }
    }
    if (proj.kind === 'fanOfThorns' && (proj.applyPoison ?? 0) > 0 && !enemy.dead) {
      this.applyPoison(enemy, proj.applyPoison ?? 0);
    }
    if (proj.kind === 'emberBolt' && !enemy.dead) {
      this.addKindleStacks(enemy, 1);
    }
    this.emit({ type: 'projectile-burst', pos: { ...enemy.pos }, projectile: proj.kind, tone: proj.tone });
    p.lastCombatTime = this.time;
  }

  private landVenomFlask(proj: ProjectileState): void {
    const def = GLOAM_SKILL_DEFS.venomFlask;
    const pos = proj.targetPos ?? proj.pos;
    const directRadius = proj.directRadius ?? 1.1;
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, pos) <= directRadius + e.radius * 0.4) {
        this.damageEnemy(e, proj.damage, 'venomFlask', { heavy: false, knockback: 0, knockDir: proj.dir, stun: 0 });
        if (!e.dead) this.applyPoison(e, proj.directStacks ?? def.directStacks);
      }
    }
    const radius = proj.cloudRadius ?? def.radius;
    const duration = proj.cloudDuration ?? def.cloudDuration;
    this.poisonClouds.push({
      pos: { ...pos },
      radius,
      remaining: duration,
      duration,
      tickTimer: 0.2,
      tickInterval: def.cloudTickInterval,
      stacksPerTick: def.cloudStacksPerTick,
      damage: 0,
    });
    this.emit({ type: 'venom-cloud', pos: { ...pos }, radius, duration });
    this.emit({ type: 'projectile-burst', pos: { ...pos }, projectile: proj.kind, tone: proj.tone });
  }

  private updatePoisonClouds(dt: number): void {
    for (let i = this.poisonClouds.length - 1; i >= 0; i -= 1) {
      const cloud = this.poisonClouds[i] as PoisonCloudState;
      cloud.remaining -= dt;
      cloud.tickTimer -= dt;
      if (cloud.tickTimer <= 0) {
        cloud.tickTimer += cloud.tickInterval;
        for (const e of [...this.enemies]) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.pos, cloud.pos) <= cloud.radius + e.radius * 0.4) {
            this.applyPoison(e, cloud.stacksPerTick);
          }
        }
      }
      if (cloud.remaining <= 0) this.poisonClouds.splice(i, 1);
    }
  }

  private updateSmokeClouds(dt: number): void {
    for (let i = this.smokeClouds.length - 1; i >= 0; i -= 1) {
      const cloud = this.smokeClouds[i] as SmokeCloudState;
      cloud.remaining -= dt;
      if (cloud.remaining <= 0) this.smokeClouds.splice(i, 1);
    }
  }

  private updateVolleys(dt: number): void {
    const def = GLOAM_SKILL_DEFS.riftVolley;
    for (let i = this.volleys.length - 1; i >= 0; i -= 1) {
      const v = this.volleys[i] as VolleyState;
      let done = false;
      if (v.wavesLeft > 0) {
        v.timer -= dt;
        while (v.timer <= 0 && v.wavesLeft > 0) {
          v.timer += v.interval;
          v.wavesLeft -= 1;
          v.wavesFired += 1;
          this.fireVolleyWave(v);
          if (v.wavesLeft === 0) {
            if (v.linger) {
              v.lingerRemaining = def.lingerDuration;
              v.lingerTickTimer = def.lingerTickInterval;
            } else {
              done = true;
            }
          }
          if (done) break;
        }
      } else if (v.linger) {
        v.lingerRemaining -= dt;
        v.lingerTickTimer -= dt;
        if (v.lingerTickTimer <= 0) {
          v.lingerTickTimer += v.lingerTickInterval;
          for (const e of [...this.enemies]) {
            if (e.dead || e.state === 'spawn') continue;
            if (dist(e.pos, v.pos) <= v.radius + e.radius * 0.4) {
              this.damageEnemy(e, v.lingerTickDamage, 'riftVolley', { heavy: false, knockback: 0, stun: 0, canCrit: false });
            }
          }
        }
        if (v.lingerRemaining <= 0) done = true;
      } else {
        done = true;
      }
      if (done) this.volleys.splice(i, 1);
    }
  }

  private fireVolleyWave(v: VolleyState): void {
    this.emit({ type: 'volley-wave', pos: { ...v.pos }, radius: v.radius, wave: v.wavesFired, wavesTotal: v.wavesTotal });
    const markedInside: EnemyState[] = [];
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, v.pos) <= v.radius + e.radius * 0.4) {
        if (e.markTimer > 0) markedInside.push(e);
        this.damageEnemy(e, v.damage, 'riftVolley', {
          heavy: false,
          knockback: 0,
          knockDir: { x: 0, y: 1 },
          stun: 0,
        });
      }
    }
    // Marked enemies caught in the volley detonate their mark for area damage.
    for (const m of markedInside) {
      if (m.markTimer <= 0) continue;
      m.markTimer = 0;
      this.emit({ type: 'mark-burst', pos: { ...m.pos }, radius: v.markExplodeRadius });
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn') continue;
        if (dist(e.pos, m.pos) <= v.markExplodeRadius + e.radius * 0.4) {
          const away = normalize(sub(e.pos, m.pos));
          this.damageEnemy(e, v.markExplodeDamage, 'markExplode', {
            heavy: false,
            knockback: 0.25,
            knockDir: length(away) > 0.05 ? away : { x: 0, y: 1 },
            stun: 0,
            canCrit: false,
          });
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Gloamhunter (D-1): marks, poison, smoke & stealth
  // -------------------------------------------------------------------------

  private isStandingInFire(enemy: EnemyState): boolean {
    return this.burnPatches.some((patch) => dist(patch.pos, enemy.pos) <= patch.radius + enemy.radius * 0.4);
  }

  private applyMark(enemy: EnemyState, duration: number): void {
    if (enemy.dead || enemy.state === 'spawn') return;
    enemy.markTimer = Math.max(enemy.markTimer, duration);
    this.emit({ type: 'mark-apply', enemyId: enemy.id, pos: { ...enemy.pos } });
  }

  private applyPoison(enemy: EnemyState, stacks: number): void {
    if (enemy.dead || enemy.state === 'spawn' || stacks <= 0) return;
    const def = GLOAM_SKILL_DEFS.venomFlask;
    const wasZero = enemy.poisonStacks <= 0;
    enemy.poisonStacks = Math.min(def.maxStacks, enemy.poisonStacks + stacks);
    enemy.poisonTimer = Math.max(enemy.poisonTimer, def.poisonDuration);
    if (wasZero) enemy.poisonTickTimer = def.poisonTickInterval;
  }

  /** Cursor-assisted target pick for Hunter's Mark: nearest to cursor within assist range, else nearest to hero. */
  private pickMarkTarget(aim: Vec2): EnemyState | null {
    const def = GLOAM_SKILL_DEFS.huntersMark;
    const p = this.player;
    let best: EnemyState | null = null;
    let bestScore = Infinity;
    let nearest: EnemyState | null = null;
    let nearestD = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const dPlayer = dist(e.pos, p.pos);
      if (dPlayer > def.range) continue;
      const dAim = dist(e.pos, aim);
      if (dAim < bestScore) {
        best = e;
        bestScore = dAim;
      }
      if (dPlayer < nearestD) {
        nearest = e;
        nearestD = dPlayer;
      }
    }
    if (best && bestScore <= def.aimAssist + best.radius) return best;
    return nearest;
  }

  /** Break stealth when an attack starts; 蔽日 staggers nearby enemies when stealth breaks. */
  private breakStealth(): void {
    const p = this.player;
    if (p.stealthTimer <= 0) return;
    p.stealthTimer = 0;
    const stun = this.fxNum('smokeBurstStun');
    const radius = 2.4;
    this.emit({ type: 'stealth-break', pos: { ...p.pos }, radius, stun });
    if (stun > 0) {
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn') continue;
        if (dist(e.pos, p.pos) <= radius + e.radius * 0.4) this.stunEnemy(e, stun);
      }
    }
  }

  private breakStealthIfAny(_source: 'skill'): void {
    if (this.player.stealthTimer > 0) this.breakStealth();
  }

  private performPiercingShot(facing: Vec2): void {
    const def = GLOAM_SKILL_DEFS.piercingShot;
    const p = this.player;
    const dmg = def.damage * (1 + this.fxNum('pierceDamageMult')) * this.mods.damageMult * this.mods.skillDamageMult;
    const radius = def.radius + this.fxNum('pierceRadiusBonus');
    const refundMarked = def.refundOnMarked + this.fxNum('pierceRefundBonus');
    const fire = (dir: Vec2, mult: number): void => {
      this.spawnProjectile({
        kind: 'piercingShot',
        tone: 'pierce',
        skill: 'piercingShot',
        pos: { ...p.pos },
        dir,
        speed: def.speed,
        radius,
        range: def.range,
        damage: dmg * mult,
        pierce: 99,
        refundMarked,
        refundCap: def.refundCap,
        consumeMark: this.fxFlag('pierceRend'),
      });
    };
    fire(facing, 1);
    if (this.fxFlag('pierceTwin')) fire(rotateVec(facing, 8 * DEG), 0.6);
    p.lastCombatTime = this.time;
  }

  private performFanOfThorns(facing: Vec2): void {
    const def = GLOAM_SKILL_DEFS.fanOfThorns;
    const p = this.player;
    const count = Math.max(1, Math.round(def.projectiles + this.fxNum('fanCountBonus')));
    const spread = Math.max(8, def.spreadDeg + this.fxNum('fanArcBonus')) * DEG;
    const volleyId = this.nextVolleyId++;
    const dmg = def.damage * (1 + this.fxNum('fanDamageMult')) * this.mods.damageMult * this.mods.skillDamageMult;
    const base = Math.atan2(facing.y, facing.x);
    this.volleyHits.set(volleyId, new Map<number, number>());
    for (let i = 0; i < count; i += 1) {
      const t = count > 1 ? i / (count - 1) - 0.5 : 0;
      const a = base + t * spread;
      this.spawnProjectile({
        kind: 'fanOfThorns',
        tone: 'thorn',
        skill: 'fanOfThorns',
        pos: { ...p.pos },
        dir: { x: Math.cos(a), y: Math.sin(a) },
        speed: def.speed,
        radius: def.radius,
        range: def.range,
        damage: dmg,
        pierce: Math.round(this.fxNum('fanPierce')),
        volleyId,
        applyPoison: this.fxFlag('fanPoison') ? 1 : 0,
      });
    }
    p.lastCombatTime = this.time;
  }

  private performHuntersMark(aim: Vec2): void {
    const def = GLOAM_SKILL_DEFS.huntersMark;
    const p = this.player;
    let primary: EnemyState | null = null;
    let bestD = 2.6;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const d = dist(e.pos, aim);
      if (d <= bestD) {
        bestD = d;
        primary = e;
      }
    }
    if (!primary) primary = this.pickMarkTarget(aim);
    if (!primary) return;
    const duration = def.duration + this.fxNum('markDurationBonus');
    this.applyMark(primary, duration);
    const cleave = this.fxNum('markCleaveRadius');
    if (cleave > 0) {
      for (const e of this.enemies) {
        if (e === primary || e.dead || e.state === 'spawn') continue;
        if (dist(e.pos, primary.pos) <= cleave + e.radius * 0.4) this.applyMark(e, duration);
      }
    }
    p.lastCombatTime = this.time;
  }

  private performVenomFlask(aim: Vec2): void {
    const def = GLOAM_SKILL_DEFS.venomFlask;
    const p = this.player;
    const to = sub(aim, p.pos);
    const len = length(to);
    const dir = len > 0.1 ? normalize(to) : { ...p.facing };
    const d = clamp(len, 0.8, def.range);
    const target = { x: p.pos.x + dir.x * d, y: p.pos.y + dir.y * d };
    const paralyze = this.fxNum('flaskParalyzeSlow');
    this.spawnProjectile({
      kind: 'venomFlask',
      tone: 'venom',
      skill: 'venomFlask',
      pos: { ...p.pos },
      dir,
      speed: def.speed,
      radius: 0.3,
      range: d,
      damage: def.damage * (1 + this.fxNum('flaskDirectMult')) * this.mods.damageMult * this.mods.skillDamageMult,
      targetPos: target,
      directStacks: def.directStacks,
      directRadius: 1.1,
      cloudRadius: def.radius + this.fxNum('flaskRadiusBonus'),
      cloudDuration: def.cloudDuration,
      cloudSlowMult: paralyze > 0 ? 1 - paralyze : 1,
    });
    p.lastCombatTime = this.time;
  }

  private performRiftVolley(aim: Vec2): void {
    const def = GLOAM_SKILL_DEFS.riftVolley;
    const p = this.player;
    const to = sub(aim, p.pos);
    const len = length(to);
    const dir = len > 0.05 ? normalize(to) : { ...p.facing };
    const d = clamp(len, 1.0, def.range);
    const pos = { x: p.pos.x + dir.x * d, y: p.pos.y + dir.y * d };
    const wavesTotal = def.waves + Math.round(this.fxNum('volleyWavesBonus'));
    this.volleys.push({
      pos,
      radius: def.radius + this.fxNum('volleyRadiusBonus'),
      wavesLeft: wavesTotal,
      wavesTotal,
      wavesFired: 0,
      timer: def.firstWaveDelay,
      interval: def.waveInterval,
      damage: def.damage * this.mods.damageMult * this.mods.skillDamageMult,
      markExplodeDamage:
        def.markExplodeDamage * (1 + this.fxNum('volleyMarkMult')) * this.mods.damageMult * this.mods.skillDamageMult,
      markExplodeRadius: def.markExplodeRadius + this.fxNum('volleyMarkRadiusBonus'),
      linger: this.fxFlag('volleyLinger'),
      lingerRemaining: 0,
      lingerTickTimer: 0,
      lingerTickDamage: def.lingerTickDamage * this.mods.damageMult * this.mods.skillDamageMult,
      lingerTickInterval: def.lingerTickInterval,
    });
    p.lastCombatTime = this.time;
  }

  /** Death triggers for Gloamhunter: marked kills refresh Smoke Veil; poison / mark talents detonate. */
  private onGloamKill(enemy: EnemyState): void {
    const p = this.player;
    if (enemy.markTimer > 0) {
      enemy.markTimer = 0;
      p.cooldowns.smokeVeil = 0;
      if (this.tn('markEcho') > 0) {
        this.emit({ type: 'talent-proc', proc: 'markEcho', pos: { ...enemy.pos } });
        this.emit({ type: 'mark-burst', pos: { ...enemy.pos }, radius: 1.8 });
        const dmg = 24 * this.mods.damageMult * this.mods.skillDamageMult;
        for (const e of [...this.enemies]) {
          if (e.dead || e.state === 'spawn' || e.id === enemy.id) continue;
          if (dist(e.pos, enemy.pos) <= 1.8 + e.radius * 0.4) {
            const away = normalize(sub(e.pos, enemy.pos));
            this.damageEnemy(e, dmg, 'markExplode', {
              heavy: false,
              knockback: 0.3,
              knockDir: length(away) > 0.05 ? away : { x: 0, y: 1 },
              stun: 0,
              canCrit: false,
            });
          }
        }
      }
    }
    if (enemy.poisonStacks > 0) {
      const stacks = enemy.poisonStacks;
      if (this.fxFlag('flaskBurst')) {
        this.emit({ type: 'talent-proc', proc: 'poisonBurst', pos: { ...enemy.pos } });
        const burstDmg = (this.fxNum('flaskBurstDamage') || 14) * this.mods.damageMult * this.mods.skillDamageMult;
        for (const e of [...this.enemies]) {
          if (e.dead || e.state === 'spawn' || e.id === enemy.id) continue;
          if (dist(e.pos, enemy.pos) <= 2.2 + e.radius * 0.4) {
            this.damageEnemy(e, burstDmg, 'poison', { heavy: false, knockback: 0, stun: 0, canCrit: false });
            if (!e.dead) this.applyPoison(e, 2);
          }
        }
      } else if (this.tn('poisonSpread') > 0) {
        this.emit({ type: 'talent-proc', proc: 'poisonBurst', pos: { ...enemy.pos } });
        for (const e of [...this.enemies]) {
          if (e.dead || e.state === 'spawn' || e.id === enemy.id) continue;
          if (dist(e.pos, enemy.pos) <= 2.4 + e.radius * 0.4) this.applyPoison(e, Math.min(2, stacks));
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Cinderweaver (D-2): Kindle stacks, chill / freeze, Ashen Ward, rifts
  // -------------------------------------------------------------------------

  private addKindleStacks(enemy: EnemyState, n: number): void {
    if (enemy.dead || enemy.state === 'spawn' || n <= 0) return;
    enemy.kindleStacks = Math.min(CINDER_KINDLE_STACKS, enemy.kindleStacks + n);
    enemy.kindleTimer = CINDER_SKILL_DEFS.kindle.stackDuration;
  }

  private applyChill(enemy: EnemyState, duration: number, slowMult: number): void {
    if (enemy.dead || enemy.state === 'spawn' || duration <= 0) return;
    enemy.chillTimer = Math.max(enemy.chillTimer, duration);
    enemy.chillSlowMult = slowMult;
    enemy.slowTimer = Math.max(enemy.slowTimer, duration);
    enemy.slowMult = Math.min(enemy.slowMult <= 0 ? 1 : enemy.slowMult, slowMult);
  }

  private applyFreeze(enemy: EnemyState, duration: number): void {
    if (enemy.dead || enemy.state === 'spawn' || duration <= 0) return;
    enemy.frozenTimer = Math.max(enemy.frozenTimer, duration);
    enemy.chillTimer = 0;
    enemy.slowTimer = 0;
    enemy.slowMult = 1;
    this.stunEnemy(enemy, duration);
    if (this.tn('freezeSpread') > 0) {
      for (const o of [...this.enemies]) {
        if (o.dead || o.state === 'spawn' || o.id === enemy.id) continue;
        if (dist(o.pos, enemy.pos) <= 2.4 + o.radius * 0.4) {
          this.applyChill(o, 2.5, CINDER_SKILL_DEFS.frostveilNova.chillSlowMult);
        }
      }
    }
  }

  private grantWard(amount: number, duration: number): void {
    const p = this.player;
    if (amount <= 0 || duration <= 0 || p.dead) return;
    const fresh = p.ward <= 0 || p.wardTimer <= 0;
    if (fresh) p.wardAbsorbed = 0;
    const rounded = Math.max(1, Math.round(amount));
    p.ward = Math.max(p.ward, rounded);
    p.wardTimer = Math.max(p.wardTimer, duration);
    if (fresh) p.wardAuraTimer = CINDER_SKILL_DEFS.ashenWard.auraTickInterval;
    this.emit({ type: 'ward-gain', pos: { ...p.pos }, amount: rounded, duration });
  }

  /** End the active Ashen Ward (expiry or break); Ashen Burst / Undying Embers detonate it. */
  private endWard(): void {
    const p = this.player;
    if (p.ward <= 0 && p.wardTimer <= 0) return;
    const def = CINDER_SKILL_DEFS.ashenWard;
    const absorbed = p.wardAbsorbed;
    const pos = { ...p.pos };
    const burst = this.fxFlag('wardBurst') || this.tn('wardBurstTalent') > 0;
    p.ward = 0;
    p.wardTimer = 0;
    p.wardAbsorbed = 0;
    p.wardAuraTimer = 0;
    this.emit({ type: 'ward-end', pos, radius: def.burstRadius, burst });
    if (!burst) return;
    this.emit({ type: 'talent-proc', proc: 'wardBurst', pos });
    const dmg = (def.burstBase + absorbed * def.burstAbsorbRatio) * this.mods.damageMult * this.mods.skillDamageMult;
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, pos) <= def.burstRadius + e.radius * 0.4) {
        const away = normalize(sub(e.pos, pos));
        this.damageEnemy(e, dmg, 'ashenWard', {
          heavy: false,
          knockback: 0.4,
          knockDir: length(away) > 0.05 ? away : this.player.facing,
          stun: 0,
          canCrit: false,
        });
      }
    }
  }

  private updateWard(dt: number): void {
    const p = this.player;
    if (p.wardTimer <= 0 && p.ward <= 0) return;
    const def = CINDER_SKILL_DEFS.ashenWard;
    p.wardTimer -= dt;
    p.wardAuraTimer -= dt;
    if (p.wardAuraTimer <= 0 && p.wardTimer > 0) {
      p.wardAuraTimer += def.auraTickInterval;
      const radius = def.auraRadius + this.fxNum('wardAuraRadiusBonus');
      const dmg =
        def.auraTickDamage * (1 + this.fxNum('wardAuraMult')) * this.mods.damageMult * this.mods.skillDamageMult;
      let hits = 0;
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn') continue;
        if (dist(e.pos, p.pos) <= radius + e.radius * 0.4) {
          hits += 1;
          this.damageEnemy(e, dmg, 'ashenWard', { heavy: false, knockback: 0, stun: 0, canCrit: false });
        }
      }
      if (hits > 0 && this.fxNum('wardEmberGain') > 0) this.gainResource(this.fxNum('wardEmberGain') * hits);
    }
    if (p.wardTimer <= 0 && p.ward > 0) {
      // Expired with shield left → detonate if a burst source is active, otherwise just fade.
      this.endWard();
    } else if (p.wardTimer <= 0) {
      p.wardTimer = 0;
      p.wardAuraTimer = 0;
    }
  }

  private performKindle(aim: Vec2): void {
    const def = CINDER_SKILL_DEFS.kindle;
    const p = this.player;
    const to = sub(aim, p.pos);
    const len = length(to);
    const dir = len > 0.05 ? normalize(to) : { ...p.facing };
    const d = clamp(len, 0.6, def.range);
    const center = { x: p.pos.x + dir.x * d, y: p.pos.y + dir.y * d };
    const radius = def.radius + this.fxNum('kindleRadiusBonus');
    const dmgMult = 1 + this.fxNum('kindleDamageMult') + this.tn('kindleDamagePct');

    const hitEnemies = this.enemies.filter(
      (e) => !e.dead && e.state !== 'spawn' && dist(e.pos, center) <= radius + e.radius * 0.4,
    );
    let detonated = 0;
    let chilledDetonated = 0;
    let refundTargets = 0;
    for (const e of [...hitEnemies]) {
      const stacks = e.kindleStacks;
      const wasChilled = e.chillTimer > 0 || e.frozenTimer > 0;
      const wasBurning = this.isStandingInFire(e);
      let dmg = (def.baseDamage + def.damagePerStack * stacks) * dmgMult * this.mods.damageMult * this.mods.skillDamageMult;
      if (wasChilled) dmg *= 1 + def.chillBonus;
      if (this.fxFlag('kindleBlaze') && wasBurning) dmg *= 1.5;
      e.kindleStacks = 0;
      e.kindleTimer = 0;
      // Chill is consumed by Kindle, but stays on the target during damage so frost
      // amplifiers (Frostbite / Winter Breath / Frost Mastery) still apply to this hit.
      const killed = this.damageEnemy(e, dmg, 'kindle', { heavy: false, knockback: 0, stun: 0 });
      e.chillTimer = 0;
      if (stacks > 0 || wasChilled) {
        detonated += 1;
        refundTargets += 1;
        if (wasChilled) chilledDetonated += 1;
      }
      if (wasChilled && !killed) this.applyFreeze(e, def.freezeDuration);
    }

    // Ember refunds: capped targets × per-target value, boosted by talents.
    const capped = Math.min(def.refundCap, refundTargets);
    let refund = capped * def.refundPerTarget;
    if (this.tn('winterBreath') > 0) refund += Math.min(def.refundCap, chilledDetonated) * def.refundPerTarget;
    refund *= 1 + this.tn('emberRefundPct');
    if (this.tn('eternalFlame') > 0) refund += capped * 4;
    if (refund > 0) this.gainResource(refund);

    if (this.fxFlag('kindleChain')) {
      for (const src of hitEnemies) {
        for (const o of [...this.enemies]) {
          if (o.dead || o.state === 'spawn' || o.id === src.id) continue;
          if (dist(o.pos, src.pos) <= 2.4 + o.radius * 0.4) this.addKindleStacks(o, 1);
        }
      }
    }
    if (this.fxFlag('kindleRekindle') && detonated >= 2) {
      this.spawnBurnPatch(
        center,
        2.2,
        2.5,
        Math.max(1, Math.round(7 * this.mods.burnDamageMult)),
        0.45 * (this.tn('eternalFlame') > 0 ? 0.75 : 1),
        1,
        true,
      );
    }
    this.emit({ type: 'kindle-burst', pos: center, radius, targets: detonated });
    p.lastCombatTime = this.time;
  }

  private performFrostveilNova(): void {
    const def = CINDER_SKILL_DEFS.frostveilNova;
    const p = this.player;
    const radius = def.radius + this.fxNum('novaRadiusBonus') + (this.tn('winterDomain') > 0 ? 1.0 : 0);
    const dmg = def.damage * (1 + this.fxNum('novaDamageMult')) * this.mods.damageMult * this.mods.skillDamageMult;
    const slowMult = clamp(def.chillSlowMult + this.fxNum('novaSlowBonus'), 0.15, 0.95);
    const chillDur = def.chillDuration + this.fxNum('novaChillBonus') + this.tn('chillDurationBonus');
    this.emit({ type: 'frost-nova', pos: { ...p.pos }, radius });
    for (const e of [...this.enemies]) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.pos, p.pos) <= radius + e.radius * 0.4) {
        const wasChilled = e.chillTimer > 0 || e.frozenTimer > 0;
        const away = normalize(sub(e.pos, p.pos));
        this.damageEnemy(e, dmg, 'frostveilNova', {
          heavy: false,
          knockback: def.knockback,
          knockDir: length(away) > 0.05 ? away : p.facing,
          stun: 0,
        });
        if (!e.dead) {
          if (wasChilled) this.applyFreeze(e, def.refreeze);
          else this.applyChill(e, chillDur, slowMult);
        }
      }
    }
    const ward = this.fxNum('novaWard');
    if (ward > 0) this.grantWard(ward, 4);
    p.lastCombatTime = this.time;
  }

  private performAshenWard(): void {
    const def = CINDER_SKILL_DEFS.ashenWard;
    const amount = def.shield * (1 + this.fxNum('wardShieldMult') + this.tn('wardShieldPct'));
    this.grantWard(amount, def.duration + this.fxNum('wardDurationBonus'));
    this.player.lastCombatTime = this.time;
  }

  private performMeteorSigil(aim: Vec2): void {
    const def = CINDER_SKILL_DEFS.meteorSigil;
    const p = this.player;
    const to = sub(aim, p.pos);
    const len = length(to);
    const dir = len > 0.05 ? normalize(to) : { ...p.facing };
    const d = clamp(len, 0.8, def.range);
    const pos = { x: p.pos.x + dir.x * d, y: p.pos.y + dir.y * d };
    const delay = Math.max(0.25, def.delay + this.fxNum('meteorDelayBonus'));
    const radius = def.radius + this.fxNum('meteorRadiusBonus');
    const core = this.fxFlag('meteorCore');
    const dmg = def.damage * this.mods.damageMult * this.mods.skillDamageMult;
    const burnTick = Math.max(1, Math.round(def.burnTickDamage * (core ? 1.5 : 1) * this.mods.burnDamageMult));
    const tickInterval = def.burnTickInterval * (this.tn('eternalFlame') > 0 ? 0.75 : 1);
    const makeBlast = (timer: number, damage: number, leavesBurn: boolean): MeteorBlastState => ({
      pos: { ...pos },
      radius,
      timer,
      delay: timer,
      damage,
      stun: def.stun,
      burningBonus: def.burningBonus,
      twin: !leavesBurn,
      leavesBurn,
      burnRadius: def.burnRadius + this.fxNum('meteorBurnRadiusBonus'),
      burnDuration: core ? 4.5 : def.burnDuration,
      burnTickDamage: burnTick,
      burnTickInterval: tickInterval,
      burnSlowMult: core ? 0.75 : 1,
    });
    this.meteorBlasts.push(makeBlast(delay, dmg, true));
    if (this.fxFlag('meteorTwin')) this.meteorBlasts.push(makeBlast(delay + def.twinDelay, dmg * def.twinRatio, false));
    this.emit({ type: 'meteor-sigil', pos: { ...pos }, radius, delay });
    p.lastCombatTime = this.time;
  }

  private updateMeteorBlasts(dt: number): void {
    for (let i = this.meteorBlasts.length - 1; i >= 0; i -= 1) {
      const b = this.meteorBlasts[i] as MeteorBlastState;
      b.timer -= dt;
      if (b.timer > 0) continue;
      this.meteorBlasts.splice(i, 1);
      this.emit({ type: 'impact', pos: { ...b.pos }, radius: b.radius });
      this.emit({ type: 'meteor-impact', pos: { ...b.pos }, radius: b.radius });
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn') continue;
        if (dist(e.pos, b.pos) <= b.radius + e.radius * 0.4) {
          const burning = this.isStandingInFire(e);
          const dmg = b.damage * (burning ? 1 + b.burningBonus : 1);
          const away = normalize(sub(e.pos, b.pos));
          this.damageEnemy(e, dmg, 'meteorSigil', {
            heavy: true,
            knockback: 0.8,
            knockDir: length(away) > 0.05 ? away : this.player.facing,
            stun: b.stun,
          });
        }
      }
      if (b.leavesBurn) {
        this.spawnBurnPatch(b.pos, b.burnRadius, b.burnDuration, b.burnTickDamage, b.burnTickInterval, b.burnSlowMult, true);
      }
    }
  }

  private performGloamRift(aim: Vec2): void {
    const def = CINDER_SKILL_DEFS.gloamRift;
    const p = this.player;
    const to = sub(aim, p.pos);
    const len = length(to);
    const dir = len > 0.05 ? normalize(to) : { ...p.facing };
    const d = clamp(len, 0.8, def.range);
    const pos = { x: p.pos.x + dir.x * d, y: p.pos.y + dir.y * d };
    const duration = def.duration + this.fxNum('riftDurationBonus');
    const riftMult = (1 + this.tn('riftDamagePct')) * this.mods.damageMult * this.mods.skillDamageMult;
    const radius = def.radius + this.fxNum('riftRadiusBonus');
    this.rifts.push({
      pos,
      radius,
      remaining: duration,
      duration,
      tickTimer: 0,
      tickInterval: def.tickInterval,
      damage: def.tickDamage * riftMult,
      pullSpeed: def.pullSpeed,
      collapse: this.fxFlag('riftCollapse'),
      collapseDamage: def.collapseDamage * (1 + this.fxNum('riftCollapseMult')) * this.mods.damageMult * this.mods.skillDamageMult,
      chill: this.fxFlag('riftChill'),
      chillSlowMult: def.chillSlowMult,
    });
    this.emit({ type: 'rift-open', pos: { ...pos }, radius, duration });
    p.lastCombatTime = this.time;
  }

  private updateRifts(dt: number): void {
    for (let i = this.rifts.length - 1; i >= 0; i -= 1) {
      const rift = this.rifts[i] as RiftState;
      rift.remaining -= dt;
      rift.tickTimer -= dt;
      const active = rift.remaining > -0.001;
      for (const e of [...this.enemies]) {
        if (e.dead || e.state === 'spawn') continue;
        const d = dist(e.pos, rift.pos);
        if (d > rift.radius + e.radius * 0.4) continue;
        if (rift.chill && active) this.applyChill(e, 0.35, rift.chillSlowMult);
        if (active && d > 0.35) {
          const dir = normalize(sub(rift.pos, e.pos));
          const step = Math.min(rift.pullSpeed * dt, d - 0.3);
          if (step > 0) {
            const moved = moveWithCollision(this.arena, e.pos, dir.x * step, dir.y * step, e.radius);
            e.pos.x = moved.x;
            e.pos.y = moved.y;
          }
        }
      }
      if (rift.tickTimer <= 0 && active) {
        rift.tickTimer += rift.tickInterval;
        for (const e of [...this.enemies]) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.pos, rift.pos) <= rift.radius + e.radius * 0.4) {
            this.damageEnemy(e, rift.damage, 'gloamRift', { heavy: false, knockback: 0, stun: 0, canCrit: false });
          }
        }
      }
      if (rift.remaining <= 0) {
        this.rifts.splice(i, 1);
        if (rift.collapse) {
          this.emit({ type: 'impact', pos: { ...rift.pos }, radius: rift.radius });
          for (const e of [...this.enemies]) {
            if (e.dead || e.state === 'spawn') continue;
            if (dist(e.pos, rift.pos) <= rift.radius + e.radius * 0.4) {
              const away = normalize(sub(e.pos, rift.pos));
              this.damageEnemy(e, rift.collapseDamage, 'gloamRift', {
                heavy: true,
                knockback: 0.4,
                knockDir: length(away) > 0.05 ? away : this.player.facing,
                stun: 0,
                canCrit: false,
              });
            }
          }
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Hazards & cleanup
  // -------------------------------------------------------------------------

  /** D-24 (C): activate shrines / springs / cursed chests / breakable objects near the hero. */
  private updateInteractables(dt: number): void {
    if (this.interactables.length === 0) return;
    const p = this.player;
    if (p.dead) return;
    for (const it of this.interactables) {
      if (it.cooldown > 0) it.cooldown = Math.max(0, it.cooldown - dt);
      if (it.used || it.cooldown > 0) continue;
      const d = dist(p.pos, it.pos);
      if (it.kind === 'shrine') {
        if (d > it.radius) continue;
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * EXPLORATION.shrineHealPct));
        p.resource = p.maxResource;
        it.cooldown = EXPLORATION.shrineCooldown;
        this.emit({ type: 'shrine-bless', pos: { ...it.pos } });
      } else if (it.kind === 'spring') {
        if (d > it.radius || p.hp >= p.maxHp) continue;
        const heal = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * EXPLORATION.springHealPct));
        p.hp += heal;
        it.cooldown = EXPLORATION.springCooldown;
        this.emit({ type: 'spring-heal', pos: { ...it.pos }, amount: heal });
      } else if (it.kind === 'cursedChest') {
        if (d > it.radius || p.hp <= p.maxHp * EXPLORATION.cursedMinHpPct) continue;
        it.used = true;
        const hpCost = Math.max(1, Math.round(p.maxHp * EXPLORATION.cursedHpCostPct));
        p.hp = Math.max(1, p.hp - hpCost);
        p.hitFlash = Math.max(p.hitFlash, 0.14);
        this.emit({ type: 'cursed-chest', pos: { ...it.pos }, hpCost });
        this.spawnLootGold(it.pos, this.rng.int(EXPLORATION.cursedGold[0], EXPLORATION.cursedGold[1]));
        this.spawnLootMaterial(it.pos, 'emberDust', EXPLORATION.cursedEmberDust);
        this.spawnLootMaterial(it.pos, 'shard', EXPLORATION.cursedShard);
        const baseIlvl = this.rift ? this.rift.itemIlvl : 4 + Math.floor(this.wave * 0.9);
        const ilvl = Math.max(1, Math.min(30, baseIlvl + this.lootIlvlBonus));
        const roll = this.rng.next();
        const rarity: 'rare' | 'set' | 'legendary' =
          roll < EXPLORATION.cursedLegendaryChance
            ? 'legendary'
            : roll < EXPLORATION.cursedLegendaryChance + EXPLORATION.cursedSetChance
              ? 'set'
              : 'rare';
        this.spawnLootItem(it.pos, generateItem(this.rng, ilvl, { rarity }));
      } else if (it.kind === 'breakable') {
        if (d > EXPLORATION.breakReach) continue;
        const attacking =
          p.action.kind === 'attack' || p.action.kind === 'bulwark' || p.action.kind === 'gravebreaker';
        if (!attacking) continue;
        it.used = true;
        const amount = it.materialAmount ?? 1;
        const material = it.material ?? 'emberDust';
        this.emit({ type: 'breakable-break', pos: { ...it.pos }, material, amount });
        this.spawnLootGold(it.pos, this.rng.int(EXPLORATION.breakGold[0], EXPLORATION.breakGold[1]));
        this.spawnLootMaterial(it.pos, material, amount);
      }
    }
  }

  /** D-22 (A1): periodic/triggered behavior of the elite's single affix. */
  private updateEliteAffix(e: EnemyState, dt: number): void {
    const affix = e.affix;
    if (!affix) return;

    if (affix === 'gloamPool') {
      e.affixTimer -= dt;
      if (e.affixTimer <= 0) {
        e.affixTimer = ELITE_TUNING.poolInterval;
        const pos = { ...this.player.pos };
        this.eliteHazards.push({
          id: this.nextHazardId++,
          kind: 'gloamPool',
          pos,
          radius: ELITE_TUNING.poolRadius,
          warnTimer: ELITE_TUNING.poolWarn,
          warnDuration: ELITE_TUNING.poolWarn,
          remaining: ELITE_TUNING.poolDuration,
          duration: ELITE_TUNING.poolDuration,
          tickTimer: ELITE_TUNING.poolTickInterval,
          tickInterval: ELITE_TUNING.poolTickInterval,
          damage: ELITE_TUNING.poolTickDamage,
        });
        this.emit({
          type: 'elite-pool',
          pos: { ...pos },
          radius: ELITE_TUNING.poolRadius,
          warn: ELITE_TUNING.poolWarn,
          duration: ELITE_TUNING.poolDuration,
        });
        this.emit({ type: 'elite-cast', enemyId: e.id, affix, pos: { ...e.pos } });
      }
      return;
    }

    if (affix === 'summon') {
      e.affixTimer -= dt;
      if (e.affixTimer <= 0) {
        e.affixTimer = ELITE_TUNING.summonInterval;
        let summoned = 0;
        for (let i = 0; i < ELITE_TUNING.summonCount; i += 1) {
          if (this.enemies.length >= ELITE_TUNING.summonMaxAlive) break;
          const angle = (this.time * 1.7 + i * Math.PI + e.id) % (Math.PI * 2);
          const candidate = {
            x: e.pos.x + Math.cos(angle) * 1.25,
            y: e.pos.y + Math.sin(angle) * 1.25,
          };
          const pos = collides(this.arena, candidate.x, candidate.y, 0.32) ? { ...e.pos } : candidate;
          this.spawnEnemy('thrall', pos, Math.max(1, this.wave - 1), 0.55 + i * 0.15, true);
          summoned += 1;
        }
        if (summoned > 0) {
          this.emit({ type: 'elite-cast', enemyId: e.id, affix, pos: { ...e.pos } });
        }
      }
      return;
    }

    if (affix === 'wardOrbit') {
      if (e.affixCooldown > 0 || this.player.dead) return;
      for (let i = 0; i < ELITE_TUNING.wardOrbitCount; i += 1) {
        const angle =
          this.time * ELITE_TUNING.wardOrbitSpeed + (i * Math.PI * 2) / ELITE_TUNING.wardOrbitCount;
        const orb = {
          x: e.pos.x + Math.cos(angle) * ELITE_TUNING.wardOrbitRadius,
          y: e.pos.y + Math.sin(angle) * ELITE_TUNING.wardOrbitRadius,
        };
        if (dist(orb, this.player.pos) <= ELITE_TUNING.wardOrbitHitRadius + this.player.radius) {
          e.affixCooldown = ELITE_TUNING.wardOrbitHitCooldown;
          this.emit({ type: 'elite-cast', enemyId: e.id, affix, pos: orb });
          this.hitPlayer(ELITE_TUNING.wardOrbitDamage, orb, 0.25, false);
          break;
        }
      }
      return;
    }

    if (affix === 'frenzy' && !e.affixTriggered && e.hp / Math.max(1, e.maxHp) <= ELITE_TUNING.frenzyThreshold) {
      e.affixTriggered = true;
      this.emit({ type: 'elite-cast', enemyId: e.id, affix, pos: { ...e.pos } });
    }
  }

  private updateEliteHazards(dt: number): void {
    const p = this.player;
    for (let i = this.eliteHazards.length - 1; i >= 0; i -= 1) {
      const h = this.eliteHazards[i] as EliteHazardState;
      if (h.warnTimer > 0) {
        h.warnTimer = Math.max(0, h.warnTimer - dt);
        continue;
      }
      h.remaining -= dt;
      h.tickTimer -= dt;
      if (h.tickTimer <= 0) {
        h.tickTimer += h.tickInterval;
        if (!p.dead && dist(p.pos, h.pos) <= h.radius + p.radius * 0.35) {
          this.hitPlayer(h.damage, h.pos, 0, false);
        }
      }
      if (h.remaining <= 0) this.eliteHazards.splice(i, 1);
    }
  }

  private updateBurnPatches(dt: number): void {
    for (let i = this.burnPatches.length - 1; i >= 0; i -= 1) {
      const patch = this.burnPatches[i] as BurnPatch;
      patch.remaining -= dt;
      patch.tickTimer -= dt;

      // Searing slow applies continuously while standing in the fire.
      if (patch.slowMult < 1) {
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.pos, patch.pos) <= patch.radius + e.radius * 0.4) {
            e.slowTimer = Math.max(e.slowTimer, 0.25);
            e.slowMult = Math.min(e.slowMult <= 0 ? 1 : e.slowMult, patch.slowMult);
          }
        }
      }

      if (patch.tickTimer <= 0) {
        patch.tickTimer += patch.tickInterval;
        for (const e of [...this.enemies]) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.pos, patch.pos) <= patch.radius + e.radius * 0.4) {
            this.damageEnemy(e, patch.damage, 'burn', {
              heavy: false,
              knockback: 0,
              stun: 0,
              canCrit: false,
            });
          }
        }
      }
      if (patch.remaining <= 0) this.burnPatches.splice(i, 1);
    }
  }

  private cleanupDead(): void {
    if (this.enemies.some((e) => e.dead)) {
      this.enemies = this.enemies.filter((e) => !e.dead);
    }
  }

  // -------------------------------------------------------------------------
  // Loot: drops, ground pickups and the proving-ground chest
  // -------------------------------------------------------------------------

  private scatterAround(pos: Vec2, radius = 0.6): Vec2 {
    const angle = this.rng.range(0, Math.PI * 2);
    // D-18: keep drops on a visible ring around the source (not stacked on the chest/source center).
    const r = this.rng.range(radius * 0.45, radius);
    const candidate = { x: pos.x + Math.cos(angle) * r, y: pos.y + Math.sin(angle) * r };
    if (!collides(this.arena, candidate.x, candidate.y, 0.25)) return candidate;
    for (let k = 1; k <= 3; k += 1) {
      const a = angle + (Math.PI * k) / 2;
      for (const scale of [0.8, 0.55]) {
        const alt = { x: pos.x + Math.cos(a) * r * scale, y: pos.y + Math.sin(a) * r * scale };
        if (!collides(this.arena, alt.x, alt.y, 0.25)) return alt;
      }
    }
    return { x: pos.x, y: pos.y };
  }

  private spawnLootGold(pos: Vec2, amount: number): void {
    const loot: GroundLoot = {
      id: this.nextLootId++,
      kind: 'gold',
      // D-18: slightly wider ground scatter so chest loot piles/frames do not stack on each other.
      pos: this.scatterAround(pos, 0.65),
      amount: Math.max(1, Math.round(amount)),
      age: 0,
    };
    this.loot.push(loot);
    this.emit({ type: 'loot-drop', loot });
  }

  private spawnLootMaterial(pos: Vec2, material: MaterialId, amount: number): void {
    const loot: GroundLoot = {
      id: this.nextLootId++,
      kind: 'material',
      pos: this.scatterAround(pos, 0.95),
      material,
      amount: Math.max(1, Math.round(amount)),
      age: 0,
    };
    this.loot.push(loot);
    this.emit({ type: 'loot-drop', loot });
  }

  private spawnLootItem(pos: Vec2, item: ItemInstance): void {
    const loot: GroundLoot = {
      id: this.nextLootId++,
      kind: 'item',
      pos: this.scatterAround(pos, 1.15),
      item,
      age: 0,
      blocked: false,
    };
    this.loot.push(loot);
    this.emit({ type: 'loot-drop', loot });
  }

  private dropLootFor(enemy: EnemyState): void {
    const isKnight =
      enemy.kind === 'knight' ||
      enemy.kind === 'archivist' ||
      enemy.kind === 'furnaceKnight' ||
      enemy.kind === 'eclipseAcolyte';
    const elite = enemy.elite;
    const rewardMult = this.rewardMult;
    const proving = this.provingMods;
    const xpMult = elite ? ELITE_TUNING.xpMult : 1;
    this.emit({
      type: 'xp-gain',
      amount: Math.round(enemyXp(enemy.kind, this.wave) * rewardMult * xpMult),
      pos: { ...enemy.pos },
    });
    const waveScale = 1 + 0.06 * Math.max(0, this.wave - 1);
    const goldMult = elite ? ELITE_TUNING.goldMult : 1;
    const gold = Math.round(
      this.rng.range(isKnight ? 14 : 5, isKnight ? 24 : 10) * waveScale * rewardMult * proving.goldMult * goldMult,
    );
    this.spawnLootGold(enemy.pos, gold);

    if (elite) {
      // D-22 (A1): elites always drop extra crafting materials and one guaranteed rare-or-better item.
      this.spawnLootMaterial(enemy.pos, 'emberDust', this.rng.int(2, 4));
      this.spawnLootMaterial(enemy.pos, 'shard', this.rng.int(1, 2));
      const baseIlvl = this.rift ? this.rift.itemIlvl : 1 + Math.floor(this.wave * 0.9);
      const ilvl = Math.max(1, Math.min(30, baseIlvl + this.lootIlvlBonus + 1));
      // D-23: elites can drop a set piece; otherwise guaranteed rare (with a legendary roll).
      if (this.rng.next() < SET_DROP_CHANCE) {
        this.spawnLootItem(enemy.pos, generateItem(this.rng, ilvl, { rarity: 'set' }));
      } else {
        const rarity = this.rng.next() < ELITE_TUNING.legendaryChance ? 'legendary' : 'rare';
        this.spawnLootItem(enemy.pos, generateItem(this.rng, ilvl, { rarity }));
      }
      return;
    }

    const materialChance = isKnight ? 0.6 : 0.25;
    if (this.rng.next() < materialChance) {
      const material: MaterialId = this.rng.next() < 0.2 ? 'shard' : 'emberDust';
      const amount = isKnight ? this.rng.int(2, 4) : this.rng.int(1, 2);
      this.spawnLootMaterial(enemy.pos, material, amount);
    }

    const depth = this.depthMods;
    const itemChance = Math.min(
      0.95,
      (isKnight ? 0.55 : 0.22) * this.riftMods.itemChanceMult * depth.itemChanceMult * proving.itemChanceMult,
    );
    if (this.rng.next() < itemChance) {
      const baseIlvl = this.rift ? this.rift.itemIlvl : 1 + Math.floor(this.wave * 0.9);
      const ilvl = Math.max(1, Math.min(30, baseIlvl + this.lootIlvlBonus));
      const rareChance = this.riftMods.rareChanceBonus + depth.rareChanceBonus;
      const opts = rareChance > 0 && this.rng.next() < rareChance ? { rarity: 'rare' as const } : {};
      this.spawnLootItem(enemy.pos, generateItem(this.rng, ilvl, opts));
    }
  }

  private openChest(): void {
    const chest = this.chest;
    chest.opened = true;
    chest.cooldown = 22;
    this.emit({ type: 'chest-open', pos: { ...chest.pos } });
    this.spawnLootGold(chest.pos, this.rng.int(28, 42));
    this.spawnLootMaterial(chest.pos, 'emberDust', 3);
    this.spawnLootMaterial(chest.pos, 'shard', 1);
    const ilvl = Math.max(2, Math.min(30, 3 + Math.floor(this.wave * 0.8) + this.lootIlvlBonus));
    const first = generateItem(this.rng, ilvl, { rarity: this.rng.next() < 0.4 ? 'rare' : 'magic' });
    this.spawnLootItem(chest.pos, first);
    this.spawnLootItem(chest.pos, generateItem(this.rng, ilvl + 1, { rarity: 'magic' }));
  }

  private updateLoot(dt: number): void {
    const p = this.player;
    if (p.dead) return;

    const chest = this.chest;
    if (chest.opened) {
      chest.cooldown -= dt;
      if (chest.cooldown <= 0) {
        chest.opened = false;
        chest.cooldown = 0;
      }
    } else if (dist(p.pos, chest.pos) <= 1.25) {
      this.openChest();
    }

    for (let i = this.loot.length - 1; i >= 0; i -= 1) {
      const loot = this.loot[i] as GroundLoot;
      loot.age += dt;
      const d = dist(p.pos, loot.pos);
      if (loot.kind === 'item') {
        const radius = 1.1;
        if (d > radius) {
          if (loot.blocked) loot.blocked = false;
          continue;
        }
        if (!this.pickupCheck(loot.item)) {
          if (!loot.blocked) {
            loot.blocked = true;
            this.emit({ type: 'loot-full', pos: { ...loot.pos } });
          }
          continue;
        }
        this.loot.splice(i, 1);
        this.emit({ type: 'loot-pickup', lootKind: 'item', pos: { ...loot.pos }, item: loot.item, rarity: loot.item.rarity });
      } else if (d <= 1.55) {
        this.loot.splice(i, 1);
        if (loot.kind === 'gold') {
          this.emit({ type: 'loot-pickup', lootKind: 'gold', pos: { ...loot.pos }, gold: loot.amount });
        } else {
          this.emit({
            type: 'loot-pickup',
            lootKind: 'material',
            pos: { ...loot.pos },
            material: loot.material,
            amount: loot.amount,
          });
        }
      }
    }
  }
}
