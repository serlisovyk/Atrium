import { describe, expect, test } from 'vitest'
import { validateEnv } from '@common/config/validate-env'

const DATABASE_URL = 'postgresql://u:p@localhost:5432/atrium'

describe('validateEnv', () => {
  test('groups the variables by domain', () => {
    const env = validateEnv({ NODE_ENV: 'test', PORT: '4100', DATABASE_URL })

    expect(env).toEqual({
      app: { NODE_ENV: 'test', PORT: 4100 },
      database: { DATABASE_URL },
    })
  })

  test('applies the defaults of NODE_ENV and PORT', () => {
    const env = validateEnv({ DATABASE_URL })

    expect(env.app).toEqual({ NODE_ENV: 'development', PORT: 3000 })
  })

  test('ignores variables of no domain', () => {
    const env = validateEnv({ DATABASE_URL, HOME: '/home/atrium' })

    expect(env).not.toHaveProperty('HOME')
  })

  test('names every invalid variable', () => {
    expect(() => validateEnv({ NODE_ENV: 'test', PORT: 'abc' })).toThrow(
      /app\.PORT[\s\S]*database\.DATABASE_URL/,
    )
  })

  test('rejects an unknown NODE_ENV', () => {
    expect(() => validateEnv({ NODE_ENV: 'staging', DATABASE_URL })).toThrow(
      /app\.NODE_ENV/,
    )
  })

  test('rejects a port outside the valid range', () => {
    expect(() => validateEnv({ PORT: '70000', DATABASE_URL })).toThrow(/app\.PORT/)
  })

  test('rejects a DATABASE_URL that is not a PostgreSQL URL', () => {
    const source = { DATABASE_URL: 'mysql://u:p@localhost:3306/atrium' }

    expect(() => validateEnv(source)).toThrow(/database\.DATABASE_URL/)
  })

  test('keeps the value of a variable out of the message', () => {
    const source = { DATABASE_URL: 'u:s3cret@localhost/atrium' }

    expect(() => validateEnv(source)).toThrow(/DATABASE_URL/)
    expect(() => validateEnv(source)).not.toThrow(/s3cret/)
  })
})
