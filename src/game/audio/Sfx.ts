import { audioUrl } from '../../app/assets';

/**
 * D-6 — Sound effects.
 *
 * The 25 legacy events keep their procedural WebAudio synthesis as a fallback; D-6 adds
 * 30 new events (11 skills, 6 boss / new enemies, 13 hub & UI) backed by delivered WAVs;
 * D-20 adds 2 generated elite stingers (57 events total), all in `public/assets/audio/`.
 *
 * `play(name)` prefers the decoded sample and falls back to the synthesized version of the
 * legacy events when a file is missing, fails to decode or has not loaded yet. New events
 * without a file stay silent (never throw). Everything is a safe no-op without a browser
 * AudioContext (Node tests / SSR).
 */

export const LEGACY_SFX_NAMES = [
  'swing',
  'slash',
  'hit',
  'hitHeavy',
  'burnHit',
  'hurt',
  'dodge',
  'potion',
  'enemyDie',
  'waveStart',
  'waveClear',
  'impact',
  'deny',
  'guard',
  'enemySwing',
  'enemySlam',
  'death',
  'brand',
  'sweep',
  'unbroken',
  'detonate',
  'counter',
  'pickup',
  'equip',
  'levelUp',
] as const;

export const NEW_SFX_NAMES = [
  // §2.1 skills & combat (11)
  'arrowFire',
  'arrowHit',
  'venomFlask',
  'frostNova',
  'kindleBurst',
  'meteorWarn',
  'meteorImpact',
  'gloamRift',
  'smokeVeil',
  'huntersMark',
  'wardGain',
  // §2.2 boss & new enemies (6)
  'bellToll',
  'bellWarning',
  'bossSlam',
  'bossPhase',
  'briarhoundBite',
  'shrikeCry',
  // §2.3 hub & UI (13; includes footstep1..4)
  'uiClick',
  'uiOpen',
  'uiClose',
  'questAccept',
  'questComplete',
  'forge',
  'coin',
  'bless',
  'portal',
  'footstep1',
  'footstep2',
  'footstep3',
  'footstep4',
] as const;

/**
 * In-house generated SFX (not in the delivered pack):
 *  - D-20: elite spawn stinger + elite surge pulse (ffmpeg synthesis)
 *  - D-26: crit ping, legendary/set loot chimes, low-health heartbeat and four environment
 *    one-shots (thunder / anvil / distant bell / cave drip; original deterministic DSP WAVs).
 */
export const GENERATED_SFX_NAMES = [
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
] as const;

export type LegacySfxName = (typeof LEGACY_SFX_NAMES)[number];
export type NewSfxName = (typeof NEW_SFX_NAMES)[number];
export type GeneratedSfxName = (typeof GENERATED_SFX_NAMES)[number];
export type SfxName = LegacySfxName | NewSfxName | GeneratedSfxName;

export const SFX_NAMES: readonly SfxName[] = [...LEGACY_SFX_NAMES, ...NEW_SFX_NAMES, ...GENERATED_SFX_NAMES];
export const SFX_COUNT = SFX_NAMES.length; // 65

const LEGACY_SET: ReadonlySet<string> = new Set(LEGACY_SFX_NAMES);

/** `hitHeavy` → `hit_heavy`, `footstep1` → `footstep_1`, `levelUp` → `level_up`. */
export function sfxFileName(name: SfxName): string {
  const snake = name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([a-zA-Z])(\d)/g, '$1_$2')
    .toLowerCase();
  return `sfx_${snake}.wav`;
}

export function sfxFileUrl(name: SfxName): string {
  return audioUrl(sfxFileName(name));
}

/** Per-sample trim (relative to the shared SFX bus at 0.55 × master × sfx). */
const SFX_TRIM: Partial<Record<SfxName, number>> = {
  uiClick: 0.62,
  uiOpen: 0.72,
  uiClose: 0.68,
  coin: 0.78,
  pickup: 0.8,
  equip: 0.8,
  footstep1: 0.58,
  footstep2: 0.58,
  footstep3: 0.58,
  footstep4: 0.58,
  burnHit: 0.62,
  hit: 0.82,
  hitHeavy: 0.92,
  arrowHit: 0.84,
  bellToll: 1.0,
  bellWarning: 1.0,
  bossSlam: 1.05,
  bossPhase: 1.05,
  meteorImpact: 1.05,
  death: 1.0,
  levelUp: 0.95,
  eliteSpawn: 1.0,
  eliteSurge: 0.95,
  // D-26 generated SFX trims.
  crit: 0.9,
  lootLegendary: 0.95,
  lootSet: 0.9,
  heartbeat: 0.7,
  envThunder: 0.62,
  envAnvil: 0.5,
  envBell: 0.52,
  envDrip: 0.45,
};

