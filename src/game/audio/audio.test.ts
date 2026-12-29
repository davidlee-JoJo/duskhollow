import { describe, expect, it, vi } from 'vitest';
import { AMBIENT_TRACKS, MUSIC_TRACKS } from '../../app/assets';
import { migrateSettings } from '../../app/store';
import { AudioDirector, VOICE_DUCK_FACTOR } from './AudioDirector';
import {
  bossPhase3VoiceFile,
  bossVoiceFile,
  chapterIntroVoiceFile,
  endingVoiceFile,
  titleVoiceFile,
  voiceOver,
} from './voice';
import {
  GENERATED_SFX_NAMES,
  LEGACY_SFX_NAMES,
  NEW_SFX_NAMES,
  SFX_COUNT,
  SFX_DEDUPE_MS,
  SFX_NAMES,
  sfx,
  sfxFileName,
  sfxPitchRate,
  type SfxName,
} from './Sfx';
import {
  AMBIENT_SPECS,
  MUSIC_SCENES,
  MUSIC_SPECS,
  SEAM_FADE_SECONDS,
  musicSceneFor,
  type MusicScene,
} from './musicScenes';

// Vite glob keys give the exact file listings without needing Node typings in the test file.
const baseName = (p: string): string => p.slice(p.lastIndexOf('/') + 1);
const publicAudioFiles = new Set(Object.keys(import.meta.glob('../../../public/assets/audio/*')).map(baseName));
const incomingAudioFiles = new Set(Object.keys(import.meta.glob('../../../art/incoming/audio/*')).map(baseName));
const existsPublic = (file: string): boolean => publicAudioFiles.has(file);
const existsIncoming = (file: string): boolean => incomingAudioFiles.has(file);

describe('D-6 — SFX names, file mapping and delivered files', () => {
  it('defines 65 unique events: 25 legacy + 30 delivered new + 10 in-house generated (2 D-20 + 8 D-26)', () => {
    expect(LEGACY_SFX_NAMES).toHaveLength(25);
    expect(NEW_SFX_NAMES).toHaveLength(30);
    expect(GENERATED_SFX_NAMES).toEqual([
      'eliteSpawn',
      'eliteSurge',
      'crit',
      'lootLegendary',
      'lootSet',
      'heartbeat',
      'envThunder',
      'envAnvil',
      'envBell',
      'envDrip',
    ]);
    expect(SFX_COUNT).toBe(65);
    expect(new Set(SFX_NAMES).size).toBe(65);
    expect(new Set([...LEGACY_SFX_NAMES, ...NEW_SFX_NAMES]).size).toBe(55);
  });

  it('maps camelCase event names to snake_case sfx_*.wav files', () => {
    expect(sfxFileName('hit')).toBe('sfx_hit.wav');
    expect(sfxFileName('hitHeavy')).toBe('sfx_hit_heavy.wav');
    expect(sfxFileName('burnHit')).toBe('sfx_burn_hit.wav');
    expect(sfxFileName('enemyDie')).toBe('sfx_enemy_die.wav');
    expect(sfxFileName('waveStart')).toBe('sfx_wave_start.wav');
    expect(sfxFileName('waveClear')).toBe('sfx_wave_clear.wav');
    expect(sfxFileName('levelUp')).toBe('sfx_level_up.wav');
    expect(sfxFileName('arrowFire')).toBe('sfx_arrow_fire.wav');
    expect(sfxFileName('venomFlask')).toBe('sfx_venom_flask.wav');
    expect(sfxFileName('huntersMark')).toBe('sfx_hunters_mark.wav');
    expect(sfxFileName('bossPhase')).toBe('sfx_boss_phase.wav');
    expect(sfxFileName('briarhoundBite')).toBe('sfx_briarhound_bite.wav');
    expect(sfxFileName('questComplete')).toBe('sfx_quest_complete.wav');
    expect(sfxFileName('footstep1')).toBe('sfx_footstep_1.wav');
    expect(sfxFileName('footstep4')).toBe('sfx_footstep_4.wav');
    expect(sfxFileName('eliteSpawn')).toBe('sfx_elite_spawn.wav');
    expect(sfxFileName('eliteSurge')).toBe('sfx_elite_surge.wav');
    expect(sfxFileName('crit')).toBe('sfx_crit.wav');
    expect(sfxFileName('lootLegendary')).toBe('sfx_loot_legendary.wav');
    expect(sfxFileName('heartbeat')).toBe('sfx_heartbeat.wav');
    expect(sfxFileName('envThunder')).toBe('sfx_env_thunder.wav');
  });

  it('resolves every event to a unique WAV in public audio (delivered ones also in art/incoming/audio)', () => {
    const names = SFX_NAMES.map((name) => sfxFileName(name));
    expect(new Set(names).size).toBe(65);
    const delivered = new Set([...LEGACY_SFX_NAMES, ...NEW_SFX_NAMES].map((name) => sfxFileName(name)));
    for (const file of names) {
      expect(existsPublic(file), `public ${file}`).toBe(true);
      if (delivered.has(file)) expect(existsIncoming(file), `incoming ${file}`).toBe(true);
      else expect(existsIncoming(file), `incoming ${file}`).toBe(false);
    }
    // D-26: 65 SFX + 15 music + 6 ambience + 32 voice files (2 title + 8 boss intro + 22 D-26 narration) = 118 files.
    const out = [...publicAudioFiles];
    expect(out).toHaveLength(118);
    expect(out.filter((f) => /^sfx_.*\.wav$/.test(f))).toHaveLength(65);
    expect(out.filter((f) => /^music_.*\.ogg$/.test(f))).toHaveLength(15);
    expect(out.filter((f) => /^amb_.*\.ogg$/.test(f))).toHaveLength(6);
    expect(out.filter((f) => /^vo_.*\.mp3$/.test(f))).toHaveLength(32);
    // Vendor README / MANIFEST stay in art/incoming/audio only.
    expect(existsPublic('README.md')).toBe(false);
    expect(existsPublic('MANIFEST.json')).toBe(false);
    expect(existsIncoming('README.md')).toBe(true);
    expect(existsIncoming('MANIFEST.json')).toBe(true);
  });

  it('is a safe no-op in Node (no AudioContext) and clamps volume tracks to 0–100', () => {
    expect(() => sfx.unlock()).not.toThrow();
    expect(() => sfx.play('hit')).not.toThrow();
    expect(() => sfx.play('arrowFire')).not.toThrow();
    expect(() => sfx.play('footstep1')).not.toThrow();
    expect(sfx.loadedCount()).toBe(0);
    expect(sfx.hasSample('hit')).toBe(false);

    sfx.setVolumes({ master: 150, sfx: -5, music: 42 });
    expect(sfx.getVolumes()).toEqual({ master: 100, sfx: 0, music: 42 });
    sfx.setVolumes({ master: 80, sfx: 60, music: 100 });
    expect(sfx.getVolumes()).toEqual({ master: 80, sfx: 60, music: 100 });
    expect(() => sfx.setEnabled(false)).not.toThrow();
    expect(() => sfx.setEnabled(true)).not.toThrow();
  });
});

