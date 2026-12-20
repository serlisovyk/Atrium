import { describe, expect, test } from 'vitest'
import { withDatabaseName } from '@tests/support/setup/database-url'
import {
  toWorkerDatabaseName,
  toWorkerResources,
} from '@tests/support/setup/worker-resources'

const DATABASE_URL = 'postgresql://atrium:atrium@localhost:15760/atrium'

const REDIS_URL = 'redis://localhost:16760'

describe('withDatabaseName', () => {
  test('replaces the database of the URL and keeps the rest', () => {
    expect(withDatabaseName(DATABASE_URL, 'postgres')).toBe(
      'postgresql://atrium:atrium@localhost:15760/postgres',
    )
  })

  test('keeps the query of the URL', () => {
    expect(withDatabaseName(`${DATABASE_URL}?schema=public`, 'postgres')).toBe(
      'postgresql://atrium:atrium@localhost:15760/postgres?schema=public',
    )
  })
})

describe('toWorkerDatabaseName', () => {
  test('suffixes the template name with the worker number', () => {
    expect(toWorkerDatabaseName(DATABASE_URL, 4)).toBe('atrium_w4')
  })
})

describe('toWorkerResources', () => {
  test('gives the worker a database copied from the template and a Redis database of its number', () => {
    expect(toWorkerResources(DATABASE_URL, REDIS_URL, 3)).toEqual({
      databaseName: 'atrium_w3',
      databaseUrl: 'postgresql://atrium:atrium@localhost:15760/atrium_w3',
      redisUrl: 'redis://localhost:16760/3',
    })
  })

  test('replaces the Redis database the URL already names', () => {
    expect(toWorkerResources(DATABASE_URL, `${REDIS_URL}/0`, 2).redisUrl).toBe(
      'redis://localhost:16760/2',
    )
  })

  test('keeps the credentials of the Redis URL', () => {
    expect(
      toWorkerResources(DATABASE_URL, 'redis://user:secret@localhost:6379', 1)
        .redisUrl,
    ).toBe('redis://user:secret@localhost:6379/1')
  })

  test('gives different workers different resources', () => {
    const first = toWorkerResources(DATABASE_URL, REDIS_URL, 1)
    const second = toWorkerResources(DATABASE_URL, REDIS_URL, 2)

    expect(first.databaseUrl).not.toBe(second.databaseUrl)
    expect(first.redisUrl).not.toBe(second.redisUrl)
  })

  test.each([0, 16, 1.5, -1])('rejects the worker number %s', (workerId) => {
    expect(() => toWorkerResources(DATABASE_URL, REDIS_URL, workerId)).toThrow(
      /worker/i,
    )
  })

  test('accepts the last Redis database, 15', () => {
    expect(toWorkerResources(DATABASE_URL, REDIS_URL, 15).redisUrl).toBe(
      'redis://localhost:16760/15',
    )
  })
})
