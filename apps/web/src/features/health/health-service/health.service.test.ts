import { describe, expect, test } from 'vitest'
import { stubFetch } from '@shared/testing/stub-fetch'
import { fetchHealth } from './health.service'

const HEALTHY_RESPONSE = { status: 'ok', timestamp: '2026-12-04T10:00:00.000Z' }

describe('fetchHealth', () => {
  test('requests the health endpoint by a relative url', async () => {
    const fetchMock = stubFetch(200, HEALTHY_RESPONSE)

    await fetchHealth()

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/v1/health')
  })

  test('returns the parsed payload', async () => {
    stubFetch(200, HEALTHY_RESPONSE)

    await expect(fetchHealth()).resolves.toEqual(HEALTHY_RESPONSE)
  })

  test('rejects on a 503 answer', async () => {
    stubFetch(503, {
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Database is down' },
    })

    await expect(fetchHealth()).rejects.toThrow()
  })

  test('rejects a payload that does not match the schema', async () => {
    stubFetch(200, { status: 'fine' })

    await expect(fetchHealth()).rejects.toThrow()
  })
})
