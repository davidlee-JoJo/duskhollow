import type { AmbientTrackId, MusicTrackId } from '../../app/assets';

/**
 * D-6 — Pure music / ambience routing tables.
 *
 * Every delivered track is a full-file loop (loop start 0 s, loop end = file length) except
 * `music_victory` (70 s one-shot, 0.35 s fade-in / 3.2 s fade-out — never loop it).
 * `music_boss_bellwarden` and `music_ch1_chapel` have a slightly hot OGG loop seam
 * (decoded boundary jump −22.8 / −34.3 dBFS), so the player adds a 5–10 ms gain dip/ramp
 * around every loop boundary for those two tracks only.
 */

export const SEAM_FADE_SECONDS = 0.006;

export interface TrackSpec {
  /** File under `public/assets/audio/`. */
  file: string;
  loop: boolean;
  /** Needs the 5–10 ms gain dip + ramp at every loop boundary. */
  seamFade: boolean;
  /** D-15: generated in-house (ACE-Step) — the raw source lives under art/incoming/generated, not the delivered pack. */
  generated?: boolean;
}

export const MUSIC_SPECS: Record<MusicTrackId, TrackSpec> = {
  music_title: { file: 'music_title.ogg', loop: true, seamFade: false },
  music_hub: { file: 'music_hub.ogg', loop: true, seamFade: false },
  music_ch1_explore: { file: 'music_ch1_explore.ogg', loop: true, seamFade: false },
  music_boss_bellwarden: { file: 'music_boss_bellwarden.ogg', loop: true, seamFade: true },
  music_ch1_chapel: { file: 'music_ch1_chapel.ogg', loop: true, seamFade: true },
  music_ch1_boss_p3: { file: 'music_ch1_boss_p3.ogg', loop: true, seamFade: false },
  music_victory: { file: 'music_victory.ogg', loop: false, seamFade: false },
  // D-15: dedicated Gloam Rift exploration theme (ACE-Step 1.5, 118.8 s, normalized to −15 LUFS, fades at loop seam).
  music_rift: { file: 'music_rift.ogg', loop: true, seamFade: false, generated: true },
  // D-19: dedicated Chapter 2–4 exploration & boss themes (ACE-Step 1.5, 118.8 s each, ~−15 LUFS, 0.25 s/0.4 s fades).
  music_ch2_explore: { file: 'music_ch2_explore.ogg', loop: true, seamFade: false, generated: true },
  music_ch2_boss: { file: 'music_ch2_boss.ogg', loop: true, seamFade: false, generated: true },
  music_ch3_explore: { file: 'music_ch3_explore.ogg', loop: true, seamFade: false, generated: true },
  music_ch3_boss: { file: 'music_ch3_boss.ogg', loop: true, seamFade: false, generated: true },
  music_ch4_explore: { file: 'music_ch4_explore.ogg', loop: true, seamFade: false, generated: true },
  music_ch4_boss: { file: 'music_ch4_boss.ogg', loop: true, seamFade: false, generated: true },
  // D-20: shared ending theme (ACE-Step 1.5, 118.8 s, −15 LUFS, 0.25 s/0.4 s fades) played while the ending dialog is open.
  music_ending: { file: 'music_ending.ogg', loop: true, seamFade: false, generated: true },
};

export const AMBIENT_SPECS: Record<AmbientTrackId, TrackSpec> = {
  amb_hub_embers: { file: 'amb_hub_embers.ogg', loop: true, seamFade: false },
  amb_ch1_wind: { file: 'amb_ch1_wind.ogg', loop: true, seamFade: false },
  amb_ch1_chapel: { file: 'amb_ch1_chapel.ogg', loop: true, seamFade: false },
  // D-20 generated chapter ambience loops (ACE-Step 1.5, 40 s, 0.35 s fades at the seam).
  amb_ch2_marsh: { file: 'amb_ch2_marsh.ogg', loop: true, seamFade: false, generated: true },
  amb_ch3_forge: { file: 'amb_ch3_forge.ogg', loop: true, seamFade: false, generated: true },
  amb_ch4_ash: { file: 'amb_ch4_ash.ogg', loop: true, seamFade: false, generated: true },
};

export type MusicScene =
  | 'title'
  | 'hub'
  | 'proving'
  | 'ch1-a'
  | 'ch1-b'
  | 'ch1-boss'
  | 'ch1-boss-p3'
  | 'ch2-a'
  | 'ch2-b'
  | 'ch2-boss'
  | 'ch2-boss-p3'
  | 'ch3-a'
  | 'ch3-b'
  | 'ch3-boss'
  | 'ch3-boss-p3'
  | 'ch4-a'
  | 'ch4-b'
  | 'ch4-boss'
  | 'ch4-boss-p3'
  | 'rift'
  | 'victory'
  | 'ending';

