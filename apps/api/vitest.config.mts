import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

const INTEGRATION_WORKERS = 4
const TEST_TIMEOUT = 15_000
const HOOK_TIMEOUT = 30_000

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    hookTimeout: HOOK_TIMEOUT,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/main.ts', 'src/common/prisma/generated/**'],
      reporter: ['text-summary', 'html'],
      thresholds: {
        statements: 91,
        branches: 87,
        functions: 91,
        lines: 92,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          setupFiles: [
            'tests/support/setup/setup-env.ts',
            'tests/support/setup/setup-argon2.ts',
            'tests/support/setup/setup-keep-alive.ts',
          ],
          testTimeout: TEST_TIMEOUT,
          include: ['tests/unit/**/*.spec.ts', 'tests/e2e/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          setupFiles: [
            'tests/support/setup/setup-integration-env.ts',
            'tests/support/setup/setup-argon2.ts',
            'tests/support/setup/setup-keep-alive.ts',
          ],
          testTimeout: TEST_TIMEOUT,
          include: ['tests/integration/**/*.spec.ts'],
          globalSetup: ['tests/support/setup/global-setup-integration.ts'],
          maxWorkers: INTEGRATION_WORKERS,
        },
      },
    ],
  },
})
