import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

const INTEGRATION_WORKERS = 4

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/main.ts', 'src/common/prisma/generated/**'],
      reporter: ['text-summary', 'html'],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          setupFiles: [
            'tests/support/setup-env.ts',
            'tests/support/setup-argon2.ts',
            'tests/support/setup-keep-alive.ts',
          ],
          testTimeout: 15_000,
          include: ['tests/unit/**/*.spec.ts', 'tests/e2e/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          setupFiles: [
            'tests/support/setup-integration-env.ts',
            'tests/support/setup-argon2.ts',
            'tests/support/setup-keep-alive.ts',
          ],
          include: ['tests/integration/**/*.spec.ts'],
          globalSetup: ['tests/support/global-setup-integration.ts'],
          maxWorkers: INTEGRATION_WORKERS,
        },
      },
    ],
  },
})
