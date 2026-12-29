import type { Vec2 } from '../shared/iso';
import type { MaterialId, Rarity } from '../../content/items';
import type { EliteAffixId } from '../../content/elites';
import type { ProvingTrialId } from '../../content/proving';
import type { ItemInstance } from './items';

export type EnemyKind =
  | 'thrall'
  | 'knight'
  | 'briarhound'
  | 'shrike'
  | 'bellwarden'
  | 'drowned'
  | 'archivist'
  | 'curator'
  | 'slaghusk'
  | 'furnaceKnight'
  | 'regent'
  | 'hollowSentinel'
  | 'eclipseAcolyte'
  | 'sovereign';
export type EnemyAttackKind =
  | 'thrallSlash'
  | 'knightCleave'
  | 'knightSlam'
  | 'briarSlash'
  | 'shrikeCry'
  | 'bellSlam'
  | 'bellVolley'
  | 'bellNova'
  | 'bellToll'
  | 'drownedSlash'
  | 'archivistSlam'
  | 'slagSlash'
  | 'anvilSlam'
  | 'sentinelSlash'
  | 'eclipseSlam';

/** D-5 / D-7 / D-8 / D-9 — Boss ids (definitions live in content/chapter.ts `BOSSES`). */
export type BossId = 'bellwarden' | 'curator' | 'regent' | 'sovereign';
/** D-5 — Boss runtime phases (see GameSim.updateBoss). */
export type BossPhase = 1 | 2 | 3;
export type BossAttackKind = 'slam' | 'volley' | 'nova';
/** Fixed-point arena hazards: `toll` = bell sigils, `tide` = tide pools, `forge` = forge vents, `eclipse` = eclipse marks. */
export type BossHazardKind = 'toll' | 'tide' | 'forge' | 'eclipse';
export type BossZoneKind = BossAttackKind | BossHazardKind;

/** Ground-projected telegraph/damage circle owned by the boss encounter. */
export interface BossZone {
  id: number;
  kind: BossZoneKind;
  pos: Vec2;
  radius: number;
  /** Countdown until the zone resolves. */
  timer: number;
  /** Original wind-up duration (for telegraph fill animation). */
  delay: number;
  damage: number;
  knockback: number;
  heavy: boolean;
}

export interface BossRuntime {
  /** Which boss definition (content/chapter.ts `BOSSES`) drives this encounter. */
  bossId: BossId;
  enemyId: number;
  phase: BossPhase;
  /** Reeling timer after a phase transition (no movement / new attacks). */
  phaseShift: number;
  cooldown: number;
  action: BossAttackKind | null;
  actionTimer: number;
  actionWindup: number;
  actionRecover: number;
  zones: BossZone[];
  hazardTimer: number;
  hazardIndex: number;
  addsSpawned: boolean;
  nextZoneId: number;
}

/** Keyboard-driven slot actions: skill2 = Q slot, skill3 = E slot, skill4 = R slot. */
export type BufferedAction = 'skill2' | 'skill3' | 'skill4' | 'dodge' | 'potion';

export type NoticeReason = 'noResource' | 'cooldown' | 'noPotions' | 'locked' | 'dodgeNotReady' | 'noTarget';

export type HitKind =
  | 'basic'
  | 'rivingArc'
  | 'oathfireBrand'
  | 'cinderSweep'
  | 'bulwark'
  | 'unbrokenCounter'
  | 'gravebreaker'
  | 'brandDetonate'
  | 'thorns'
  | 'talentNova'
  | 'burn'
  // Gloamhunter
  | 'piercingShot'
  | 'fanOfThorns'
  | 'huntersMark'
  | 'venomFlask'
  | 'riftVolley'
  | 'markExplode'
  | 'poison'
  // Cinderweaver
  | 'kindle'
  | 'frostveilNova'
  | 'ashenWard'
  | 'meteorSigil'
  | 'gloamRift';

/** Instant/near-instant player cast animations (melee swings and ranged shots). */
export type AttackSkill =
  | 'basic'
  | 'rivingArc'
  | 'oathfireBrand'
  | 'cinderSweep'
  | 'piercingShot'
  | 'fanOfThorns'
  | 'huntersMark'
  | 'venomFlask'
  | 'riftVolley'
  | 'kindle'
  | 'frostveilNova'
  | 'ashenWard'
  | 'meteorSigil'
  | 'gloamRift';

export type CastSkill = AttackSkill | 'bulwarkAdvance' | 'unbroken' | 'gravebreaker' | 'smokeVeil';