describe('D-6 — music / ambience routing', () => {
  it('has specs for all 15 music tracks and 6 ambient loops, each backed by an OGG', () => {
    expect(MUSIC_TRACKS).toHaveLength(15);
    expect(AMBIENT_TRACKS).toHaveLength(6);
    for (const id of MUSIC_TRACKS) {
      const spec = MUSIC_SPECS[id];
      expect(spec).toBeDefined();
      expect(existsPublic(spec.file), `public ${spec.file}`).toBe(true);
      // Delivered tracks also live in art/incoming/audio; D-15 generated music_rift has its raw source under art/incoming/generated.
      if (!spec.generated) expect(existsIncoming(spec.file), `incoming ${spec.file}`).toBe(true);
    }
    for (const id of AMBIENT_TRACKS) {
      const spec = AMBIENT_SPECS[id];
      expect(spec).toBeDefined();
      expect(existsPublic(spec.file), `public ${spec.file}`).toBe(true);
    }
    // music_victory is the only one-shot track.
    expect(MUSIC_SPECS.music_victory.loop).toBe(false);
    for (const id of MUSIC_TRACKS) {
      if (id !== 'music_victory') expect(MUSIC_SPECS[id].loop).toBe(true);
    }
    for (const id of AMBIENT_TRACKS) expect(AMBIENT_SPECS[id].loop).toBe(true);
  });

  it('only applies the 5–10 ms seam ramp to music_boss_bellwarden and music_ch1_chapel', () => {
    const seamTracks = MUSIC_TRACKS.filter((id) => MUSIC_SPECS[id].seamFade);
    expect(seamTracks).toEqual(['music_boss_bellwarden', 'music_ch1_chapel']);
    for (const id of AMBIENT_TRACKS) expect(AMBIENT_SPECS[id].seamFade).toBe(false);
    expect(SEAM_FADE_SECONDS).toBeGreaterThanOrEqual(0.005);
    expect(SEAM_FADE_SECONDS).toBeLessThanOrEqual(0.01);
  });

  it('maps app state to the right scene (title / hub / proving / chapter / boss P3 / victory)', () => {
    expect(musicSceneFor({ phase: 'intro', zoneId: 'hub', bossPhase: null, victoryOpen: false })).toBe('title');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'hub', bossPhase: null, victoryOpen: false })).toBe('hub');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'proving', bossPhase: null, victoryOpen: false })).toBe('proving');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch1-a', bossPhase: null, victoryOpen: false })).toBe('ch1-a');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch1-b', bossPhase: null, victoryOpen: false })).toBe('ch1-b');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch1-boss', bossPhase: 1, victoryOpen: false })).toBe('ch1-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch1-boss', bossPhase: 2, victoryOpen: false })).toBe('ch1-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch1-boss', bossPhase: 3, victoryOpen: false })).toBe('ch1-boss-p3');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch1-boss', bossPhase: null, victoryOpen: true })).toBe('victory');
    // D-7 / D-19: Chapter 2 routes to its own scenes (now with dedicated tidal explore/boss themes).
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch2-a', bossPhase: null, victoryOpen: false })).toBe('ch2-a');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch2-b', bossPhase: null, victoryOpen: false })).toBe('ch2-b');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch2-boss', bossPhase: 1, victoryOpen: false })).toBe('ch2-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch2-boss', bossPhase: 2, victoryOpen: false })).toBe('ch2-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch2-boss', bossPhase: 3, victoryOpen: false })).toBe('ch2-boss-p3');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch2-boss', bossPhase: null, victoryOpen: true })).toBe('victory');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch2-a', bossPhase: null, victoryOpen: true })).toBe('victory');
    // D-8: Chapter 3 routes to its own scenes (reusing delivered tracks until dedicated music arrives).
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch3-a', bossPhase: null, victoryOpen: false })).toBe('ch3-a');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch3-b', bossPhase: null, victoryOpen: false })).toBe('ch3-b');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch3-boss', bossPhase: 1, victoryOpen: false })).toBe('ch3-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch3-boss', bossPhase: 2, victoryOpen: false })).toBe('ch3-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch3-boss', bossPhase: 3, victoryOpen: false })).toBe('ch3-boss-p3');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch3-boss', bossPhase: null, victoryOpen: true })).toBe('victory');
    // D-9: Chapter 4 routes to its own scenes (reusing delivered tracks until dedicated music arrives).
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch4-a', bossPhase: null, victoryOpen: false })).toBe('ch4-a');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch4-b', bossPhase: null, victoryOpen: false })).toBe('ch4-b');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch4-boss', bossPhase: 1, victoryOpen: false })).toBe('ch4-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch4-boss', bossPhase: 2, victoryOpen: false })).toBe('ch4-boss');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch4-boss', bossPhase: 3, victoryOpen: false })).toBe('ch4-boss-p3');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'ch4-boss', bossPhase: null, victoryOpen: true })).toBe('victory');
    // D-10: Gloam Rifts route exploration; the echo boss's final phase switches to the P3 track.
    expect(musicSceneFor({ phase: 'playing', zoneId: 'rift', bossPhase: null, victoryOpen: false })).toBe('rift');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'rift', bossPhase: 1, victoryOpen: false })).toBe('rift');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'rift', bossPhase: 2, victoryOpen: false })).toBe('rift');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'rift', bossPhase: 3, victoryOpen: false })).toBe('ch1-boss-p3');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'rift', bossPhase: null, victoryOpen: true })).toBe('victory');

    // Every scene resolves to a defined music track (and ambient loop where one is routed).
    for (const scene of Object.keys(MUSIC_SCENES) as MusicScene[]) {
      const def = MUSIC_SCENES[scene];
      expect(MUSIC_SPECS[def.music]).toBeDefined();
      if (def.ambient) expect(AMBIENT_SPECS[def.ambient]).toBeDefined();
    }
    expect(MUSIC_SCENES['ch1-a'].ambient).toBe('amb_ch1_wind');
    expect(MUSIC_SCENES['ch1-b'].ambient).toBe('amb_ch1_chapel');
    expect(MUSIC_SCENES.hub.ambient).toBe('amb_hub_embers');
    expect(MUSIC_SCENES['ch1-boss'].ambient).toBeNull();
    // D-19/D-20: Chapters 2–4 route to their own generated explore/boss tracks and chapter ambience loops.
    expect(MUSIC_SCENES['ch2-a'].music).toBe('music_ch2_explore');
    expect(MUSIC_SCENES['ch2-a'].ambient).toBe('amb_ch2_marsh');
    expect(MUSIC_SCENES['ch2-b'].music).toBe('music_ch2_explore');
    expect(MUSIC_SCENES['ch2-b'].ambient).toBe('amb_ch2_marsh');
    expect(MUSIC_SCENES['ch2-boss'].music).toBe('music_ch2_boss');
    expect(MUSIC_SCENES['ch2-boss'].ambient).toBeNull();
    expect(MUSIC_SCENES['ch2-boss-p3'].music).toBe('music_ch2_boss');
    expect(MUSIC_SCENES['ch3-a'].music).toBe('music_ch3_explore');
    expect(MUSIC_SCENES['ch3-a'].ambient).toBe('amb_ch3_forge');
    expect(MUSIC_SCENES['ch3-b'].music).toBe('music_ch3_explore');
    expect(MUSIC_SCENES['ch3-b'].ambient).toBe('amb_ch3_forge');
    expect(MUSIC_SCENES['ch3-boss'].music).toBe('music_ch3_boss');
    expect(MUSIC_SCENES['ch3-boss'].ambient).toBeNull();
    expect(MUSIC_SCENES['ch3-boss-p3'].music).toBe('music_ch3_boss');
    expect(MUSIC_SCENES['ch4-a'].music).toBe('music_ch4_explore');
    expect(MUSIC_SCENES['ch4-a'].ambient).toBe('amb_ch4_ash');
    expect(MUSIC_SCENES['ch4-b'].music).toBe('music_ch4_explore');
    expect(MUSIC_SCENES['ch4-b'].ambient).toBe('amb_ch4_ash');
    expect(MUSIC_SCENES['ch4-boss'].music).toBe('music_ch4_boss');
    expect(MUSIC_SCENES['ch4-boss'].ambient).toBeNull();
    expect(MUSIC_SCENES['ch4-boss-p3'].music).toBe('music_ch4_boss');
    expect(MUSIC_SCENES.rift.music).toBe('music_rift');
    expect(MUSIC_SCENES.rift.ambient).toBe('amb_ch1_wind');
    expect(MUSIC_SCENES.ending.music).toBe('music_ending');
    expect(MUSIC_SCENES.ending.ambient).toBeNull();
  });
});

