import { audioUrl } from '../../app/assets';
import {
  AMBIENT_SPECS,
  AMBIENT_TRIM,
  MUSIC_SCENES,
  MUSIC_SPECS,
  SEAM_FADE_SECONDS,
  type MusicScene,
  type TrackSpec,
} from './musicScenes';

/**
 * D-6 — Music & ambience director (WebAudio, crossfading, seamless loops).
 *
 * - Music and ambience each own a channel; switching tracks fades the old one out and the
 *   new one in (0.55 s / 0.6 s, no restart when the requested file is already playing).
 * - Full-file loops use native `AudioBufferSourceNode.loop`; the two hot-seam tracks
 *   (`music_boss_bellwarden`, `music_ch1_chapel`) are chained per loop with a 6 ms gain
 *   dip at the end and a 6 ms ramp at the start of each pass.
 * - `music_victory` plays once; when it ends the director falls back to `music_hub` until
 *   the scene changes.
 * - Volume: music bus = (enabled ? 1 : 0) × master/100 × music/100 × duck;
 *   ambience bus = (enabled ? 1 : 0) × master/100 × ambient/100 × duck (ambient trimmed ×0.7).
 * - D-26: voice-over playback ducks the music/ambience buses by VOICE_DUCK_FACTOR.
 * - Everything is a safe no-op without a browser AudioContext (Node tests / SSR).
 */

type Channel = 'music' | 'amb';

/** D-26: music/ambience bus multiplier while a voice line is playing (about −8.4 dB). */
export const VOICE_DUCK_FACTOR = 0.38;

interface Handle {
  spec: TrackSpec;
  gain: GainNode;
  sources: AudioBufferSourceNode[];
  timers: number[];
  stopped: boolean;
  trim: number;
}

class AudioDirector {
  private ctx: AudioContext | null = null;
  /** Music bus (D-6); D-26 splits ambience onto its own bus for independent volume + ducking. */
  private bus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private unlocked = false;
  private enabled = true;
  private volumes = { master: 100, music: 100, ambient: 100 };
  private voiceDucked = false;
  private scene: MusicScene | null = null;
  private pageHidden = false;

