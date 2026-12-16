import type { Logger } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { describe, expect, test, vi } from 'vitest'
import { toQueueConnection, warnOnQueueError } from '@common/queue/queue.utils'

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

    const on = vi.fn()

    warnOnQueueError({ on } as unknown as Queue, { warn } as unknown as Logger)

    const [event, listener] = on.mock.calls[0] as [string, (error: Error) => void]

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