export type TalentProc =
  | 'thorns'
  | 'lastStand'
  | 'emberAvatar'
  | 'burnSpread'
  | 'bellRing'
  | 'markEcho'
  | 'poisonBurst'
  | 'wardBurst'
  | 'rebirth'
  | 'smokeBurst';

export interface FrameInput {
  /** Desired movement from WASD, already converted to normalized ground space. */
  move: Vec2;
  /** Ground-space cursor position. */
  aim: Vec2;
  /** D-13: modern-only controls — held LMB attacks toward the cursor, RMB casts the slotted skill. */
  primaryHeld: boolean;
  secondaryHeld: boolean;
  /**
   * D-21: mobile dodge override derived from the left movement stick (ground-space direction).
   * When present, dodge rolls this way instead of using `move` / `aim`.
   */
  dodgeDir?: Vec2;
  actions: BufferedAction[];
}

export interface PlayerAttackAction {
  kind: 'attack';
  skill: AttackSkill;
  timer: number;
  hitAt: number;
  endAt: number;
  hitDone: boolean;
  facing: Vec2;
  /** Ground aim captured at cast time (ground-targeted skills). */
  aim?: Vec2;
  /** Basic attack guaranteed critical (Shadow Leap / Shadow Strike). */
  forceCrit?: boolean;
  /** Extra critical multiplier on a forced crit. */
  critBonus?: number;
}

export interface PlayerBulwarkAction {
  kind: 'bulwark';
  timer: number;
  dashDuration: number;
  recoverDuration: number;
  dir: Vec2;
  hitIds: Set<number>;
  trailDone: boolean;
}

export interface PlayerGravebreakerAction {
  kind: 'gravebreaker';
  timer: number;
  jumpDuration: number;
  recoverDuration: number;
  from: Vec2;
  to: Vec2;
  dir: Vec2;
  landed: boolean;
}

export interface PlayerDodgeAction {
  kind: 'dodge';
  timer: number;
  duration: number;
  recover: number;
  dir: Vec2;
}

export interface PlayerUnbrokenAction {
  kind: 'unbroken';
  timer: number;
  duration: number;
}

/** Gloamhunter Smoke Veil: a short dash that leaves a smoke cloud and stealths. */
export interface PlayerVeilAction {
  kind: 'veil';
  timer: number;
  dashDuration: number;
  recoverDuration: number;
  dir: Vec2;
  distance: number;
}

export type PlayerAction =
  | { kind: 'idle' }
  | PlayerAttackAction
  | PlayerBulwarkAction
  | PlayerGravebreakerAction
  | PlayerDodgeAction
  | PlayerUnbrokenAction
  | PlayerVeilAction;

export interface PlayerState {
  pos: Vec2;
  facing: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
  /** Current class resource (Oathfire / Focus / Ember). */
  resource: number;
  maxResource: number;
  /** Bulwark's timed guard buff. */
  guardTimer: number;
  guardReduction: number;
  /** Unbroken's timed damage reduction / counter buff. */
  unbrokenTimer: number;
  unbrokenReduction: number;
  lastStandCooldown: number;
  iframes: number;
  action: PlayerAction;
  /** Cooldown remaining per kit skill id. */
  cooldowns: Record<string, number>;
  dodgeCharges: number;
  dodgeRecharge: number;
  potions: number;
  potionCooldown: number;
  hitFlash: number;
  lastCombatTime: number;
  dead: boolean;
  movePhase: number;
  /** Gloamhunter: remaining stealth from Smoke Veil. */
  stealthTimer: number;
  stealthDuration: number;
  /** Gloamhunter: next basic attack guaranteed crit window (Shadow Leap). */
  smokeCritTimer: number;
  /** Cinderweaver: Ashen Ward shield pool, duration and absorbed damage. */
  ward: number;
  wardTimer: number;
  wardAbsorbed: number;
  wardAuraTimer: number;
  /** Cinderweaver: Ashen Rebirth internal cooldown. */
  rebirthCooldown: number;
}

