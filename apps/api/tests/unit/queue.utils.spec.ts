import { Logger } from '@nestjs/common'
import { Queue } from 'bullmq'
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  logFailedJob,
  logWorkerError,
  toQueueConnection,
  warnOnQueueError,
} from '@common/queue/queue.utils'
import { createStub } from '@tests/support/fakes/create-stub'

afterEach(() => vi.restoreAllMocks())

describe('toQueueConnection', () => {
  test('reads the host and the port, and never gives up retrying a request', () => {
    expect(toQueueConnection('redis://cache.internal:6380')).toEqual({
      host: 'cache.internal',
      port: 6380,
      username: undefined,
      password: undefined,
      db: 0,
      tls: undefined,
      maxRetriesPerRequest: null,
    })
  })

  test('uses the default port when the address has none', () => {
    expect(toQueueConnection('redis://localhost')).toMatchObject({ port: 6379 })
  })

  test('reads the credentials, decoded, and the database number', () => {
    expect(
      toQueueConnection('redis://worker:p%40ss@localhost:6379/2'),
    ).toMatchObject({ username: 'worker', password: 'p@ss', db: 2 })
  })

  test('turns TLS on for rediss', () => {
    expect(toQueueConnection('rediss://localhost:6379')).toMatchObject({ tls: {} })
  })
})

describe('warnOnQueueError', () => {
  function listen() {
    const warn = vi.fn()

    const subscribe = vi.fn()

    warnOnQueueError(
      createStub<Queue>(Queue, { on: subscribe }),
      createStub(Logger, { warn }),
    )

    const [event, listener] = subscribe.mock.calls[0] ?? []

    return { event, listener, warn }
  }

  test('warns with the message of an error of the queue', () => {
    const { event, listener, warn } = listen()

    listener(new Error('ECONNREFUSED'))

    expect(event).toBe('error')
    expect(warn).toHaveBeenCalledWith('Queue error: ECONNREFUSED')
  })

  test('names an error that has no message', () => {
    const { listener, warn } = listen()

    listener(new AggregateError([]))

    expect(warn).toHaveBeenCalledWith('Queue error: AggregateError')
  })
})

describe('logFailedJob', () => {
  const attempt = {
    name: 'cleanup-expired',
    id: '7',
    attemptsMade: 2,
    opts: { attempts: 3 },
  }

  test('logs the job, the attempt and the reason', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    logFailedJob(new Logger(), attempt, new Error('connection lost'))

    expect(error).toHaveBeenCalledExactlyOnceWith(
      'Job cleanup-expired (7) failed on attempt 2 of 3: connection lost',
    )
  })

  test('logs a failure that has no job', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    logFailedJob(new Logger(), undefined, new Error('stalled'))

    expect(error).toHaveBeenCalledExactlyOnceWith('A job failed: stalled')
  })
})

describe('logWorkerError', () => {
  test('warns with the reason of an error of the worker', () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined)

    logWorkerError(new Logger(), new Error('ECONNREFUSED'))

    expect(warn).toHaveBeenCalledExactlyOnceWith('Queue worker error: ECONNREFUSED')
  })

  test('names an error that has no message', () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined)

    logWorkerError(new Logger(), new AggregateError([]))

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      'Queue worker error: AggregateError',
    )
  })
})
