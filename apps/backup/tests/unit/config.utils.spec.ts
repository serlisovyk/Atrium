import { describe, expect, test } from 'vitest'
import { validateEnv } from '@common/config'

const ENV = {
  NODE_ENV: 'development',
  LOG_LEVEL: 'info',
  DATABASE_URL: 'postgresql://atrium:secret@localhost:5432/atrium',
  REDIS_URL: 'redis://localhost:6379',
  BACKUP_DIR: '/backups',
}

describe('validateEnv', () => {
  test('groups the variables by domain', () => {
    expect(validateEnv(ENV)).toEqual({
      app: { logLevel: 'info', isProduction: false },
      database: { url: ENV.DATABASE_URL },
      redis: { url: ENV.REDIS_URL },
      queue: { prefix: 'atrium' },
      backup: { directory: '/backups' },
    })
  })

  test('keeps the queues of the tests apart', () => {
    expect(validateEnv({ ...ENV, NODE_ENV: 'test' }).queue.prefix).toBe(
      'atrium-test',
    )
  })

  test('marks production', () => {
    expect(validateEnv({ ...ENV, NODE_ENV: 'production' }).app.isProduction).toBe(
      true,
    )
  })

  test.each(Object.keys(ENV))('names %s when it is missing', (name) => {
    expect(() => validateEnv({ ...ENV, [name]: undefined })).toThrow(`- ${name}:`)
  })

  test.each(['DATABASE_URL', 'REDIS_URL'])(
    'refuses a %s of another protocol without showing it',
    (name) => {
      const run = () =>
        validateEnv({ ...ENV, [name]: 'mysql://atrium:secret@localhost/atrium' })

      expect(run).toThrow(`- ${name}:`)
      expect(run).not.toThrow('secret')
    },
  )

  test('refuses an empty backup folder', () => {
    expect(() => validateEnv({ ...ENV, BACKUP_DIR: '' })).toThrow(
      'BACKUP_DIR: must be set',
    )
  })
})