export interface Telegraph {
  shape: 'cone' | 'circle';
  /** Cone origin (enemy position) or circle center. */
  center: Vec2;
  facing: Vec2;
  radius: number;
  arcRad: number;
  elapsed: number;
  duration: number;
}

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  pos: Vec2;
  facing: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  state: 'spawn' | 'chase' | 'windup' | 'recover' | 'stunned';
  stateTimer: number;
  spawnTimer: number;
  attackCooldown: number;
  attackKind: EnemyAttackKind | null;
  slamCenter: Vec2 | null;
  telegraph: Telegraph | null;
  path: Vec2[];
  pathIndex: number;
  repathTimer: number;
  pathTarget: Vec2;
  hitFlash: number;
  movePhase: number;
  /** Oathfire Brand mark: detonates on the next Oathfire-spending skill hit. */
  brandTimer: number;
  /** Unbroken taunt: briefly enrages nearby foes toward the hero. */
  tauntTimer: number;
  /** Slow applied by Searing Trail / chilled / poisoned effects. */
  slowTimer: number;
  slowMult: number;
  /** Gloamhunter: Hunter's Mark remaining. */
  markTimer: number;
  /** Gloamhunter: poison stacks + remaining duration + tick timer. */
  poisonStacks: number;
  poisonTimer: number;
  poisonTickTimer: number;
  /** Cinderweaver: Kindle stacks + remaining duration. */
  kindleStacks: number;
  kindleTimer: number;
  /** Cinderweaver: chill remaining (slow) and freeze remaining (stun visual). */
  chillTimer: number;
  chillSlowMult: number;
  frozenTimer: number;
  /** D-22 (A1): elite monsters — one affix, periodic timers, one-shot triggers and retaliation cooldown. */
  elite: boolean;
  affix: EliteAffixId | null;
  affixTimer: number;
  affixCooldown: number;
  affixTriggered: boolean;
  dead: boolean;
}

/** D-24 (C): in-zone exploration interactables (shrine / healing spring / cursed chest / breakable). */
export type InteractableKind = 'shrine' | 'spring' | 'cursedChest' | 'breakable';

export interface InteractableState {
  id: string;
  kind: InteractableKind;
  pos: Vec2;
  radius: number;
  /** One-shot interactables (cursed chests / breakables) become used once triggered. */
  used: boolean;
  /** Remaining cooldown for repeatable shrines / springs. */
  cooldown: number;
  cooldownTotal: number;
  /** Breakable flavour / material for the drop. */
  material?: MaterialId;
  materialAmount?: number;
}

/** D-22 (A1): telegraphed ground hazard left by the 暮蝕池 (gloamPool) elite affix. */
export interface EliteHazardState {
  id: number;
  kind: 'gloamPool';
  pos: Vec2;
  radius: number;
  /** Remaining warning before the pool becomes active. */
  warnTimer: number;
  warnDuration: number;
  /** Remaining active lifetime after the warning resolves. */
  remaining: number;
  duration: number;
  tickTimer: number;
  tickInterval: number;
  damage: number;
}

export interface BurnPatch {
  pos: Vec2;
  radius: number;
  remaining: number;
  duration: number;
  tickTimer: number;
  tickInterval: number;
  /** Damage per tick (already includes modifiers at creation time). */
  damage: number;
  /** Movement multiplier applied to enemies standing in the patch (1 = none). */
  slowMult: number;
  /** Total extra seconds added by Cinder Sweep extension (capped by the sweep's max). */
  extended: number;
}

export type ProjectileTone = 'bolt' | 'pierce' | 'thorn' | 'venom' | 'ember';

export type ProjectileKind = 'bolt' | 'piercingShot' | 'fanOfThorns' | 'venomFlask' | 'emberBolt';

/** Pure-data projectile stepped and swept against enemies by GameSim. */
export interface ProjectileState {
  id: number;
  kind: ProjectileKind;
  tone: ProjectileTone;
  /** Skill that spawned it (CastSkill id, or 'basic'). */
  skill: CastSkill;
  pos: Vec2;
  prevPos: Vec2;
  dir: Vec2;
  speed: number;
  radius: number;
  /** Max travel distance. */
  range: number;
  traveled: number;
  damage: number;
  /** Extra enemies the projectile may pass through after its first hit. */
  pierce: number;
  hitIds: number[];
  age: number;
  /** Lobbed projectiles (Venom Flask) fly to `targetPos` instead of along `dir` forever. */
  targetPos?: Vec2;
  totalDistance?: number;
  /** Shared id for multi-projectile casts (Fan of Thorns damage decay). */
  volleyId?: number;
  /** Guaranteed critical hit on the first enemy struck. */
  forceCrit?: boolean;
  critBonus?: number;
  /** Piercing Shot: Focus refunded per marked enemy hit (capped) / consume the mark. */
  refundMarked?: number;
  refundCap?: number;
  refunded?: number;
  consumeMark?: boolean;
  /** Venom Flask: poison stacks applied on direct hit. */
  directStacks?: number;
  directRadius?: number;
  cloudRadius?: number;
  cloudDuration?: number;
  cloudSlowMult?: number;
  /** Fan of Thorns: poison stacks per hit. */
  applyPoison?: number;
}