/** D-26: minimum gap (ms) between two plays of the same event (prevents stacking when many hit at once). */
export const SFX_DEDUPE_DEFAULT_MS = 16;
export const SFX_DEDUPE_MS: Partial<Record<SfxName, number>> = {
  hit: 24,
  hitHeavy: 32,
  crit: 40,
  pickup: 28,
  coin: 24,
  uiClick: 40,
  burnHit: 60,
  heartbeat: 300,
  lootLegendary: 180,
  lootSet: 180,
  envThunder: 400,
  envAnvil: 400,
  envBell: 400,
  envDrip: 300,
};

/** D-26: ± random playback-rate variation for repeated combat / pickup sounds (0 = none). */
export const SFX_PITCH_VARIATION: Partial<Record<SfxName, number>> = {
  hit: 0.05,
  hitHeavy: 0.04,
  burnHit: 0.06,
  slash: 0.04,
  swing: 0.04,
  arrowHit: 0.05,
  arrowFire: 0.04,
  enemyDie: 0.06,
  enemySwing: 0.05,
  pickup: 0.05,
  coin: 0.05,
  hurt: 0.03,
  crit: 0.03,
};

/** Pure playback-rate helper for tests (random in [0, 1)). */
export function sfxPitchRate(name: SfxName, random = Math.random(), override?: number): number {
  if (override) return override;
  if (name.startsWith('footstep')) return 0.95 + random * 0.1;
  const variation = SFX_PITCH_VARIATION[name];
  if (!variation) return 1;
  return 1 + (random * 2 - 1) * variation;
}

export interface SfxVolumes {
  /** 0–100 (character-creation settings: master / sfx / music). */
  master: number;
  sfx: number;
  music: number;
}

const clampVolume = (v: unknown, fallback = 100): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fallback;

class Sfx {
  private ctx: AudioContext | null = null;
  /** SFX bus: 0.55 × master × sfx (0 when muted / sound off). */
  private bus: GainNode | null = null;
  /** D-26: master compressor/limiter placed between the SFX bus and the output. */
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private unlocked = false;
  private volumes: SfxVolumes = { master: 100, sfx: 100, music: 100 };