describe('D-15 — generated rift theme and TTS prologue voice-over', () => {
  it('routes the Gloam Rift scene to the generated music_rift track (loopable, public file present)', () => {
    const spec = MUSIC_SPECS.music_rift;
    expect(spec).toBeDefined();
    expect(spec.file).toBe('music_rift.ogg');
    expect(spec.loop).toBe(true);
    expect(spec.seamFade).toBe(false);
    expect(spec.generated).toBe(true);
    expect(MUSIC_TRACKS).toContain('music_rift');
    expect(existsPublic('music_rift.ogg')).toBe(true);
    // D-19/D-20: the in-house ACE-Step tracks (rift, Chapter 2–4 explore/boss, ending) are flagged generated; delivered tracks are not.
    expect(MUSIC_TRACKS.filter((id) => MUSIC_SPECS[id].generated)).toEqual([
      'music_rift',
      'music_ch2_explore',
      'music_ch2_boss',
      'music_ch3_explore',
      'music_ch3_boss',
      'music_ch4_explore',
      'music_ch4_boss',
      'music_ending',
    ]);
    expect(musicSceneFor({ phase: 'playing', zoneId: 'rift', bossPhase: null, victoryOpen: false })).toBe('rift');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'rift', bossPhase: 3, victoryOpen: false })).toBe('ch1-boss-p3');
  });

  it('maps title narration clips per locale, ships both MP3s and stays a safe no-op in Node', () => {
    expect(titleVoiceFile('zh-TW')).toBe('vo_title_zh.mp3');
    expect(titleVoiceFile('en')).toBe('vo_title_en.mp3');
    expect(titleVoiceFile('unknown')).toBe('vo_title_zh.mp3');
    expect(existsPublic('vo_title_zh.mp3')).toBe(true);
    expect(existsPublic('vo_title_en.mp3')).toBe(true);

    expect(() => voiceOver.setEnabled(true)).not.toThrow();
    expect(() => voiceOver.setVolume(150)).not.toThrow();
    expect(() => voiceOver.setVolume(-5)).not.toThrow();
    expect(() => voiceOver.setVolume(Number.NaN)).not.toThrow();
    const states: boolean[] = [];
    expect(() => voiceOver.play('vo_title_zh.mp3', (playing) => states.push(playing))).not.toThrow();
    expect(states).toEqual([false]);
    expect(voiceOver.isPlaying()).toBe(false);
    expect(() => voiceOver.stop()).not.toThrow();
  });
});

