import { afterEach, describe, expect, test, vi } from 'vitest'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useAuthStore } from '../auth-store'
import { sessionLostEmitter } from '../session-lost'
import { refreshSession } from './refresh-session'

const REFRESH_PATH = '/api/v1/auth/refresh'

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('refreshSession', () => {
  test('keeps the new access token and returns the answer', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await expect(refreshSession()).resolves.toEqual(AUTH_RESPONSE)
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
  })

  test('sends one request for calls made at the same time', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await Promise.all([refreshSession(), refreshSession(), refreshSession()])

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
  })

  test('sends a new request once the first has finished', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await refreshSession()
    await refreshSession()

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(2)
  })

  test('runs under the Web Lock of the refresh', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const requestSpy = vi.spyOn(navigator.locks, 'request')

    await refreshSession()

    expect(requestSpy).toHaveBeenCalledWith('atrium-refresh', expect.any(Function))
  })

  test('clears the token and tells the listeners when the refresh fails', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 401 }))
    const listener = vi.fn()
    const unsubscribe = sessionLostEmitter.subscribe(listener)

    useAuthStore.getState().setAccessToken('expired-token')

    await expect(refreshSession()).rejects.toMatchObject({
      response: { status: 401 },
    })

    unsubscribe()

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
  })

  test('treats an answer that fails its schema as a failed refresh', async () => {
    stubFetchHandler(() => Response.json({ accessToken: 'fresh-token' }))

    const listener = vi.fn()
    const unsubscribe = sessionLostEmitter.subscribe(listener)

    useAuthStore.getState().setAccessToken('expired-token')

    await expect(refreshSession()).rejects.toThrow()

    unsubscribe()

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
  })
})
