import { Logger } from '@nestjs/common'
import { describe, expect, test, vi } from 'vitest'
import { logFailedJob, logWorkerError, toQueueConnection } from '@common/queue'

function createLogger() {
  const logger = new Logger()

  const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined)
  const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined)

  return { logger, error, warn }
}

describe('toQueueConnection', () => {
  test('reads the host, port, credentials and database of the Redis URL', () => {
    expect(toQueueConnection('redis://user:p%40ss@redis.local:6380/2')).toEqual({
      host: 'redis.local',
      port: 6380,
      username: 'user',
      password: 'p@ss',
      db: 2,
      tls: undefined,
      maxRetriesPerRequest: null,
    })
  })

  test('uses the default port and TLS for rediss', () => {
    expect(toQueueConnection('rediss://redis.local')).toMatchObject({
      port: 6379,
      db: 0,
      tls: {},
      username: undefined,
      password: undefined,
    })
  })
})

describe('logFailedJob', () => {
  test('names the job, the attempt and the error', () => {
    const { logger, error } = createLogger()

    logFailedJob(
      logger,
      { name: 'db-backup', id: '1', attemptsMade: 2, opts: { attempts: 3 } },
      new Error('disk full'),
    )

    expect(error).toHaveBeenCalledWith(
      'Job db-backup (1) failed on attempt 2 of 3: disk full',
    )
  })

  test('logs a failure without a job', () => {
    const { logger, error } = createLogger()

    logFailedJob(logger, undefined, new Error('stalled'))

    expect(error).toHaveBeenCalledWith('A job failed: stalled')
  })
})

describe('logWorkerError', () => {
  test('warns with the reason', () => {
    const { logger, warn } = createLogger()

    logWorkerError(logger, new Error('connection refused'))

    expect(warn).toHaveBeenCalledWith('Queue worker error: connection refused')
  })
})
