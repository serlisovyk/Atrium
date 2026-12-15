import { describe, expect, test } from 'vitest'
import { toQueueConnection } from '@common/queue/queue.utils'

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
