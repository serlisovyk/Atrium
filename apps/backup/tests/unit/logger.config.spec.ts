import { describe, expect, test } from 'vitest'
import { getLoggerConfig } from '@common/logger/logger.config'

describe('getLoggerConfig', () => {
  test('writes JSON in production', () => {
    expect(getLoggerConfig('info', true)).toEqual({
      pinoHttp: { level: 'info' },
    })
  })

  test('writes readable lines elsewhere', () => {
    expect(getLoggerConfig('debug', false)).toMatchObject({
      pinoHttp: { level: 'debug', transport: { target: 'pino-pretty' } },
    })
  })
})
