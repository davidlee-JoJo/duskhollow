import type { ChapterId } from './chapter';
import type { LocaleKey } from './locales';

/**
 * D-22 (A4) — Chapter weather & ambience (pure data; the Phaser layer only draws it).
 * Purely cosmetic: no collisions, no damage, no simulation state.
 */
export type WeatherKind = 'pineMist' | 'rain' | 'emberHaze' | 'ashEclipse';

export interface WeatherDef {
  id: WeatherKind;
  nameKey: LocaleKey;
  /** Screen-space tint wash colour + alpha (very light). */
  tint: number;
  tintAlpha: number;
  /** Particle palette. */
  colors: readonly number[];
  /** Relative particle counts per layer: mist ellipses / streaks / motes / flakes. */
  primaryCount: number;
  secondaryCount: number;
  /** Horizontal drift (px/s at 1000px reference; scaled by viewport width). */
  driftX: number;
  /** Vertical fall/rise speed sign & magnitude (px/s). */
  driftY: number;
  /** Streak length factor for rain. */
  streak: number;
}

export const WEATHER_BY_CHAPTER: Record<ChapterId, WeatherDef> = {
  ch1: {
    id: 'pineMist',
    nameKey: 'weather.ch1',
    tint: 0x1a3a3a,
    tintAlpha: 0.05,
    colors: [0xb9d6c8, 0xdfe9df, 0x86a99a],
    primaryCount: 16,
    secondaryCount: 22,
    driftX: 14,
    driftY: -4,
    streak: 0,
  },
  ch2: {
    id: 'rain',
    nameKey: 'weather.ch2',
    tint: 0x0c3048,
    tintAlpha: 0.08,
    colors: [0x9fd4ee, 0xcfe9ff, 0x6aa9c9],
    primaryCount: 42,
    secondaryCount: 18,
    driftX: -90,
    driftY: 420,
    streak: 1,
  },
  ch3: {
    id: 'emberHaze',
    nameKey: 'weather.ch3',
    tint: 0x4a1b08,
    tintAlpha: 0.07,
    colors: [0xffb347, 0xff7a2a, 0xffe08a, 0xc2452a],
    primaryCount: 46,
    secondaryCount: 14,
    driftX: 8,
    driftY: -58,
    streak: 0,
  },
  ch4: {
    id: 'ashEclipse',
    nameKey: 'weather.ch4',
    tint: 0x1b1738,
    tintAlpha: 0.09,
    colors: [0xe6e1f5, 0xb9b0d9, 0x8f86b8, 0xfff4de],
    primaryCount: 48,
    secondaryCount: 14,
    driftX: -18,
    driftY: 44,
    streak: 0,
  },
};

/** Map any chapter zone id ('ch1-a', 'ch2-boss', …) or null to its weather definition. */
export function weatherForZone(zoneId: string | null | undefined): WeatherDef | null {
  if (!zoneId) return null;
  if (zoneId === 'ch1-a' || zoneId === 'ch1-b' || zoneId === 'ch1-boss') return WEATHER_BY_CHAPTER.ch1;
  if (zoneId === 'ch2-a' || zoneId === 'ch2-b' || zoneId === 'ch2-boss') return WEATHER_BY_CHAPTER.ch2;
  if (zoneId === 'ch3-a' || zoneId === 'ch3-b' || zoneId === 'ch3-boss') return WEATHER_BY_CHAPTER.ch3;
  if (zoneId === 'ch4-a' || zoneId === 'ch4-b' || zoneId === 'ch4-boss') return WEATHER_BY_CHAPTER.ch4;
  return null;
}

export const WEATHER_KINDS: readonly WeatherKind[] = ['pineMist', 'rain', 'emberHaze', 'ashEclipse'];

// ---------------------------------------------------------------------------
// D-26 — Weather ambient one-shots (random timed cues layered over the 40 s loops)
// ---------------------------------------------------------------------------

/** Generated one-shot SFX names used by the weather layer (see Sfx.ts GENERATED_SFX_NAMES). */
export type WeatherCueSfx = 'envThunder' | 'envAnvil' | 'envBell' | 'envDrip';

export interface WeatherCueDef {
  sfx: WeatherCueSfx;
  /** Extra SFX gain passed to Sfx.play (the SFX trim table already lowers these samples). */
  gain: number;
  /** True for cues that also flash the screen (rain lightning). */
  flash?: boolean;
  /** Random delay range in seconds before the next cue of this weather. */
  minDelay: number;
  maxDelay: number;
}

export const WEATHER_CUES: Record<WeatherKind, readonly WeatherCueDef[]> = {
  pineMist: [
    { sfx: 'envDrip', gain: 0.55, minDelay: 9, maxDelay: 16 },
    { sfx: 'envBell', gain: 0.5, minDelay: 14, maxDelay: 24 },
  ],
  rain: [{ sfx: 'envThunder', gain: 0.75, flash: true, minDelay: 7, maxDelay: 14 }],
  emberHaze: [{ sfx: 'envAnvil', gain: 0.65, minDelay: 6, maxDelay: 11 }],
  ashEclipse: [{ sfx: 'envBell', gain: 0.6, minDelay: 9, maxDelay: 16 }],
};
