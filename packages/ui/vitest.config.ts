import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.spec.{ts,tsx}', 'src/testing/**'],
      reporter: ['text-summary', 'html'],
      thresholds: {
        statements: 90,
        branches: 78,
        functions: 96,
        lines: 96,
      },
    },
    environment: 'jsdom',
    include: ['src/**/*.spec.{ts,tsx}'],
    setupFiles: ['vitest.setup.ts'],
  },
})
