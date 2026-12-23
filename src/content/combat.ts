/** Tunable numbers for the P1 greybox combat prototype. */

export const PLAYER = {
  maxHp: 140,
  speed: 4.6,
  radius: 0.32,
  buffering: 0.16,
  dodge: {
    distance: 2.4,
    duration: 0.18,
    iframes: 0.28,
    recover: 0.05,
    charges: 2,
    recharge: 1.5,
  },
  potion: {
    charges: 4,
    heal: 45,
    cooldown: 1.1,
  },
} as const;

export const ENEMIES = {
  thrall: {
    name: 'Hollow Thrall',
    hp: 48,
    speed: 3.0,
    radius: 0.3,
    spawnDelay: 0.55,
    xpLabel: 'thrall',
    slash: {
      triggerRange: 1.55,
      range: 1.85,
      arcDeg: 88,
      windup: 0.42,
      damage: 9,
      recover: 0.34,
      cooldown: 0.85,
      knockback: 0.28,
    },
  },
  knight: {
    name: 'Gravebound Knight',
    hp: 150,
    speed: 2.05,
    radius: 0.46,
    spawnDelay: 0.7,
    xpLabel: 'knight',
    cleave: {
      triggerRange: 2.05,
      range: 2.45,
      arcDeg: 100,
      windup: 0.58,
      damage: 15,
      recover: 0.55,
      cooldown: 1.35,
      knockback: 0.65,
    },
    slam: {
      triggerRange: 5.8,
      radius: 2.0,
      windup: 0.88,
      damage: 24,
      recover: 0.68,
      cooldown: 1.8,
      knockback: 1.35,
    },
  },
  /** D-5 Chapter 1: fast thorn-backed hound that lunges into a short bite. */
  briarhound: {
    name: 'Briarhound',
    hp: 62,
    speed: 3.75,
    radius: 0.34,
    spawnDelay: 0.5,
    xpLabel: 'briarhound',
    bite: {
      triggerRange: 1.8,
      range: 2.05,
      arcDeg: 78,
      windup: 0.34,
      damage: 11,
      recover: 0.32,
      cooldown: 0.95,
      knockback: 0.4,
    },
  },
  /** D-5 Chapter 1: flying carrion crow that harasses from mid range with a raking cry. */
  shrike: {
    name: 'Gloam Shrike',
    hp: 36,
    speed: 3.05,
    radius: 0.3,
    spawnDelay: 0.45,
    xpLabel: 'shrike',
    cry: {
      triggerRange: 3.0,
      range: 3.35,
      arcDeg: 48,
      windup: 0.55,
      damage: 10,
      recover: 0.42,
      cooldown: 1.7,
      knockback: 0.25,
    },
  },
  /** D-5 Chapter 1 boss: the Bellwarden of the Sunken Bell Chapel (scripted phases in content/chapter.ts). */
  bellwarden: {
    name: 'The Bellwarden',
    hp: 1250,
    speed: 1.85,
    radius: 0.8,
    spawnDelay: 0.9,
    xpLabel: 'bellwarden',
    slam: {
      triggerRange: 7.5,
      radius: 2.3,
      windup: 1.0,
      damage: 24,
      recover: 0.7,
      cooldown: 2.2,
      knockback: 1.3,
    },
  },
} as const;

export const WAVES = {
  firstDelay: 1.8,
  intermission: 2.6,
  clearHeal: 12,
  clearPotionGain: 1,
  thrallBase: 3,
  thrallCap: 10,
  knightBase: 1,
  knightCap: 4,
  enemyCap: 15,
  hpScaleThrall: 0.055,
  hpScaleKnight: 0.075,
  damageScale: 0.02,
  maxDamageScale: 1.6,
} as const;

export function waveComposition(wave: number): { kind: 'thrall' | 'knight'; count: number }[] {
  const thralls = Math.min(WAVES.thrallCap, WAVES.thrallBase + wave);
  const knights = wave >= 2 ? Math.min(WAVES.knightCap, WAVES.knightBase + Math.floor((wave - 2) / 2)) : 0;
  const result: { kind: 'thrall' | 'knight'; count: number }[] = [];
  if (thralls > 0) result.push({ kind: 'thrall', count: thralls });
  if (knights > 0) result.push({ kind: 'knight', count: knights });
  return result;
}

const HP_SCALE_PER_WAVE: Record<string, number> = {
  thrall: WAVES.hpScaleThrall,
  knight: WAVES.hpScaleKnight,
  briarhound: 0.06,
  shrike: 0.055,
  bellwarden: 0,
};

export function waveHpScale(wave: number, kind: string): number {
  const per = HP_SCALE_PER_WAVE[kind] ?? WAVES.hpScaleThrall;
  return 1 + per * Math.max(0, wave - 1);
}

export function waveDamageScale(wave: number): number {
  return Math.min(WAVES.maxDamageScale, 1 + WAVES.damageScale * Math.max(0, wave - 1));
}
