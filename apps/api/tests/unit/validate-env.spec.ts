import { describe, expect, test } from 'vitest'
import { validateEnv } from '@common/config/validate-env'

const DATABASE_URL = 'postgresql://u:p@localhost:5432/atrium'

const JWT_ACCESS_SECRET = 'test-access-secret-of-at-least-32-chars'

const REDIS_URL = 'redis://localhost:6379'

const WEB_URL = 'http://localhost:5173'

const REQUIRED = { DATABASE_URL, REDIS_URL, WEB_URL, JWT_ACCESS_SECRET }

describe('validateEnv', () => {
  test('builds the camelCase object grouped by domain', () => {
    const env = validateEnv({ NODE_ENV: 'test', PORT: '4100', ...REQUIRED })

    expect(env).toEqual({
      app: {
        nodeEnv: 'test',
        port: 4100,
        isProduction: false,
        webUrl: WEB_URL,
        trustedProxies: 0,
        logLevel: 'error',
      },
      database: { url: DATABASE_URL },
      redis: { url: REDIS_URL },
      queue: { prefix: 'atrium-test' },
      auth: { jwtAccessSecret: JWT_ACCESS_SECRET, adminEmail: null },
      demo: { password: 'demo-pass-123' },
    })
  })

  test('keeps the queues of a test run apart from the queues of the app', () => {
    const development = validateEnv({ NODE_ENV: 'development', ...REQUIRED })
    const production = validateEnv({ NODE_ENV: 'production', ...REQUIRED })
    const test = validateEnv({ NODE_ENV: 'test', ...REQUIRED })

    expect(development.queue.prefix).toBe('atrium')
    expect(production.queue.prefix).toBe('atrium')
    expect(test.queue.prefix).toBe('atrium-test')
  })

  test('takes DEMO_PASSWORD over the default', () => {
    const env = validateEnv({ ...REQUIRED, DEMO_PASSWORD: 'another-demo-pass' })

    expect(env.demo.password).toBe('another-demo-pass')
  })

  test('rejects a DEMO_PASSWORD shorter than a password may be', () => {
    expect(() => validateEnv({ ...REQUIRED, DEMO_PASSWORD: 'short' })).toThrow(
      /DEMO_PASSWORD/,
    )
  })

  test('applies the defaults of NODE_ENV and PORT', () => {
    const env = validateEnv(REQUIRED)

    expect(env.app).toEqual({
      nodeEnv: 'development',
      port: 3000,
      isProduction: false,
      webUrl: WEB_URL,
      trustedProxies: 0,
      logLevel: 'debug',
    })
  })

  test('flags the production environment', () => {
    const env = validateEnv({ NODE_ENV: 'production', ...REQUIRED })

    expect(env.app.isProduction).toBe(true)
  })

  test('ignores variables of no domain', () => {
    const env = validateEnv({ ...REQUIRED, HOME: '/home/atrium' })

    expect(env).not.toHaveProperty('HOME')
  })

  test('names every invalid variable by its own name', () => {
    expect(() => validateEnv({ NODE_ENV: 'test', PORT: 'abc' })).toThrow(
      /PORT[\s\S]*DATABASE_URL[\s\S]*REDIS_URL[\s\S]*WEB_URL[\s\S]*JWT_ACCESS_SECRET/,
    )
  })

  test('rejects an unknown NODE_ENV', () => {
    expect(() => validateEnv({ NODE_ENV: 'staging', ...REQUIRED })).toThrow(
      /NODE_ENV/,
    )
  })

  test.each([
    ['development', 'debug'],
    ['test', 'error'],
    ['production', 'info'],
  ])('defaults LOG_LEVEL in %s to %s', (nodeEnv, logLevel) => {
    const env = validateEnv({ NODE_ENV: nodeEnv, ...REQUIRED })

    expect(env.app.logLevel).toBe(logLevel)
  })

  test('takes LOG_LEVEL over the default of NODE_ENV', () => {
    const env = validateEnv({
      NODE_ENV: 'production',
      LOG_LEVEL: 'warn',
      ...REQUIRED,
    })

    expect(env.app.logLevel).toBe('warn')
  })

  test('rejects an unknown LOG_LEVEL', () => {
    expect(() => validateEnv({ LOG_LEVEL: 'loud', ...REQUIRED })).toThrow(
      /LOG_LEVEL/,
    )
  })

  test('trusts no proxy without TRUST_PROXY', () => {
    expect(validateEnv(REQUIRED).app.trustedProxies).toBe(0)
  })

  test.each([
    ['0', 0],
    ['1', 1],
    ['2', 2],
  ])('reads TRUST_PROXY %s as %i trusted proxies', (value, count) => {
    const env = validateEnv({ ...REQUIRED, TRUST_PROXY: value })

    expect(env.app.trustedProxies).toBe(count)
  })

  test.each(['-1', '1.5', 'yes'])('rejects the TRUST_PROXY %s', (value) => {
    expect(() => validateEnv({ ...REQUIRED, TRUST_PROXY: value })).toThrow(
      /TRUST_PROXY/,
    )
  })

  test('rejects a port outside the valid range', () => {
    expect(() => validateEnv({ PORT: '70000', ...REQUIRED })).toThrow(/PORT/)
  })

  test('rejects a DATABASE_URL that is not a PostgreSQL URL', () => {
    const source = {
      JWT_ACCESS_SECRET,
      DATABASE_URL: 'mysql://u:p@localhost:3306/atrium',
    }

    expect(() => validateEnv(source)).toThrow(/DATABASE_URL/)
  })

  test('requires REDIS_URL', () => {
    const source = { DATABASE_URL, WEB_URL, JWT_ACCESS_SECRET }

    expect(() => validateEnv(source)).toThrow(/REDIS_URL/)
  })

  test.each(['redis://localhost:6379', 'rediss://u:p@redis.example.com:6380/1'])(
    'accepts the REDIS_URL %s',
    (url) => {
      expect(validateEnv({ ...REQUIRED, REDIS_URL: url }).redis.url).toBe(url)
    },
  )

  test.each(['http://localhost:6379', 'localhost:6379', 'redis'])(
    'rejects the REDIS_URL %s that is not a Redis URL',
    (url) => {
      expect(() => validateEnv({ ...REQUIRED, REDIS_URL: url })).toThrow(/REDIS_URL/)
    },
  )

  test('requires JWT_ACCESS_SECRET', () => {
    expect(() => validateEnv({ DATABASE_URL })).toThrow(/JWT_ACCESS_SECRET/)
  })

  test('rejects a JWT_ACCESS_SECRET of 31 characters and accepts 32', () => {
    const withSecret = (length: number) => ({
      DATABASE_URL,
      REDIS_URL,
      WEB_URL,
      JWT_ACCESS_SECRET: 's'.repeat(length),
    })

    expect(() => validateEnv(withSecret(31))).toThrow(/JWT_ACCESS_SECRET/)
    expect(validateEnv(withSecret(32)).auth.jwtAccessSecret).toHaveLength(32)
  })

  test('requires WEB_URL', () => {
    expect(() => validateEnv({ DATABASE_URL, JWT_ACCESS_SECRET })).toThrow(/WEB_URL/)
  })

  test('reads WEB_URL without a trailing slash', () => {
    const env = validateEnv({ ...REQUIRED, WEB_URL: 'https://atrium.example.com/' })

    expect(env.app.webUrl).toBe('https://atrium.example.com')
  })

  test('rejects a WEB_URL that is not a URL', () => {
    expect(() => validateEnv({ ...REQUIRED, WEB_URL: 'atrium' })).toThrow(/WEB_URL/)
  })

  test('has no server admin without ADMIN_EMAIL', () => {
    expect(validateEnv(REQUIRED).auth.adminEmail).toBeNull()
  })

  test.each(['', '   '])('has no server admin for ADMIN_EMAIL "%s"', (value) => {
    const env = validateEnv({ ...REQUIRED, ADMIN_EMAIL: value })

    expect(env.auth.adminEmail).toBeNull()
  })

  test('trims and lowercases ADMIN_EMAIL', () => {
    const env = validateEnv({ ...REQUIRED, ADMIN_EMAIL: '  Admin@Example.COM ' })

    expect(env.auth.adminEmail).toBe('admin@example.com')
  })

  test('rejects an ADMIN_EMAIL that is not an email', () => {
    expect(() => validateEnv({ ...REQUIRED, ADMIN_EMAIL: 'admin' })).toThrow(
      /ADMIN_EMAIL/,
    )
  })

  test('keeps the value of a variable out of the message', () => {
    const source = {
      DATABASE_URL: 'u:s3cret@localhost/atrium',
      REDIS_URL: 'http://u:r3dis@localhost:6379',
      JWT_ACCESS_SECRET: 'sh0rt',
    }

    expect(() => validateEnv(source)).toThrow(/DATABASE_URL/)
    expect(() => validateEnv(source)).not.toThrow(/s3cret/)
    expect(() => validateEnv(source)).not.toThrow(/r3dis/)
    expect(() => validateEnv(source)).not.toThrow(/sh0rt/)
  })
})