export interface MusicSceneDef {
  music: MusicTrackId;
  ambient: AmbientTrackId | null;
}

export const MUSIC_SCENES: Record<MusicScene, MusicSceneDef> = {
  title: { music: 'music_title', ambient: null },
  hub: { music: 'music_hub', ambient: 'amb_hub_embers' },
  proving: { music: 'music_ch1_explore', ambient: null },
  'ch1-a': { music: 'music_ch1_explore', ambient: 'amb_ch1_wind' },
  'ch1-b': { music: 'music_ch1_chapel', ambient: 'amb_ch1_chapel' },
  'ch1-boss': { music: 'music_boss_bellwarden', ambient: null },
  'ch1-boss-p3': { music: 'music_ch1_boss_p3', ambient: null },
  // D-19/D-20: Chapter 2 has its own tidal explore + boss themes and (D-20) marsh rain ambience.
  'ch2-a': { music: 'music_ch2_explore', ambient: 'amb_ch2_marsh' },
  'ch2-b': { music: 'music_ch2_explore', ambient: 'amb_ch2_marsh' },
  'ch2-boss': { music: 'music_ch2_boss', ambient: null },
  'ch2-boss-p3': { music: 'music_ch2_boss', ambient: null },
  // D-19/D-20: Chapter 3 has its own forge-industrial explore + boss themes and (D-20) forge ambience.
  'ch3-a': { music: 'music_ch3_explore', ambient: 'amb_ch3_forge' },
  'ch3-b': { music: 'music_ch3_explore', ambient: 'amb_ch3_forge' },
  'ch3-boss': { music: 'music_ch3_boss', ambient: null },
  'ch3-boss-p3': { music: 'music_ch3_boss', ambient: null },
  // D-19/D-20: Chapter 4 has its own gothic explore + final-boss themes and (D-20) ash wind ambience.
  'ch4-a': { music: 'music_ch4_explore', ambient: 'amb_ch4_ash' },
  'ch4-b': { music: 'music_ch4_explore', ambient: 'amb_ch4_ash' },
  'ch4-boss': { music: 'music_ch4_boss', ambient: null },
  'ch4-boss-p3': { music: 'music_ch4_boss', ambient: null },
  // D-15: Gloam Rifts have their own exploration theme (`music_rift`) with wind ambience; the echo boss's final phase switches to the P3 track.
  rift: { music: 'music_rift', ambient: 'amb_ch1_wind' },
  victory: { music: 'music_victory', ambient: null },
  // D-20: ending epilogue theme (takes precedence over the victory theme while the ending dialog is open).
  ending: { music: 'music_ending', ambient: null },
};

export interface MusicSceneInput {
  phase: 'intro' | 'playing';
  zoneId: string;
  bossPhase: 1 | 2 | 3 | null;
  /** True while a chapter settlement dialog is open. */
  victoryOpen: boolean;
  /** D-20: true while the ending choice / epilogue dialog is open (takes precedence over victoryOpen). */
  endingOpen?: boolean;
}

/** Map the current app state to the music scene (pure; used by App and unit tests). */
export function musicSceneFor(input: MusicSceneInput): MusicScene {
  if (input.phase !== 'playing') return 'title';
  if (input.endingOpen) return 'ending';
  if (input.victoryOpen) return 'victory';
  switch (input.zoneId) {
    case 'hub':
      return 'hub';
    case 'ch1-a':
      return 'ch1-a';
    case 'ch1-b':
      return 'ch1-b';
    case 'ch1-boss':
      return input.bossPhase === 3 ? 'ch1-boss-p3' : 'ch1-boss';
    case 'ch2-a':
      return 'ch2-a';
    case 'ch2-b':
      return 'ch2-b';
    case 'ch2-boss':
      return input.bossPhase === 3 ? 'ch2-boss-p3' : 'ch2-boss';
    case 'ch3-a':
      return 'ch3-a';
    case 'ch3-b':
      return 'ch3-b';
    case 'ch3-boss':
      return input.bossPhase === 3 ? 'ch3-boss-p3' : 'ch3-boss';
    case 'ch4-a':
      return 'ch4-a';
    case 'ch4-b':
      return 'ch4-b';
    case 'ch4-boss':
      return input.bossPhase === 3 ? 'ch4-boss-p3' : 'ch4-boss';
    case 'rift':
      return input.bossPhase === 3 ? 'ch1-boss-p3' : 'rift';
    default:
      return 'proving';
  }
}

/** Tracks whose ambient layer is mixed slightly lower than the music layer. */
export const AMBIENT_TRIM = 0.7;
