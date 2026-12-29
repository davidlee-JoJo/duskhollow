import { audioUrl } from '../../app/assets';
import type { EndingId } from '../../content/endings';
import type { BossId } from '../sim/types';

/** D-15: title-screen prologue narration (BlueMagpie-TTS, Traditional Chinese / English). */
export type TitleVoiceLocale = 'zh-TW' | 'en';
/** D-26: chapter intro narration ids. */
export type ChapterVoiceId = 'ch1' | 'ch2' | 'ch3' | 'ch4';

export function titleVoiceFile(locale: TitleVoiceLocale | string): string {
  return locale === 'en' ? 'vo_title_en.mp3' : 'vo_title_zh.mp3';
}

/**
 * D-20: boss intro one-liners (BlueMagpie-TTS, zh-TW / en) — played once when a boss spawns.
 * Files live under `public/assets/audio/vo_boss_<boss>_<zh|en>.mp3`.
 */
export function bossVoiceFile(boss: BossId, locale: TitleVoiceLocale | string): string {
  return `vo_boss_${boss}_${locale === 'en' ? 'en' : 'zh'}.mp3`;
}

/** D-26: boss phase-III one-liners (`vo_boss3_<boss>_<zh|en>.mp3`). */
export function bossPhase3VoiceFile(boss: BossId, locale: TitleVoiceLocale | string): string {
  return `vo_boss3_${boss}_${locale === 'en' ? 'en' : 'zh'}.mp3`;
}

/** D-26: chapter opening narration (`vo_ch<N>_intro_<zh|en>.mp3`). */
export function chapterIntroVoiceFile(chapter: ChapterVoiceId, locale: TitleVoiceLocale | string): string {
  return `vo_${chapter}_intro_${locale === 'en' ? 'en' : 'zh'}.mp3`;
}

/** D-26: ending narration (`vo_ending_<ending>_<zh|en>.mp3`). */
export function endingVoiceFile(ending: EndingId, locale: TitleVoiceLocale | string): string {
  return `vo_ending_${ending}_${locale === 'en' ? 'en' : 'zh'}.mp3`;
}

/**
 * Lightweight one-shot voice-over player (HTMLAudioElement).
 * Safe no-op without a browser Audio object (Node tests / SSR), and honours the
 * global sound switch and master volume applied by App.
 */
export class VoiceOver {
  private audio: HTMLAudioElement | null = null;
  private enabled = true;
  private volume = 1;
  private token = 0;
  private onState: ((playing: boolean) => void) | undefined;
  /** D-26: active state listener used by AudioDirector for voice ducking. */
  private activeListener: ((active: boolean) => void) | null = null;
  private active = false;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  /** D-26: register a listener fired when voice playback starts / stops (for music ducking). */
  setActiveListener(listener: ((active: boolean) => void) | null): void {
    this.activeListener = listener;
    if (!listener && this.active) this.active = false;
  }

  private setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    this.activeListener?.(active);
  }

  isVoiceActive(): boolean {
    return this.active;
  }

  /** Master × voice volume 0–100 (clamped). */
  setVolume(volume: number): void {
    const next = typeof volume === 'number' && Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) / 100 : 1;
    this.volume = next;
    if (this.audio) this.audio.volume = next;
  }

  play(file: string, onState?: (playing: boolean) => void): void {
    this.stop();
    this.onState = onState;
    if (!this.enabled || typeof Audio === 'undefined') {
      this.setActive(false);
      onState?.(false);
      return;
    }
    const token = ++this.token;
    const audio = new Audio(audioUrl(file));
    audio.volume = this.volume;
    this.audio = audio;
    const finish = (playing: boolean): void => {
      if (token !== this.token) return;
      this.audio = null;
      this.onState = undefined;
      this.setActive(false);
      onState?.(playing);
    };
    audio.onended = () => finish(false);
    audio.onerror = () => finish(false);
    this.setActive(true);
    onState?.(true);
    try {
      const playback = audio.play();
      if (playback && typeof playback.catch === 'function') {
        void playback.catch(() => finish(false));
      }
    } catch {
      finish(false);
    }
  }

  stop(): void {
    const current = this.audio;
    const callback = this.onState;
    this.token += 1;
    this.audio = null;
    this.onState = undefined;
    this.setActive(false);
    if (current) {
      try {
        current.pause();
        current.src = '';
      } catch {
        // Best-effort stop.
      }
    }
    if (callback) callback(false);
  }

  isPlaying(): boolean {
    return this.audio !== null;
  }
}

export const voiceOver = new VoiceOver();
