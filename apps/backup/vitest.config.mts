import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

const TEST_TIMEOUT = 15_000
const HOOK_TIMEOUT = 30_000

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    hookTimeout: HOOK_TIMEOUT,
    testTimeout: TEST_TIMEOUT,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/main.ts'],
      reporter: ['text-summary', 'html'],
      thresholds: {
        statements: 90,
        branches: 85,
        functions: 90,
        lines: 90,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          setupFiles: ['tests/support/setup/setup-env.ts'],
          include: ['tests/unit/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          setupFiles: ['tests/support/setup/setup-integration-env.ts'],
          include: ['tests/integration/**/*.spec.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
})