  private readonly buffers = new Map<SfxName, AudioBuffer>();
  private readonly failed = new Set<SfxName>();
  private readonly lastPlayed = new Map<SfxName, number>();
  private preloadStarted = false;
  private preloadPromise: Promise<void> | null = null;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyBusGain();
  }

  /** D-6: master / sfx / music volume tracks (0–100). Sfx only uses master × sfx. */
  setVolumes(volumes: Partial<SfxVolumes>): void {
    this.volumes = {
      master: clampVolume(volumes.master, this.volumes.master),
      sfx: clampVolume(volumes.sfx, this.volumes.sfx),
      music: clampVolume(volumes.music, this.volumes.music),
    };
    this.applyBusGain();
  }

  getVolumes(): SfxVolumes {
    return { ...this.volumes };
  }

  private applyBusGain(): void {
    if (!this.bus || !this.ctx) return;
    const factor = this.enabled ? 0.55 * (this.volumes.master / 100) * (this.volumes.sfx / 100) : 0;
    this.bus.gain.setTargetAtTime(factor, this.ctx.currentTime, 0.02);
  }

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
      this.startPreload();
      return;
    }
    if (typeof window === 'undefined') return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
      this.bus = this.ctx.createGain();
      const factor = this.enabled ? 0.55 * (this.volumes.master / 100) * (this.volumes.sfx / 100) : 0;
      this.bus.gain.value = factor;
      // D-26: soft-knee compressor keeps stacked hits / waves from clipping.
      try {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 14;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.18;
        this.bus.connect(comp);
        comp.connect(this.ctx.destination);
        this.compressor = comp;
      } catch {
        this.bus.connect(this.ctx.destination);
        this.compressor = null;
      }

      const length = Math.floor(this.ctx.sampleRate * 1);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;

      this.unlocked = true;
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.startPreload();
    } catch {
      this.ctx = null;
      this.bus = null;
      this.compressor = null;
    }
  }

  private startPreload(): void {
    if (this.preloadStarted || !this.ctx) return;
    this.preloadStarted = true;
    this.preloadPromise = this.preloadAll();
  }

  /** Fetch + decode all SFX WAVs once the AudioContext exists. Failures are recorded per file. */
  private async preloadAll(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx || typeof fetch !== 'function') return;
    await Promise.all(
      SFX_NAMES.map(async (name) => {
        try {
          const res = await fetch(sfxFileUrl(name));
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.arrayBuffer();
          const buffer = await this.decode(ctx, data);
          this.buffers.set(name, buffer);
        } catch {
          this.failed.add(name);
        }
      }),
    );
  }

  private decode(ctx: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
    return new Promise<AudioBuffer>((resolve, reject) => {
      try {
        const maybe = ctx.decodeAudioData(data, resolve, reject) as Promise<AudioBuffer> | undefined;
        if (maybe && typeof maybe.then === 'function') {
          maybe.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  /** Resolves when the initial preload attempt has finished (debug / tests). */
  whenReady(): Promise<void> {
    return this.preloadPromise ?? Promise.resolve();
  }

  loadedCount(): number {
    return this.buffers.size;
  }

  failedNames(): SfxName[] {
    return [...this.failed];
  }

  hasSample(name: SfxName): boolean {
    return this.buffers.has(name);
  }

  /** D-26: true once the output compressor/limiter node has been created. */
  hasCompressor(): boolean {
    return this.compressor !== null;
  }

  play(name: SfxName, opts?: { rate?: number; gain?: number }): void {
    if (!this.enabled) return;
    if (this.volumes.master <= 0 || this.volumes.sfx <= 0) return;
    if (!this.ctx || !this.bus) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    // D-26: per-event de-duplication (same sample within its gap is dropped).
    const nowMs = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
    const minGap = SFX_DEDUPE_MS[name] ?? SFX_DEDUPE_DEFAULT_MS;
    const last = this.lastPlayed.get(name);
    if (last !== undefined && nowMs - last < minGap) return;
    this.lastPlayed.set(name, nowMs);

    const buffer = this.buffers.get(name);
    if (buffer) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const rate = sfxPitchRate(name, Math.random(), opts?.rate);
        if (rate !== 1) src.playbackRate.value = rate;
        const gain = this.ctx.createGain();
        gain.gain.value = (SFX_TRIM[name] ?? 0.9) * (opts?.gain ?? 1);
        src.connect(gain);
        gain.connect(this.bus);
        src.start();
        return;
      } catch {
        // fall through to the synth fallback
      }
    }
    // Missing / not-yet-loaded file: legacy events fall back to synthesis; new events stay silent.
    if (LEGACY_SET.has(name)) this.playSynth(name as LegacySfxName);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
    delay = 0,
  ): void {
    if (!this.ctx || !this.bus) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), t0 + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.bus);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  private noise(
    duration: number,
    gainValue: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q = 0.8,
    delay = 0,
  ): void {
    if (!this.ctx || !this.bus || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(30, freqStart), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), t0 + Math.min(0.025, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus);
    src.start(t0);
    src.stop(t0 + duration + 0.05);
  }

  /** Synthesized fallback for the 25 legacy events (used only when the WAV is unavailable). */
  private playSynth(name: LegacySfxName): void {
    switch (name) {
      case 'swing':
        this.noise(0.14, 0.11, 'bandpass', 950, 320, 0.9);
        break;
      case 'slash':
        this.noise(0.24, 0.18, 'bandpass', 1500, 240, 0.8);
        this.tone(250, 85, 0.2, 'sawtooth', 0.05);
        break;
      case 'hit':
        this.tone(150, 58, 0.11, 'triangle', 0.22);
        this.noise(0.06, 0.09, 'bandpass', 1900, 700, 1.2);
        break;
      case 'hitHeavy':
        this.tone(95, 36, 0.24, 'sine', 0.36);
        this.noise(0.18, 0.2, 'lowpass', 900, 180, 0.7);
        break;
      case 'burnHit':
        this.noise(0.07, 0.045, 'bandpass', 2300, 1100, 1.4);
        break;
      case 'hurt':
        this.tone(165, 68, 0.22, 'sawtooth', 0.16);
        this.noise(0.18, 0.14, 'lowpass', 650, 180, 0.8);
        break;
      case 'dodge':
        this.noise(0.16, 0.09, 'bandpass', 1100, 2600, 1.1);
        this.tone(480, 760, 0.1, 'sine', 0.03);
        break;
      case 'potion':
        this.tone(280, 540, 0.18, 'sine', 0.085);
        this.tone(420, 760, 0.16, 'sine', 0.05, 0.08);
        break;
      case 'enemyDie':
        this.tone(180, 44, 0.32, 'triangle', 0.17);
        this.noise(0.3, 0.08, 'lowpass', 900, 180, 0.7);
        break;
      case 'waveStart':
        this.tone(110, 84, 0.5, 'sawtooth', 0.08);
        this.tone(165, 124, 0.45, 'sawtooth', 0.045, 0.02);
        this.tone(392, 392, 0.7, 'sine', 0.05, 0.04);
        this.noise(0.35, 0.07, 'lowpass', 420, 140);
        break;
      case 'waveClear':
        this.tone(523, 523, 0.6, 'sine', 0.055);
        this.tone(659, 659, 0.55, 'sine', 0.04, 0.09);
        this.tone(784, 784, 0.5, 'sine', 0.028, 0.18);
        break;
      case 'impact':
        this.tone(78, 30, 0.45, 'sine', 0.42);
        this.noise(0.36, 0.25, 'lowpass', 700, 120, 0.7);
        break;
      case 'deny':
        this.tone(150, 112, 0.1, 'square', 0.05);
        break;
      case 'guard':
        this.tone(520, 520, 0.25, 'sine', 0.055);
        this.tone(790, 790, 0.2, 'sine', 0.035, 0.02);
        break;
      case 'enemySwing':
        this.noise(0.16, 0.11, 'bandpass', 700, 380, 0.9);
        break;
      case 'enemySlam':
        this.tone(60, 28, 0.36, 'sine', 0.34);
        this.noise(0.28, 0.2, 'lowpass', 520, 110, 0.7);
        break;
      case 'death':
        this.tone(220, 48, 0.7, 'sawtooth', 0.14);
        this.noise(0.6, 0.11, 'lowpass', 500, 90, 0.7);
        break;
      case 'brand':
        this.tone(392, 587, 0.24, 'sine', 0.07);
        this.tone(196, 147, 0.28, 'triangle', 0.09, 0.02);
        this.noise(0.12, 0.05, 'bandpass', 1800, 900, 1.1);
        break;
      case 'sweep':
        this.noise(0.3, 0.17, 'bandpass', 700, 1500, 0.9);
        this.tone(180, 260, 0.24, 'sawtooth', 0.05);
        break;
      case 'unbroken':
        this.tone(196, 294, 0.36, 'triangle', 0.11);
        this.tone(392, 392, 0.55, 'sine', 0.05, 0.04);
        this.noise(0.3, 0.08, 'lowpass', 520, 200);
        break;
      case 'detonate':
        this.tone(124, 42, 0.32, 'sine', 0.32);
        this.noise(0.24, 0.19, 'bandpass', 1800, 480, 0.8);
        this.tone(520, 190, 0.22, 'sawtooth', 0.07);
        break;
      case 'counter':
        this.tone(260, 90, 0.18, 'triangle', 0.22);
        this.noise(0.14, 0.14, 'bandpass', 1400, 600, 1.0);
        break;
      case 'pickup':
        this.tone(660, 880, 0.09, 'sine', 0.05);
        this.tone(990, 1320, 0.08, 'sine', 0.035, 0.05);
        break;
      case 'equip':
        this.tone(220, 330, 0.12, 'triangle', 0.1);
        this.noise(0.08, 0.06, 'bandpass', 1200, 700, 1.2);
        break;
      case 'levelUp':
        this.tone(392, 392, 0.5, 'sine', 0.06);
        this.tone(523, 523, 0.5, 'sine', 0.05, 0.1);
        this.tone(659, 659, 0.6, 'sine', 0.045, 0.2);
        this.tone(784, 784, 0.7, 'sine', 0.035, 0.3);
        break;
    }
  }
}

export const sfx = new Sfx();
