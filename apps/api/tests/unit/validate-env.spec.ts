import { describe, expect, test } from 'vitest'
import { validateEnv } from '@common/config'
import { TEST_ENV } from '@tests/support/setup/test-env'

const { DATABASE_URL, REDIS_URL, WEB_URL, JWT_ACCESS_SECRET } = TEST_ENV

const VARIABLES = Object.keys(TEST_ENV)

const VARIABLES_EMPTY_WHEN_OFF = [
  'ADMIN_EMAILS',
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'S3_ENDPOINT',
]

function withEnv(overrides: Record<string, string>): Record<string, string> {
  return { ...TEST_ENV, ...overrides }
}

function withoutVariable(name: string): Record<string, string> {
  return Object.fromEntries(Object.entries(TEST_ENV).filter(([key]) => key !== name))
}

describe('validateEnv', () => {
  test('builds the camelCase object grouped by domain', () => {
    const env = validateEnv(withEnv({ PORT: '4100' }))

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
      auth: { jwtAccessSecret: JWT_ACCESS_SECRET, adminEmails: [] },
      oauth: { github: null, google: null },
      storage: {
        endpoint: TEST_ENV.S3_ENDPOINT,
        region: TEST_ENV.S3_REGION,
        bucket: TEST_ENV.S3_BUCKET,
        accessKeyId: TEST_ENV.S3_ACCESS_KEY_ID,
        secretAccessKey: TEST_ENV.S3_SECRET_ACCESS_KEY,
        forcePathStyle: true,
      },
    })
  })

  test.each(VARIABLES)('requires %s and names it when it is missing', (name) => {
    expect(() => validateEnv(withoutVariable(name))).toThrow(
      new RegExp(`  - ${name}: `),
    )
  })

  test.each(VARIABLES.filter((name) => !VARIABLES_EMPTY_WHEN_OFF.includes(name)))(
    'rejects an empty %s and names it',
    (name) => {
      expect(() => validateEnv(withEnv({ [name]: '' }))).toThrow(
        new RegExp(`  - ${name}: `),
      )
    },
  )

  test('names every missing variable at once', () => {
    expect(() => validateEnv({})).toThrow(
      /NODE_ENV[\s\S]*LOG_LEVEL[\s\S]*PORT[\s\S]*TRUST_PROXY[\s\S]*DATABASE_URL[\s\S]*REDIS_URL[\s\S]*WEB_URL[\s\S]*JWT_ACCESS_SECRET[\s\S]*ADMIN_EMAILS[\s\S]*GITHUB_CLIENT_ID[\s\S]*GITHUB_CLIENT_SECRET[\s\S]*GOOGLE_CLIENT_ID[\s\S]*GOOGLE_CLIENT_SECRET[\s\S]*S3_ENDPOINT[\s\S]*S3_REGION[\s\S]*S3_BUCKET[\s\S]*S3_ACCESS_KEY_ID[\s\S]*S3_SECRET_ACCESS_KEY[\s\S]*S3_FORCE_PATH_STYLE/,
    )
  })

  test('keeps the queues of a test run apart from the queues of the app', () => {
    const development = validateEnv(withEnv({ NODE_ENV: 'development' }))
    const production = validateEnv(withEnv({ NODE_ENV: 'production' }))
    const test = validateEnv(withEnv({ NODE_ENV: 'test' }))

    expect(development.queue.prefix).toBe('atrium')
    expect(production.queue.prefix).toBe('atrium')
    expect(test.queue.prefix).toBe('atrium-test')
  })

  test('flags the production environment', () => {
    const env = validateEnv(withEnv({ NODE_ENV: 'production' }))

    expect(env.app.isProduction).toBe(true)
  })

  test('ignores variables of no domain', () => {
    const env = validateEnv(withEnv({ HOME: '/home/atrium' }))

    expect(env).not.toHaveProperty('HOME')
  })

  test('turns the sign-in through GitHub on with both of its keys', () => {
    const env = validateEnv(
      withEnv({
        GITHUB_CLIENT_ID: ' client-id ',
        GITHUB_CLIENT_SECRET: 'client-secret',
      }),
    )

    expect(env.oauth.github).toEqual({
      clientId: 'client-id',
      clientSecret: 'client-secret',
    })
  })

  test('turns the sign-in through Google on with both of its keys', () => {
    const env = validateEnv(
      withEnv({
        GOOGLE_CLIENT_ID: ' client-id ',
        GOOGLE_CLIENT_SECRET: 'client-secret',
      }),
    )

    expect(env.oauth).toEqual({
      github: null,
      google: { clientId: 'client-id', clientSecret: 'client-secret' },
    })
  })

  test.each([
    ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'],
    ['GITHUB_CLIENT_SECRET', 'GITHUB_CLIENT_ID'],
    ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    ['GOOGLE_CLIENT_SECRET', 'GOOGLE_CLIENT_ID'],
  ])('stops on %s alone and names %s', (set, empty) => {
    const source = withEnv({ [set]: 'very-secret-value' })
    const message = new RegExp(`  - ${empty}: must be set together with ${set}`)

    expect(() => validateEnv(source)).toThrow(message)
    expect(() => validateEnv(source)).not.toThrow(/very-secret/)
  })

  test('takes an empty S3_ENDPOINT as the storage of AWS', () => {
    const env = validateEnv(withEnv({ S3_ENDPOINT: '' }))

    expect(env.storage.endpoint).toBe('')
  })

  test('addresses the bucket by the host name when S3_FORCE_PATH_STYLE is false', () => {
    const env = validateEnv(withEnv({ S3_FORCE_PATH_STYLE: 'false' }))

    expect(env.storage.forcePathStyle).toBe(false)
  })

  test.each([
    ['S3_ENDPOINT', 'localhost:8333'],
    ['S3_FORCE_PATH_STYLE', 'yes'],
  ])('rejects a malformed %s', (name, value) => {
    expect(() => validateEnv(withEnv({ [name]: value }))).toThrow(
      new RegExp(`  - ${name}: `),
    )
  })

  test('keeps the values of the storage credentials out of the message', () => {
    const source = withEnv({
      S3_ACCESS_KEY_ID: 'very-secret-key-id',
      S3_SECRET_ACCESS_KEY: 'very-secret-value',
      S3_ENDPOINT: 'very-secret-value',
    })

    expect(() => validateEnv(source)).toThrow(/S3_ENDPOINT/)
    expect(() => validateEnv(source)).not.toThrow(/very-secret/)
  })

  test('rejects an unknown NODE_ENV', () => {
    expect(() => validateEnv(withEnv({ NODE_ENV: 'staging' }))).toThrow(/NODE_ENV/)
  })

  test.each(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])(
    'reads LOG_LEVEL %s as it is',
    (level) => {
      expect(validateEnv(withEnv({ LOG_LEVEL: level })).app.logLevel).toBe(level)
    },
  )

  test('rejects an unknown LOG_LEVEL', () => {
    expect(() => validateEnv(withEnv({ LOG_LEVEL: 'loud' }))).toThrow(/LOG_LEVEL/)
  })

  test.each([
    ['0', 0],
    ['1', 1],
    ['2', 2],
  ])('reads TRUST_PROXY %s as %i trusted proxies', (value, count) => {
    const env = validateEnv(withEnv({ TRUST_PROXY: value }))

    expect(env.app.trustedProxies).toBe(count)
  })

  test.each(['-1', '1.5', 'yes'])('rejects the TRUST_PROXY %s', (value) => {
    expect(() => validateEnv(withEnv({ TRUST_PROXY: value }))).toThrow(/TRUST_PROXY/)
  })

  test.each(['0', '70000', 'abc'])('rejects the PORT %s', (value) => {
    expect(() => validateEnv(withEnv({ PORT: value }))).toThrow(/PORT/)
  })

  test('rejects a DATABASE_URL that is not a PostgreSQL URL', () => {
    const source = withEnv({ DATABASE_URL: 'mysql://u:p@localhost:3306/atrium' })

    expect(() => validateEnv(source)).toThrow(/DATABASE_URL/)
  })

  test.each(['redis://localhost:6379', 'rediss://u:p@redis.example.com:6380/1'])(
    'accepts the REDIS_URL %s',
    (url) => {
      expect(validateEnv(withEnv({ REDIS_URL: url })).redis.url).toBe(url)
    },
  )

  test.each(['http://localhost:6379', 'localhost:6379', 'redis'])(
    'rejects the REDIS_URL %s that is not a Redis URL',
    (url) => {
      expect(() => validateEnv(withEnv({ REDIS_URL: url }))).toThrow(/REDIS_URL/)
    },
  )

  test('rejects a JWT_ACCESS_SECRET of 31 characters and accepts 32', () => {
    const withSecret = (length: number) =>
      withEnv({ JWT_ACCESS_SECRET: 's'.repeat(length) })

    expect(() => validateEnv(withSecret(31))).toThrow(/JWT_ACCESS_SECRET/)
    expect(validateEnv(withSecret(32)).auth.jwtAccessSecret).toHaveLength(32)
  })

  test('reads WEB_URL without a trailing slash', () => {
    const env = validateEnv(withEnv({ WEB_URL: 'https://atrium.example.com/' }))

    expect(env.app.webUrl).toBe('https://atrium.example.com')
  })

  test('rejects a WEB_URL that is not a URL', () => {
    expect(() => validateEnv(withEnv({ WEB_URL: 'atrium' }))).toThrow(/WEB_URL/)
  })

  test.each(['', '   '])('has no server admin for ADMIN_EMAILS "%s"', (value) => {
    const env = validateEnv(withEnv({ ADMIN_EMAILS: value }))

    expect(env.auth.adminEmails).toEqual([])
  })

  test('reads the emails of ADMIN_EMAILS as a list, trimmed and lowercased', () => {
    const env = validateEnv(
      withEnv({ ADMIN_EMAILS: '  Admin@Example.COM,second@example.com ' }),
    )

    expect(env.auth.adminEmails).toEqual(['admin@example.com', 'second@example.com'])
  })

  test.each([
    'admin',
    'a@example.com,',
    ',a@example.com',
    'a@example.com, b@example.com',
    'a@example.com;b@example.com',
  ])('rejects the ADMIN_EMAILS "%s" and names it', (value) => {
    expect(() => validateEnv(withEnv({ ADMIN_EMAILS: value }))).toThrow(
      / {2}- ADMIN_EMAILS/,
    )
  })

  test('keeps the value of a variable out of the message', () => {
    const source = withEnv({
      DATABASE_URL: 'u:s3cret@localhost/atrium',
      REDIS_URL: 'http://u:r3dis@localhost:6379',
      JWT_ACCESS_SECRET: 'sh0rt',
    })

    expect(() => validateEnv(source)).toThrow(/DATABASE_URL/)
    expect(() => validateEnv(source)).not.toThrow(/s3cret/)
    expect(() => validateEnv(source)).not.toThrow(/r3dis/)
    expect(() => validateEnv(source)).not.toThrow(/sh0rt/)
  })
})