describe('D-19 — Chapter 2–4 dedicated generated music', () => {
  it('ships six looped generated tracks and routes every Chapter 2–4 scene to them', () => {
    const tracks = [
      'music_ch2_explore',
      'music_ch2_boss',
      'music_ch3_explore',
      'music_ch3_boss',
      'music_ch4_explore',
      'music_ch4_boss',
    ] as const;
    for (const id of tracks) {
      expect(MUSIC_TRACKS).toContain(id);
      const spec = MUSIC_SPECS[id];
      expect(spec).toBeDefined();
      expect(spec.file).toBe(`${id}.ogg`);
      expect(spec.loop).toBe(true);
      expect(spec.seamFade).toBe(false);
      expect(spec.generated).toBe(true);
      expect(existsPublic(`${id}.ogg`), `public ${id}.ogg`).toBe(true);
      // Generated music has no delivered source under art/incoming/audio; raw files live under art/incoming/generated.
      expect(existsIncoming(`${id}.ogg`)).toBe(false);
    }
    const routes: Array<[string, 1 | 2 | 3 | null, string]> = [
      ['ch2-a', null, 'ch2-a'],
      ['ch2-b', null, 'ch2-b'],
      ['ch2-boss', 1, 'ch2-boss'],
      ['ch2-boss', 3, 'ch2-boss-p3'],
      ['ch3-a', null, 'ch3-a'],
      ['ch3-b', null, 'ch3-b'],
      ['ch3-boss', 2, 'ch3-boss'],
      ['ch3-boss', 3, 'ch3-boss-p3'],
      ['ch4-a', null, 'ch4-a'],
      ['ch4-b', null, 'ch4-b'],
      ['ch4-boss', 1, 'ch4-boss'],
      ['ch4-boss', 3, 'ch4-boss-p3'],
    ];
    for (const [zoneId, bossPhase, scene] of routes) {
      expect(musicSceneFor({ phase: 'playing', zoneId, bossPhase, victoryOpen: false }), zoneId).toBe(scene);
    }
    expect(MUSIC_SCENES['ch2-a'].music).toBe('music_ch2_explore');
    expect(MUSIC_SCENES['ch2-boss'].music).toBe('music_ch2_boss');
    expect(MUSIC_SCENES['ch3-a'].music).toBe('music_ch3_explore');
    expect(MUSIC_SCENES['ch3-boss-p3'].music).toBe('music_ch3_boss');
    expect(MUSIC_SCENES['ch4-a'].music).toBe('music_ch4_explore');
    expect(MUSIC_SCENES['ch4-boss-p3'].music).toBe('music_ch4_boss');
  });
});

