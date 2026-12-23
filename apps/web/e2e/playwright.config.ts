import { defineConfig, devices } from '@playwright/test'

const API_PORT = process.env.E2E_API_PORT ?? '3100'
const WEB_PORT = process.env.E2E_WEB_PORT ?? '5100'
const REQUIRED_ENV = ['DATABASE_URL', 'REDIS_URL', 'JWT_ACCESS_SECRET'] as const

for (const name of REQUIRED_ENV) {
  if (!process.env[name]) {
    throw new Error(
      `${name} is required: point it at a throwaway database or Redis (see README)`,
    )
  }
}

const API_URL = `http://localhost:${API_PORT}`
const WEB_URL = `http://localhost:${WEB_PORT}`
const WEB_PROXY_TARGET = `http://127.0.0.1:${API_PORT}`

export default defineConfig({
  testDir: '.',
  testMatch: '*.e2e.spec.ts',
  outputDir: '../test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: '../playwright-report', open: 'never' }],
  ],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: WEB_URL,
    locale: 'uk-UA',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command:
        'pnpm --filter @atrium/api exec prisma migrate deploy && pnpm --filter @atrium/api start',
      url: `${API_URL}/api/v1/health`,
      env: {
        NODE_ENV: 'test',
        LOG_LEVEL: 'error',
        PORT: API_PORT,
        TRUST_PROXY: '0',
        WEB_URL,
        ADMIN_EMAILS: '',
        GITHUB_CLIENT_ID: '',
        GITHUB_CLIENT_SECRET: '',
        GOOGLE_CLIENT_ID: '',
        GOOGLE_CLIENT_SECRET: '',
        S3_ENDPOINT: 'http://localhost:8333',
        S3_REGION: 'us-east-1',
        S3_BUCKET: 'atrium',
        S3_ACCESS_KEY_ID: 'atrium',
        S3_SECRET_ACCESS_KEY: 'atrium-secret',
        S3_FORCE_PATH_STYLE: 'true',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `pnpm --filter @atrium/web exec vite --port ${WEB_PORT} --strictPort`,
      url: WEB_URL,
      env: { API_URL: WEB_PROXY_TARGET },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
