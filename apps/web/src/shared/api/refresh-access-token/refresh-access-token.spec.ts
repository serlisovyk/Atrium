import { afterEach, describe, expect, test } from 'vitest'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useAuthStore } from '../auth-store'
import { refreshAccessToken } from './refresh-access-token'

const REFRESH_PATH = '/api/v1/auth/refresh'

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('refreshAccessToken', () => {
  test('keeps the new access token and returns the answer', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await expect(refreshAccessToken()).resolves.toEqual(AUTH_RESPONSE)
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
  })

  test('sends one request for calls made at the same time', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await Promise.all([
      refreshAccessToken(),
      refreshAccessToken(),
      refreshAccessToken(),
    ])

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
  })

  test('sends a new request once the first has finished', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await refreshAccessToken()
    await refreshAccessToken()

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(2)
  })

  test('clears the token when the refresh fails', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 401 }))

    useAuthStore.getState().setAccessToken('expired-token')

    await expect(refreshAccessToken()).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
  })

  test('treats an answer that fails its schema as a failed refresh', async () => {
    stubFetchHandler(() => Response.json({ accessToken: 'fresh-token' }))

    useAuthStore.getState().setAccessToken('expired-token')

    await expect(refreshAccessToken()).rejects.toThrow()

    expect(useAuthStore.getState().accessToken).toBeNull()
  })
})
