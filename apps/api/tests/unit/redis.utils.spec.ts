import { Redis } from 'ioredis'
import { describe, expect, test } from 'vitest'
import { toAdapterKey } from '@common/redis/redis.utils'

function createClient(url: string): Redis {
  return new Redis(url, { lazyConnect: true })
}

describe('toAdapterKey', () => {
  test('carries the Redis database of the client', () => {
    expect(toAdapterKey(createClient('redis://localhost:6379/3'))).toBe(
      'socket.io-db3',
    )
  })

  test('names database 0 when the URL names none', () => {
    expect(toAdapterKey(createClient('redis://localhost:6379'))).toBe(
      'socket.io-db0',
    )
  })

  test('gives two databases two keys', () => {
    expect(toAdapterKey(createClient('redis://localhost:6379/1'))).not.toBe(
      toAdapterKey(createClient('redis://localhost:6379/2')),
    )
  })
})