describe('D-20 — ending theme, chapter ambience loops, boss intro voices and elite stingers', () => {
  it('routes the ending dialog to the generated music_ending track (takes precedence over victory)', () => {
    const spec = MUSIC_SPECS.music_ending;
    expect(spec.file).toBe('music_ending.ogg');
    expect(spec.loop).toBe(true);
    expect(spec.seamFade).toBe(false);
    expect(spec.generated).toBe(true);
    expect(existsPublic('music_ending.ogg')).toBe(true);
    expect(
      musicSceneFor({ phase: 'playing', zoneId: 'ch4-boss', bossPhase: 3, victoryOpen: true, endingOpen: true }),
    ).toBe('ending');
    expect(
      musicSceneFor({ phase: 'playing', zoneId: 'ch4-boss', bossPhase: 3, victoryOpen: true, endingOpen: false }),
    ).toBe('victory');
    expect(musicSceneFor({ phase: 'playing', zoneId: 'hub', bossPhase: null, victoryOpen: false, endingOpen: true })).toBe(
      'ending',
    );
    expect(musicSceneFor({ phase: 'intro', zoneId: 'hub', bossPhase: null, victoryOpen: false, endingOpen: true })).toBe(
      'title',
    );
  });

  it('ships three generated chapter ambience loops routed per chapter', () => {
    const expected = ['amb_ch2_marsh', 'amb_ch3_forge', 'amb_ch4_ash'] as const;
    for (const id of expected) {
      expect(AMBIENT_TRACKS).toContain(id);
      const spec = AMBIENT_SPECS[id];
      expect(spec.loop).toBe(true);
      expect(spec.seamFade).toBe(false);
      expect(spec.generated).toBe(true);
      expect(existsPublic(spec.file), spec.file).toBe(true);
      expect(existsIncoming(spec.file), `incoming ${spec.file}`).toBe(false);
    }
    expect(MUSIC_SCENES['ch2-a'].ambient).toBe('amb_ch2_marsh');
    expect(MUSIC_SCENES['ch2-b'].ambient).toBe('amb_ch2_marsh');
    expect(MUSIC_SCENES['ch3-a'].ambient).toBe('amb_ch3_forge');
    expect(MUSIC_SCENES['ch3-b'].ambient).toBe('amb_ch3_forge');
    expect(MUSIC_SCENES['ch4-a'].ambient).toBe('amb_ch4_ash');
    expect(MUSIC_SCENES['ch4-b'].ambient).toBe('amb_ch4_ash');
  });

  it('maps boss intro voices for both locales and ships all eight clips', () => {
    const bosses = ['bellwarden', 'curator', 'regent', 'sovereign'] as const;
    for (const boss of bosses) {
      expect(bossVoiceFile(boss, 'zh-TW')).toBe(`vo_boss_${boss}_zh.mp3`);
      expect(bossVoiceFile(boss, 'en')).toBe(`vo_boss_${boss}_en.mp3`);
      expect(existsPublic(`vo_boss_${boss}_zh.mp3`)).toBe(true);
      expect(existsPublic(`vo_boss_${boss}_en.mp3`)).toBe(true);
      expect(existsIncoming(`vo_boss_${boss}_zh.mp3`)).toBe(false);
    }
  });

  it('ships the two generated elite SFX and keeps them public-only', () => {
    for (const name of GENERATED_SFX_NAMES) {
      const file = sfxFileName(name);
      expect(existsPublic(file)).toBe(true);
      expect(existsIncoming(file)).toBe(false);
    }
  });
});