export interface PoisonCloudState {
  pos: Vec2;
  radius: number;
  remaining: number;
  duration: number;
  tickTimer: number;
  tickInterval: number;
  stacksPerTick: number;
  /** Flat damage per tick applied together with the stacks (0 = stacks only). */
  damage: number;
}

export interface SmokeCloudState {
  pos: Vec2;
  radius: number;
  remaining: number;
  duration: number;
  slowMult: number;
}

export interface RiftState {
  pos: Vec2;
  radius: number;
  remaining: number;
  duration: number;
  tickTimer: number;
  tickInterval: number;
  damage: number;
  pullSpeed: number;
  collapse: boolean;
  collapseDamage: number;
  chill: boolean;
  chillSlowMult: number;
}

export interface MeteorBlastState {
  pos: Vec2;
  radius: number;
  timer: number;
  delay: number;
  damage: number;
  stun: number;
  burningBonus: number;
  twin: boolean;
  leavesBurn: boolean;
  burnRadius: number;
  burnDuration: number;
  burnTickDamage: number;
  burnTickInterval: number;
  burnSlowMult: number;
}

export interface VolleyState {
  pos: Vec2;
  radius: number;
  wavesLeft: number;
  wavesTotal: number;
  wavesFired: number;
  timer: number;
  interval: number;
  damage: number;
  markExplodeDamage: number;
  markExplodeRadius: number;
  linger: boolean;
  lingerRemaining: number;
  lingerTickTimer: number;
  lingerTickDamage: number;
  lingerTickInterval: number;
}

export type GroundLoot =
  | { id: number; kind: 'gold'; pos: Vec2; amount: number; age: number }
  | { id: number; kind: 'material'; pos: Vec2; material: MaterialId; amount: number; age: number }
  | { id: number; kind: 'item'; pos: Vec2; item: ItemInstance; age: number; blocked: boolean };

export interface ChestState {
  pos: Vec2;
  opened: boolean;
  cooldown: number;
}

