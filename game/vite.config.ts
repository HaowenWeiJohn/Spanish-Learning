import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, isPreview }) => ({
  // The published site lives at https://haowenweijohn.github.io/Spanish-Learning/ (build and `vite preview`);
  // the dev server and tests stay at the root.
  base: command === 'build' || isPreview ? '/Spanish-Learning/' : '/',
  plugins: [react()],
  // Phaser is loaded lazily; pre-bundle it so the dev server does not reload the page the first time a town opens.
  optimizeDeps: { include: ['phaser'] },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
