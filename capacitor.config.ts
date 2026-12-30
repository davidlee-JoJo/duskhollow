import type { CapacitorConfig } from '@capacitor/cli';

/**
 * D-27 — Android packaging (Capacitor 8, WebView).
 *
 * The existing Vite build (`dist`, relative `base: './'`) is bundled into the APK and served from
 * Capacitor's local https://localhost origin. All art/audio live under `public/assets/`, so the
 * packaged game runs fully offline. Native shell behaviour (landscape lock, immersive status bar,
 * hardware back button, background pause) lives in `src/app/native.ts`.
 */
const config: CapacitorConfig = {
  appId: 'com.duskhollow.oath',
  appName: '暮淵：餘燼之誓',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#07080c',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
    },
  },
};

export default config;
