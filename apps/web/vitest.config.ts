import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const TEST_TIMEOUT_MS = 15_000

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: [
        'src/**/*.spec.{ts,tsx}',
        'src/**/testing/**',
        'src/**/*.d.ts',
        'src/main.tsx',
        'src/app/route-tree.gen.ts',
      ],
      reporter: ['text-summary', 'html'],
      thresholds: {
        statements: 97,
        branches: 95,
        functions: 97,
        lines: 98,
      },
    },
    environment: 'jsdom',
    include: ['src/**/*.spec.{ts,tsx}'],
    setupFiles: ['vitest.setup.ts'],
    testTimeout: TEST_TIMEOUT_MS,
    unstubGlobals: true,
  },
})
