import { describe, expect, it } from 'vitest';
import { WEATHER_BY_CHAPTER, WEATHER_CUES, WEATHER_KINDS, weatherForZone } from '../../content/weather';
import { GENERATED_SFX_NAMES } from '../audio/Sfx';
import { clearSubtitleAction, getUiState, pushSubtitleAction } from '../../app/store';

describe('D-26 — weather ambient cues and narration subtitles', () => {
  it('defines timed ambient cues for every weather kind using in-house generated SFX', () => {
    expect(WEATHER_KINDS).toEqual(['pineMist', 'rain', 'emberHaze', 'ashEclipse']);
    for (const kind of WEATHER_KINDS) {
      const cues = WEATHER_CUES[kind];
      expect(cues.length, kind).toBeGreaterThan(0);
      for (const cue of cues) {
        expect(GENERATED_SFX_NAMES as readonly string[]).toContain(cue.sfx);
        expect(cue.minDelay).toBeGreaterThan(0);
        expect(cue.maxDelay).toBeGreaterThanOrEqual(cue.minDelay);
        expect(cue.gain).toBeGreaterThan(0);
        expect(cue.gain).toBeLessThanOrEqual(1);
      }
    }
    // Rain is the only weather kind with lightning flashes.
    expect(WEATHER_CUES.rain.some((cue) => cue.flash === true && cue.sfx === 'envThunder')).toBe(true);
    expect(WEATHER_CUES.emberHaze.some((cue) => cue.sfx === 'envAnvil')).toBe(true);
    expect(WEATHER_CUES.ashEclipse.some((cue) => cue.sfx === 'envBell')).toBe(true);
    expect(WEATHER_CUES.pineMist.some((cue) => cue.sfx === 'envDrip')).toBe(true);
    // Every chapter weather def still maps from both zones and the boss arena.
    for (const chapter of ['ch1', 'ch2', 'ch3', 'ch4'] as const) {
      expect(weatherForZone(`${chapter}-a`)).toBe(WEATHER_BY_CHAPTER[chapter]);
      expect(weatherForZone(`${chapter}-b`)).toBe(WEATHER_BY_CHAPTER[chapter]);
      expect(weatherForZone(`${chapter}-boss`)).toBe(WEATHER_BY_CHAPTER[chapter]);
    }
    expect(weatherForZone('proving')).toBeNull();
    expect(weatherForZone('rift')).toBeNull();
  });

  it('supports timed narration subtitles that clear by id', () => {
    pushSubtitleAction('chapter.intro.ch1', undefined, 8500);
    const first = getUiState().subtitle;
    expect(first?.key).toBe('chapter.intro.ch1');
    expect(first?.durationMs).toBe(8500);
    pushSubtitleAction('boss.bellwarden.phase3', undefined, 4800);
    const second = getUiState().subtitle;
    expect(second?.durationMs).toBe(4800);
    // Clearing an older subtitle id must not remove the newer one.
    clearSubtitleAction(first!.id);
    expect(getUiState().subtitle?.id).toBe(second!.id);
    clearSubtitleAction(second!.id);
    expect(getUiState().subtitle).toBeNull();
    // Default subtitles omit durationMs (HUD falls back to 2600 ms).
    pushSubtitleAction('boss.bellwarden.intro');
    expect(getUiState().subtitle?.durationMs).toBeUndefined();
    clearSubtitleAction(getUiState().subtitle!.id);
  });
});