  private current: Record<Channel, Handle | null> = { music: null, amb: null };
  private file: Record<Channel, string | null> = { music: null, amb: null };
  private token: Record<Channel, number> = { music: 0, amb: 0 };

  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly loading = new Map<string, Promise<AudioBuffer | null>>();

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyBusGain();
  }

  /** D-26: master / music / ambient are 0–100. */
  setVolumes(volumes: { master?: number; music?: number; ambient?: number }): void {
    const clamp = (v: unknown, fallback: number): number =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fallback;
    this.volumes = {
      master: clamp(volumes.master, this.volumes.master),
      music: clamp(volumes.music, this.volumes.music),
      ambient: clamp(volumes.ambient, this.volumes.ambient),
    };
    this.applyBusGain();
  }

  getVolumes(): { master: number; music: number; ambient: number } {
    return { ...this.volumes };
  }

  /** D-26: duck music/ambience while a voice-over line is playing. */
  setVoiceDucking(ducked: boolean): void {
    if (this.voiceDucked === ducked) return;
    this.voiceDucked = ducked;
    this.applyBusGain(0.12);
  }

  isVoiceDucked(): boolean {
    return this.voiceDucked;
  }

  private applyBusGain(timeConstant = 0.03): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const common = this.enabled ? (this.volumes.master / 100) * (this.voiceDucked ? VOICE_DUCK_FACTOR : 1) : 0;
    if (this.bus) {
      this.bus.gain.setTargetAtTime(common * (this.volumes.music / 100), ctx.currentTime, timeConstant);
    }
    if (this.ambBus) {
      this.ambBus.gain.setTargetAtTime(common * (this.volumes.ambient / 100), ctx.currentTime, timeConstant);
    }
  }

  /** Must be called from the first user gesture (App pointerdown / keydown). */
  unlock(): void {
    if (this.unlocked) {
      if (!this.pageHidden && this.ctx?.state === 'suspended') void this.ctx.resume();
      return;
    }
    if (typeof window === 'undefined') return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
      const common = this.enabled ? (this.volumes.master / 100) * (this.voiceDucked ? VOICE_DUCK_FACTOR : 1) : 0;
      this.bus = this.ctx.createGain();
      this.bus.gain.value = common * (this.volumes.music / 100);
      this.bus.connect(this.ctx.destination);
      this.ambBus = this.ctx.createGain();
      this.ambBus.gain.value = common * (this.volumes.ambient / 100);
      this.ambBus.connect(this.ctx.destination);
      this.unlocked = true;
      if (!this.pageHidden && this.ctx.state === 'suspended') void this.ctx.resume();
      if (this.scene) this.applyScene(this.scene);
    } catch {
      this.ctx = null;
      this.bus = null;
      this.ambBus = null;
    }
  }

  /** D-12: suspend / resume the music + ambience context while the tab is hidden. */
  setPageHidden(hidden: boolean): void {
    this.pageHidden = hidden;
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      if (hidden) {
        if (ctx.state === 'running') void ctx.suspend().catch(() => undefined);
      } else if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }
    } catch {
      // AudioContext state transitions are best-effort.
    }
  }

  isPageHidden(): boolean {
    return this.pageHidden;
  }

  getScene(): MusicScene | null {
    return this.scene;
  }

  /** Request a music scene; safe to call before unlock (applied on unlock). */
  setScene(scene: MusicScene): void {
    if (this.scene === scene) return;
    this.scene = scene;
    if (this.unlocked) this.applyScene(scene);
  }

  private applyScene(scene: MusicScene): void {
    const def = MUSIC_SCENES[scene];
    this.setTrack('music', def.music, 0.55, 0.6, 1);
    this.setTrack('amb', def.ambient, 0.7, 0.9, AMBIENT_TRIM);
  }

  private specFor(channel: Channel, id: string | null): TrackSpec | null {
    if (!id) return null;
    const table = channel === 'music' ? MUSIC_SPECS : AMBIENT_SPECS;
    return (table as Record<string, TrackSpec>)[id] ?? null;
  }

  private setTrack(channel: Channel, id: string | null, fadeOut: number, fadeIn: number, trim: number): void {
    if (!this.ctx || !this.bus || !this.ambBus) return;
    const spec = this.specFor(channel, id);
    const nextFile = spec?.file ?? null;
    if (nextFile === this.file[channel]) return;
    const myToken = ++this.token[channel];
    const old = this.current[channel];
    this.file[channel] = nextFile;

    if (!spec) {
      if (old) this.fadeOutHandle(old, fadeOut);
      this.current[channel] = null;
      return;
    }

    void this.loadBuffer(spec.file).then((buffer) => {
      if (myToken !== this.token[channel] || !this.ctx || !this.bus || !this.ambBus) return;
      if (!buffer) {
        // Missing / undecodable file: fade the previous track and stay silent.
        if (old) this.fadeOutHandle(old, 0.25);
        if (this.current[channel] === old) this.current[channel] = null;
        return;
      }
      if (old) this.fadeOutHandle(old, fadeOut);
      const onEnded =
        spec.loop || channel !== 'music'
          ? undefined
          : () => {
              // music_victory ended: keep the scene until the dialog closes, fall back to hub music.
              if (myToken !== this.token.music) return;
              this.file.music = null;
              this.current.music = null;
              this.setTrack('music', 'music_hub', 1.0, 1.4, 1);
            };
      this.current[channel] = this.startHandle(buffer, spec, fadeIn, trim, channel, onEnded);
    });
  }

  private async loadBuffer(file: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(file);
    if (cached) return cached;
    const pending = this.loading.get(file);
    if (pending) return pending;
    const ctx = this.ctx;
    if (!ctx || typeof fetch !== 'function') return null;
    const task = (async () => {
      try {
        const res = await fetch(audioUrl(file));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.arrayBuffer();
        const buffer = await new Promise<AudioBuffer>((resolve, reject) => {
          try {
            const maybe = ctx.decodeAudioData(data, resolve, reject) as Promise<AudioBuffer> | undefined;
            if (maybe && typeof maybe.then === 'function') maybe.then(resolve, reject);
          } catch (err) {
            reject(err);
          }
        });
        this.buffers.set(file, buffer);
        this.loading.delete(file);
        return buffer;
      } catch {
        this.loading.delete(file);
        return null;
      }
    })();
    this.loading.set(file, task);
    return task;
  }

  private startHandle(
    buffer: AudioBuffer,
    spec: TrackSpec,
    fadeIn: number,
    trim: number,
    channel: Channel,
    onEnded?: () => void,
  ): Handle {
    const ctx = this.ctx as AudioContext;
    const gain = ctx.createGain();
    gain.connect((channel === 'music' ? this.bus : this.ambBus) as GainNode);
    const handle: Handle = { spec, gain, sources: [], timers: [], stopped: false, trim };
    const now = ctx.currentTime + 0.03;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(trim, now + Math.max(0.02, fadeIn));

    if (spec.seamFade && spec.loop) {
      this.scheduleSeamLoop(handle, buffer, now);
      return handle;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = spec.loop;
    src.connect(gain);
    handle.sources.push(src);
    if (onEnded) src.onended = onEnded;
    src.start(now);
    return handle;
  }

  /**
   * Chain one-shot sources per pass for tracks with a hot loop seam. Each pass gets its own
   * gain node: 6 ms ramp-in at the loop start and 6 ms ramp-down at the loop end, so the
   * decoded seam jump (music_boss_bellwarden / music_ch1_chapel) never clicks.
   */
  private scheduleSeamLoop(handle: Handle, buffer: AudioBuffer, startAt: number): void {
    const ctx = this.ctx as AudioContext;
    const duration = buffer.duration;
    if (!(duration > 0)) return;
    let when = startAt;

    const schedulePass = (): void => {
      if (handle.stopped) return;
      when = Math.max(when, ctx.currentTime + 0.02);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = false;
      const passGain = ctx.createGain();
      const fade = SEAM_FADE_SECONDS;
      passGain.gain.setValueAtTime(0, when);
      passGain.gain.linearRampToValueAtTime(1, when + fade);
      passGain.gain.setValueAtTime(1, when + duration - fade);
      passGain.gain.linearRampToValueAtTime(0, when + duration);
      src.connect(passGain);
      passGain.connect(handle.gain);
      src.start(when);
      handle.sources.push(src);
      const nextAt = when + duration;
      const delayMs = Math.max(60, (nextAt - ctx.currentTime - 0.18) * 1000);
      const timer = window.setTimeout(() => {
        if (handle.stopped) return;
        when = nextAt;
        schedulePass();
      }, delayMs);
      handle.timers.push(timer);
    };

    schedulePass();
  }

  private fadeOutHandle(handle: Handle, seconds: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    handle.stopped = true;
    for (const t of handle.timers) window.clearTimeout(t);
    handle.timers = [];
    const now = ctx.currentTime;
    try {
      handle.gain.gain.cancelScheduledValues(now);
      handle.gain.gain.setValueAtTime(handle.gain.gain.value, now);
      handle.gain.gain.linearRampToValueAtTime(0, now + Math.max(0.02, seconds));
    } catch {
      // Gain automation is best-effort; the timeout below still stops the sources.
    }
    window.setTimeout(
      () => {
        for (const s of handle.sources) {
          try {
            s.onended = null;
            s.stop();
          } catch {
            // already stopped
          }
          try {
            s.disconnect();
          } catch {
            // already disconnected
          }
        }
        handle.sources = [];
        try {
          handle.gain.disconnect();
        } catch {
          // already disconnected
        }
      },
      Math.max(0.02, seconds) * 1000 + 90,
    );
  }

  /** For tests / diagnostics: number of decoded track buffers. */
  loadedTrackCount(): number {
    return this.buffers.size;
  }
}

export const audioDirector = new AudioDirector();
export { AudioDirector };
