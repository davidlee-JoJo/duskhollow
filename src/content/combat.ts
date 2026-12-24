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
  /** D-7 Chapter 2: tide-swollen husk that strikes with a broad, slow slash (D-8 art pack: dedicated drowned atlas). */
  drowned: {
    name: 'Tide-Drowned',
    hp: 92,
    speed: 2.9,
    radius: 0.34,
    spawnDelay: 0.55,
    xpLabel: 'drowned',
    slash: {
      triggerRange: 1.7,
      range: 2.0,
      arcDeg: 92,
      windup: 0.46,
      damage: 13,
      recover: 0.38,
      cooldown: 1.05,
      knockback: 0.35,
    },
  },
  /** D-7 Chapter 2: heavy archive wraith whose tome-slam marks the ground before it lands (D-8 art pack: dedicated archivist atlas). */
  archivist: {
    name: 'Drowned Archivist',
    hp: 185,
    speed: 1.95,
    radius: 0.46,
    spawnDelay: 0.75,
    xpLabel: 'archivist',
    slam: {
      triggerRange: 6.0,
      radius: 2.15,
      windup: 0.92,
      damage: 23,
      recover: 0.72,
      cooldown: 1.9,
      knockback: 1.25,
    },
  },
  /** D-7 Chapter 2 boss: the Tidebound Curator of the Drowned Archive (scripted phases in content/chapter.ts). */
  curator: {
    name: 'The Tidebound Curator',
    hp: 1680,
    speed: 1.75,
    radius: 0.8,
    spawnDelay: 0.9,
    xpLabel: 'curator',
    slam: {
      triggerRange: 7.5,
      radius: 2.4,
      windup: 1.0,
      damage: 26,
      recover: 0.72,
      cooldown: 2.4,
      knockback: 1.2,
    },
  },
  /** D-8 Chapter 3: slag-crusted forge thrall that swings a heavy, wide cleaver (D-8 art pack: dedicated slaghusk atlas). */
  slaghusk: {
    name: 'Slagbound',
    hp: 112,
    speed: 2.95,
    radius: 0.34,
    spawnDelay: 0.55,
    xpLabel: 'slaghusk',
    slash: {
      triggerRange: 1.75,
      range: 2.05,
      arcDeg: 94,
      windup: 0.44,
      damage: 15,
      recover: 0.38,
      cooldown: 1.05,
      knockback: 0.4,
    },
  },
  /** D-8 Chapter 3: furnace-plated knight whose anvil slam marks the ground (D-8 art pack: dedicated furnaceKnight atlas). */
  furnaceKnight: {
    name: 'Furnace Knight',
    hp: 220,
    speed: 1.9,
    radius: 0.46,
    spawnDelay: 0.8,
    xpLabel: 'furnaceKnight',
    slam: {
      triggerRange: 6.2,
      radius: 2.25,
      windup: 0.9,
      damage: 25,
      recover: 0.72,
      cooldown: 1.9,
      knockback: 1.3,
    },
  },
  /** D-8 Chapter 3 boss: the Molten Regent of the Heartforge Throne (scripted phases in content/chapter.ts). */
  regent: {
    name: 'The Molten Regent',
    hp: 2200,
    speed: 1.7,
    radius: 0.82,
    spawnDelay: 0.9,
    xpLabel: 'regent',
    slam: {
      triggerRange: 7.6,
      radius: 2.5,
      windup: 1.0,
      damage: 28,
      recover: 0.72,
      cooldown: 2.35,
      knockback: 1.3,
    },
  },
  /** D-9 Chapter 4: eclipse-sworn sentinel of the Silent Causeway, swings a heavy blade (knight atlas placeholder, silver-violet tint). */
  hollowSentinel: {
    name: 'Hollow Sentinel',
    hp: 150,
    speed: 2.7,
    radius: 0.36,
    spawnDelay: 0.6,
    xpLabel: 'hollowSentinel',
    slash: {
      triggerRange: 1.8,
      range: 2.1,
      arcDeg: 96,
      windup: 0.46,
      damage: 19,
      recover: 0.4,
      cooldown: 1.05,
      knockback: 0.5,
    },
  },
  /** D-9 Chapter 4: Hollow Cathedral priest whose eclipse slam marks the ground (knight atlas placeholder, violet tint). */
  eclipseAcolyte: {
    name: 'Eclipse Acolyte',
    hp: 250,
    speed: 1.85,
    radius: 0.46,
    spawnDelay: 0.8,
    xpLabel: 'eclipseAcolyte',
    slam: {
      triggerRange: 6.4,
      radius: 2.35,
      windup: 0.95,
      damage: 28,
      recover: 0.74,
      cooldown: 2.0,
      knockback: 1.35,
    },
  },
  /** D-9 Chapter 4 final boss: the Hollow Sovereign of the Ashen Throne (scripted phases in content/chapter.ts). */
  sovereign: {
    name: 'The Hollow Sovereign',
    hp: 2800,
    speed: 1.6,
    radius: 0.84,
    spawnDelay: 0.9,
    xpLabel: 'sovereign',
    slam: {
      triggerRange: 7.8,
      radius: 2.6,
      windup: 1.0,
      damage: 31,
      recover: 0.72,
      cooldown: 2.3,
      knockback: 1.35,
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
  drowned: 0.06,
  archivist: 0.07,
  curator: 0,
  slaghusk: 0.065,
  furnaceKnight: 0.075,
  regent: 0,
  hollowSentinel: 0.07,
  eclipseAcolyte: 0.085,
  sovereign: 0,
};

export function waveHpScale(wave: number, kind: string): number {
  const per = HP_SCALE_PER_WAVE[kind] ?? WAVES.hpScaleThrall;
  return 1 + per * Math.max(0, wave - 1);
}

export function waveDamageScale(wave: number): number {
  return Math.min(WAVES.maxDamageScale, 1 + WAVES.damageScale * Math.max(0, wave - 1));
}