describe('D-12 — music director suspends / resumes with page visibility', () => {
  it('toggles pageHidden safely without an AudioContext and suspends/resumes a running context', () => {
    const director = new AudioDirector();
    expect(director.isPageHidden()).toBe(false);
    expect(() => director.setPageHidden(true)).not.toThrow();
    expect(director.isPageHidden()).toBe(true);
    expect(() => director.setPageHidden(false)).not.toThrow();
    expect(director.isPageHidden()).toBe(false);

    const fakeCtx = {
      state: 'running' as AudioContextState,
      suspend: vi.fn(() => Promise.resolve()),
      resume: vi.fn(() => Promise.resolve()),
    };
    (director as unknown as { ctx: typeof fakeCtx }).ctx = fakeCtx;

    director.setPageHidden(true);
    expect(fakeCtx.suspend).toHaveBeenCalledTimes(1);
    fakeCtx.state = 'suspended';
    director.setPageHidden(false);
    expect(fakeCtx.resume).toHaveBeenCalledTimes(1);

    // Already suspended while hiding → no duplicate suspend; running while showing → no resume.
    fakeCtx.state = 'suspended';
    director.setPageHidden(true);
    expect(fakeCtx.suspend).toHaveBeenCalledTimes(1);
    fakeCtx.state = 'running';
    director.setPageHidden(false);
    expect(fakeCtx.resume).toHaveBeenCalledTimes(1);
  });
});

