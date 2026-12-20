export const TEST_ENV = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'error',
  PORT: '3000',
  TRUST_PROXY: '0',
  DATABASE_URL: 'postgresql://atrium:atrium@localhost:5432/atrium',
  REDIS_URL: 'redis://localhost:6379',
  WEB_URL: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'test-access-secret-of-at-least-32-chars',
  ADMIN_EMAILS: '',
}