export type SimEvent =
  | {
      type: 'hit-enemy';
      enemyId: number;
      enemyKind: EnemyKind;
      pos: Vec2;
      amount: number;
      kind: HitKind;
      heavy: boolean;
      killed: boolean;
      crit: boolean;
    }
  | { type: 'hit-player'; amount: number; pos: Vec2; heavy: boolean; guarded: boolean; warded?: boolean }
  | { type: 'enemy-died'; enemyId: number; kind: EnemyKind; pos: Vec2; elite?: boolean; affix?: EliteAffixId | null }
  | { type: 'player-died'; pos: Vec2 }
  | { type: 'cast'; skill: CastSkill; pos: Vec2; facing: Vec2 }
  | { type: 'impact'; pos: Vec2; radius: number }
  | { type: 'burn-create'; pos: Vec2; radius: number; duration: number }
  | { type: 'brand-apply'; enemyId: number; pos: Vec2 }
  | { type: 'brand-detonate'; pos: Vec2; radius: number }
  | { type: 'cinder-sweep'; pos: Vec2; radius: number }
  | { type: 'unbroken'; pos: Vec2; radius: number; duration: number }
  | { type: 'unbroken-counter'; pos: Vec2; radius: number }
  | { type: 'talent-proc'; proc: TalentProc; pos: Vec2 }
  | { type: 'loot-drop'; loot: GroundLoot }
  | {
      type: 'loot-pickup';
      lootKind: 'gold' | 'material' | 'item';
      pos: Vec2;
      gold?: number;
      material?: MaterialId;
      amount?: number;
      item?: ItemInstance;
      rarity?: Rarity;
    }
  | { type: 'loot-full'; pos: Vec2 }
  | { type: 'chest-open'; pos: Vec2 }
  | { type: 'xp-gain'; amount: number; pos: Vec2 }
  | { type: 'dodge'; pos: Vec2; dir: Vec2 }
  | { type: 'potion'; pos: Vec2; amount: number }
  | { type: 'guard'; pos: Vec2 }
  | { type: 'spawn'; enemyId: number; kind: EnemyKind; pos: Vec2; delay: number }
  | { type: 'wave-start'; wave: number }
  | { type: 'wave-clear'; wave: number; bonusPotion: boolean }
  | {
      type: 'enemy-strike';
      kind: EnemyAttackKind;
      pos: Vec2;
      facing: Vec2;
      radius: number;
      arcRad: number;
      hit: boolean;
    }
  | { type: 'notice'; reason: NoticeReason }
  // ---- P2D events (projectiles, Gloamhunter, Cinderweaver) ----
  | { type: 'projectile-burst'; pos: Vec2; projectile: ProjectileKind; tone: ProjectileTone }
  | { type: 'mark-apply'; enemyId: number; pos: Vec2 }
  | { type: 'mark-burst'; pos: Vec2; radius: number }
  | { type: 'venom-cloud'; pos: Vec2; radius: number; duration: number }
  | { type: 'smoke-cloud'; pos: Vec2; radius: number; duration: number }
  | { type: 'stealth-break'; pos: Vec2; radius: number; stun: number }
  | { type: 'frost-nova'; pos: Vec2; radius: number }
  | { type: 'kindle-burst'; pos: Vec2; radius: number; targets: number }
  | { type: 'ward-gain'; pos: Vec2; amount: number; duration: number }
  | { type: 'ward-end'; pos: Vec2; radius: number; burst: boolean }
  | { type: 'meteor-sigil'; pos: Vec2; radius: number; delay: number }
  | { type: 'rift-open'; pos: Vec2; radius: number; duration: number }
  | { type: 'volley-wave'; pos: Vec2; radius: number; wave: number; wavesTotal: number }
  // ---- D-5 events (Chapter 1, boss, meteor impact) ----
  | { type: 'meteor-impact'; pos: Vec2; radius: number }
  | { type: 'zone-clear'; zone: string; next: string | null }
  | {
      type: 'boss-telegraph';
      boss: BossId;
      attack: BossZoneKind;
      phase: BossPhase;
      pos: Vec2;
      radius: number;
      windup: number;
    }
  | { type: 'boss-spawn'; boss: BossId; pos: Vec2 }
  | { type: 'boss-phase'; boss: BossId; phase: BossPhase; pos: Vec2 }
  | { type: 'boss-strike'; boss: BossId; attack: BossZoneKind; pos: Vec2; radius: number; hit: boolean }
  | { type: 'boss-defeated'; boss: BossId; pos: Vec2 }
  | { type: 'rift-cleared'; boss: BossId; tier: number; pos: Vec2 }
  // ---- D-25 (D) Rift 2.0: stability / deepen choice, oath extraction ----
  | { type: 'rift-choice'; wave: number; total: number; depth: number }
  | { type: 'rift-deepen'; depth: number; wave: number }
  | { type: 'rift-extracted'; tier: number; depth: number; wave: number; pos: Vec2 }
  // ---- D-19 proving-ground trials & milestones ----
  | { type: 'proving-trial'; wave: number; trial: ProvingTrialId; rare?: boolean }
  | { type: 'proving-milestone'; wave: number; legendary: boolean; greater?: boolean }
  // ---- D-22 (A1 / A3) elites, affix casts and Ember Streak ----
  | { type: 'elite-spawn'; enemyId: number; kind: EnemyKind; affix: EliteAffixId; pos: Vec2 }
  | { type: 'elite-cast'; enemyId: number; affix: EliteAffixId; pos: Vec2 }
  | { type: 'elite-burst'; enemyId: number; affix: 'volatile'; pos: Vec2; radius: number }
  | { type: 'elite-pool'; pos: Vec2; radius: number; warn: number; duration: number }
  | { type: 'ember-streak'; streak: number; pos: Vec2; reward?: 'heal' | 'resource' | 'gold'; amount?: number }
  // ---- D-24 (C) exploration interactables ----
  | { type: 'shrine-bless'; pos: Vec2 }
  | { type: 'spring-heal'; pos: Vec2; amount: number }
  | { type: 'cursed-chest'; pos: Vec2; hpCost: number }
  | { type: 'breakable-break'; pos: Vec2; material: MaterialId; amount: number };

export type ActionNotice = NoticeReason;

export interface SimOptions {
  seed?: number;
  /** Disable automatic wave spawning (used by deterministic tests). */
  autoWaves?: boolean;
  firstWaveDelay?: number;
  /** Initial build (class, skills, variants, talents, loadout). Defaults to a fresh Ironbound build. */
  build?: import('../../content/build').BuildState;
  /** Campaign difficulty chosen at character creation (defaults to Wayfarer). */
  difficulty?: import('../../content/difficulty').DifficultyId;
  /** D-10: re-oath cycle (New Game+; defaults to 1). */
  cycle?: number;
  /** D-10: Gloam Rift run config (only used when `zoneId === 'rift'`). */
  rift?: import('../../content/rift').RiftRun | null;
  /** Returns true when the character's bag can accept the picked-up item. */
  pickupCheck?: (item: ItemInstance) => boolean;
  /** D-5: active zone; chapter zones use their own arena, wave tables and boss encounter (defaults to 'proving'). */
  zoneId?: import('./hub').ZoneId;
  /** D-5: explicit arena override (otherwise resolved from `zoneId`). */
  arena?: import('./arena').ArenaDef;
}