describe('D-6 / D-13 — settings migration for volume tracks and modern-only controls', () => {
  it('fills master / sfx / music volumes with 100 for pre-D-6 blobs and drops legacy controlScheme', () => {
    const legacy = {
      controlScheme: 'classic',
      locale: 'en',
      screenShake: false,
      damageNumbers: false,
      sound: false,
    };
    const migrated = migrateSettings(legacy);
    expect(migrated).toMatchObject({
      locale: 'en',
      screenShake: false,
      damageNumbers: false,
      sound: false,
      masterVolume: 100,
      sfxVolume: 100,
      musicVolume: 100,
    });
    // D-13: classic click-to-move was removed; stored scheme values are ignored/stripped.
    expect('controlScheme' in migrated).toBe(false);
  });

  it('keeps valid volume values and falls back to 100 for invalid ones', () => {
    const migrated = migrateSettings({
      locale: 'zh-TW',
      screenShake: true,
      damageNumbers: true,
      sound: true,
      masterVolume: 65,
      sfxVolume: 40,
      musicVolume: 55,
    });
    expect(migrated.masterVolume).toBe(65);
    expect(migrated.sfxVolume).toBe(40);
    expect(migrated.musicVolume).toBe(55);

    const bad = migrateSettings({
      controlScheme: 'modern',
      locale: 'zh-TW',
      screenShake: true,
      damageNumbers: true,
      sound: true,
      masterVolume: 999,
      sfxVolume: -20,
      musicVolume: 'loud',
    });
    expect(bad.masterVolume).toBe(100);
    expect(bad.sfxVolume).toBe(100);
    expect(bad.musicVolume).toBe(100);

    const empty = migrateSettings({});
    expect(empty.masterVolume).toBe(100);
    expect(empty.sfxVolume).toBe(100);
    expect(empty.musicVolume).toBe(100);
    expect(empty.sound).toBe(true);
  });
});

