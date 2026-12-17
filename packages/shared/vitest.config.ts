import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.spec.ts', 'src/**/testing/**'],
      reporter: ['text-summary', 'html'],
    },
    include: ['src/**/*.spec.ts'],
  },
})
