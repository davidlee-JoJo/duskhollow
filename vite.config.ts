import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Phaser is a single ~1.4 MB minified dependency; its chunk is expected to be large in P1.
    chunkSizeWarningLimit: 2200,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