describe('D-26 — narration voices, voice ducking, SFX limiter/pitch and audio settings', () => {
  it('maps chapter / ending / boss phase-III voice files and ships all 22 new clips', () => {
    for (const chapter of ['ch1', 'ch2', 'ch3', 'ch4'] as const) {
      expect(chapterIntroVoiceFile(chapter, 'zh-TW')).toBe(`vo_${chapter}_intro_zh.mp3`);
      expect(chapterIntroVoiceFile(chapter, 'en')).toBe(`vo_${chapter}_intro_en.mp3`);
      expect(chapterIntroVoiceFile(chapter, 'fr')).toBe(`vo_${chapter}_intro_zh.mp3`);
      expect(existsPublic(`vo_${chapter}_intro_zh.mp3`)).toBe(true);
      expect(existsPublic(`vo_${chapter}_intro_en.mp3`)).toBe(true);
      expect(existsIncoming(`vo_${chapter}_intro_zh.mp3`)).toBe(false);
    }
    for (const ending of ['rekindle', 'shatter', 'bear'] as const) {
      expect(endingVoiceFile(ending, 'zh-TW')).toBe(`vo_ending_${ending}_zh.mp3`);
      expect(endingVoiceFile(ending, 'en')).toBe(`vo_ending_${ending}_en.mp3`);
      expect(existsPublic(`vo_ending_${ending}_zh.mp3`)).toBe(true);
      expect(existsPublic(`vo_ending_${ending}_en.mp3`)).toBe(true);
      expect(existsIncoming(`vo_ending_${ending}_zh.mp3`)).toBe(false);
    }
    for (const boss of ['bellwarden', 'curator', 'regent', 'sovereign'] as const) {
      expect(bossPhase3VoiceFile(boss, 'zh-TW')).toBe(`vo_boss3_${boss}_zh.mp3`);
      expect(bossPhase3VoiceFile(boss, 'en')).toBe(`vo_boss3_${boss}_en.mp3`);
      expect(existsPublic(`vo_boss3_${boss}_zh.mp3`)).toBe(true);
      expect(existsPublic(`vo_boss3_${boss}_en.mp3`)).toBe(true);
      expect(existsIncoming(`vo_boss3_${boss}_zh.mp3`)).toBe(false);
    }
    const voiceFiles = [...publicAudioFiles].filter((f) => /^vo_.*\.mp3$/.test(f));
    expect(voiceFiles).toHaveLength(32);
  });

  it('notifies the active listener when voice playback starts / stops and plays safely in Node', () => {
    const g = globalThis as unknown as { Audio?: unknown };
    const original = g.Audio;
    class FakeAudio {
      src = '';
      volume = 1;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play(): Promise<void> {
        return Promise.resolve();
      }
      pause(): void {
        // no-op
      }
    }
    const active: boolean[] = [];
    try {
      g.Audio = FakeAudio;
      voiceOver.setEnabled(true);
      voiceOver.setActiveListener((on) => active.push(on));
      voiceOver.play('vo_ch1_intro_zh.mp3');
      expect(voiceOver.isPlaying()).toBe(true);
      expect(voiceOver.isVoiceActive()).toBe(true);
      voiceOver.stop();
      expect(voiceOver.isPlaying()).toBe(false);
      expect(voiceOver.isVoiceActive()).toBe(false);
      expect(active).toEqual([true, false]);
    } finally {
      voiceOver.stop();
      voiceOver.setActiveListener(null);
      if (original === undefined) delete g.Audio;
      else g.Audio = original;
    }
    // Node without Audio: safe no-op, listener never fires true.
    const fallbackStates: boolean[] = [];
    voiceOver.setActiveListener((on) => fallbackStates.push(on));
    expect(() => voiceOver.play('vo_ending_bear_en.mp3')).not.toThrow();
    expect(voiceOver.isVoiceActive()).toBe(false);
    voiceOver.setActiveListener(null);
  });

  it('clamps music / ambient volumes and toggles voice ducking on AudioDirector', () => {
    const director = new AudioDirector();
    expect(director.getVolumes()).toEqual({ master: 100, music: 100, ambient: 100 });
    director.setVolumes({ master: 150, music: -5, ambient: 42 });
    expect(director.getVolumes()).toEqual({ master: 100, music: 0, ambient: 42 });
    director.setVolumes({ master: 80, music: 70, ambient: 150 });
    expect(director.getVolumes()).toEqual({ master: 80, music: 70, ambient: 100 });
    expect(VOICE_DUCK_FACTOR).toBeGreaterThan(0.2);
    expect(VOICE_DUCK_FACTOR).toBeLessThan(0.5);
    expect(director.isVoiceDucked()).toBe(false);
    expect(() => director.setVoiceDucking(true)).not.toThrow();
    expect(director.isVoiceDucked()).toBe(true);
    director.setVoiceDucking(false);
    expect(director.isVoiceDucked()).toBe(false);
  });

  it('varies combat SFX pitch deterministically and exposes de-dupe gaps', () => {
    expect(sfxPitchRate('hit', 0)).toBeCloseTo(0.95, 5);
    expect(sfxPitchRate('hit', 1)).toBeCloseTo(1.05, 5);
    expect(sfxPitchRate('hit', 0.5)).toBeCloseTo(1, 5);
    expect(sfxPitchRate('enemyDie', 1)).toBeCloseTo(1.06, 5);
    expect(sfxPitchRate('hit', 0.5, 1.3)).toBe(1.3);
    expect(sfxPitchRate('questComplete', 0)).toBe(1);
    expect(sfxPitchRate('footstep1', 0)).toBeCloseTo(0.95, 5);
    expect(sfxPitchRate('footstep1', 1)).toBeCloseTo(1.05, 5);
    expect(SFX_DEDUPE_MS.crit).toBeGreaterThan(0);
    expect(SFX_DEDUPE_MS.heartbeat).toBeGreaterThanOrEqual(300);
    expect(SFX_DEDUPE_MS.envThunder).toBeGreaterThanOrEqual(300);
    expect(() => sfx.play('crit')).not.toThrow();
    expect(() => sfx.play('heartbeat')).not.toThrow();
    expect(() => sfx.play('envThunder')).not.toThrow();
    expect(sfx.hasCompressor()).toBe(false);
  });

  it('migrates D-26 settings fields with defaults for old blobs and preserves valid values', () => {
    const legacy = migrateSettings({
      locale: 'zh-TW',
      screenShake: true,
      damageNumbers: true,
      sound: true,
      masterVolume: 70,
      sfxVolume: 60,
      musicVolume: 50,
    });
    expect(legacy.ambientVolume).toBe(100);
    expect(legacy.voiceVolume).toBe(100);
    expect(legacy.subtitles).toBe(true);
    const tuned = migrateSettings({
      locale: 'en',
      screenShake: false,
      damageNumbers: false,
      sound: true,
      masterVolume: 70,
      sfxVolume: 60,
      musicVolume: 50,
      ambientVolume: 35,
      voiceVolume: 85,
      subtitles: false,
    });
    expect(tuned.ambientVolume).toBe(35);
    expect(tuned.voiceVolume).toBe(85);
    expect(tuned.subtitles).toBe(false);
    const bad = migrateSettings({
      locale: 'en',
      screenShake: true,
      damageNumbers: true,
      sound: true,
      ambientVolume: 999,
      voiceVolume: -3,
    });
    expect(bad.ambientVolume).toBe(100);
    expect(bad.voiceVolume).toBe(100);
  });
});

// All SFX names are exercised at runtime through the SfxName type; keep a compile-time exhaustiveness check.
const _allNames: Record<SfxName, true> = Object.fromEntries(SFX_NAMES.map((n) => [n, true])) as Record<SfxName, true>;
void _allNames;
