import { audioUrl } from '../../app/assets';
import type { BossId } from '../sim/types';

/** D-15: title-screen prologue narration (BlueMagpie-TTS, Traditional Chinese / English). */
export type TitleVoiceLocale = 'zh-TW' | 'en';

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

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  /** Master volume 0–100 (clamped). */
  setVolume(volume: number): void {
    const next = typeof volume === 'number' && Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) / 100 : 1;
    this.volume = next;
    if (this.audio) this.audio.volume = next;
  }

  play(file: string, onState?: (playing: boolean) => void): void {
    this.stop();
    this.onState = onState;
    if (!this.enabled || typeof Audio === 'undefined') {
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
      onState?.(playing);
    };
    audio.onended = () => finish(false);
    audio.onerror = () => finish(false);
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
