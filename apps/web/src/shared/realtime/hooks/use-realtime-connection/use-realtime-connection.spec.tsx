import { useQuery } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { SOCKET_ERROR_CODE } from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { API_QUERY_KEYS } from '@shared/config'
import { useAuthStore } from '@shared/session'
import { useToastStore } from '@shared/toast'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { OFFLINE_DELAY_MS } from '../../constants'
import { useRealtimeStore } from '../../realtime-store'
import { useRealtimeConnection } from './use-realtime-connection'

const REFRESH_PATH = '/api/v1/auth/refresh'

const onSessionEnded = vi.fn()

afterEach(() => {
  vi.useRealTimers()
  onSessionEnded.mockClear()
  useRealtimeStore.getState().setOffline(false)
  useToastStore.getState().close()
})

function signIn(token = 'token-1') {
  act(() => useAuthStore.getState().setAccessToken(token))
}

function advance(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

function renderConnection(counters = { data: 0, session: 0 }) {
  return renderHookWithQuery(() => {
    useRealtimeConnection(onSessionEnded)

    useQuery({
      queryKey: ['data'],
      queryFn: () => ++counters.data,
    })
    useQuery({
      queryKey: API_QUERY_KEYS.SESSION,
      queryFn: () => ++counters.session,
      staleTime: Infinity,
    })
  })
}

describe('useRealtimeConnection', () => {
  test('connects once a token exists and sends the token of that moment on each attempt', () => {
    signIn('token-1')
    renderConnection()

    expect(fakeSocket.connect).toHaveBeenCalledTimes(1)
    expect(fakeSocket.readToken()).toBe('token-1')

    signIn('token-2')

    expect(fakeSocket.readToken()).toBe('token-2')
    expect(fakeSocket.connect).toHaveBeenCalledTimes(1)
  })

  test('does not connect without a token', () => {
    renderConnection()

    expect(fakeSocket.connect).not.toHaveBeenCalled()
  })

  test('connects after the login and disconnects on logout', () => {
    renderConnection()

    signIn()

    expect(fakeSocket.connect).toHaveBeenCalledTimes(1)

    act(() => useAuthStore.getState().clear())

    expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1)
    expect(fakeSocket.listenerCount('connect')).toBe(0)
  })

  test('shows the connection as lost only after the delay', () => {
    vi.useFakeTimers()
    signIn()
    renderConnection()

    act(() => fakeSocket.serverDisconnects())
    advance(OFFLINE_DELAY_MS - 1)

    expect(useRealtimeStore.getState().isOffline).toBe(false)

    advance(1)

    expect(useRealtimeStore.getState().isOffline).toBe(true)
  })

  test('shows nothing for a drop that mends within the delay, and clears the flag at once on a connect', () => {
    vi.useFakeTimers()
    signIn()
    renderConnection()

    act(() => fakeSocket.serverDisconnects())
    advance(OFFLINE_DELAY_MS - 1)
    act(() => fakeSocket.serverConnects())
    advance(OFFLINE_DELAY_MS * 2)

    expect(useRealtimeStore.getState().isOffline).toBe(false)

    act(() => fakeSocket.serverDisconnects())
    advance(OFFLINE_DELAY_MS)

    expect(useRealtimeStore.getState().isOffline).toBe(true)

    act(() => fakeSocket.serverConnects())

    expect(useRealtimeStore.getState().isOffline).toBe(false)
  })

  test('treats a first attempt that fails as a lost connection', () => {
    vi.useFakeTimers()
    signIn()
    renderConnection()

    act(() => fakeSocket.serverRefuses('xhr poll error'))
    advance(OFFLINE_DELAY_MS)

    expect(useRealtimeStore.getState().isOffline).toBe(true)
  })

  test('refetches the open data after a reconnect but not after the first connect', async () => {
    const counters = { data: 0, session: 0 }

    signIn()
    renderConnection(counters)

    await waitFor(() => expect(counters.data).toBe(1))

    act(() => fakeSocket.serverConnects())

    expect(counters.data).toBe(1)

    act(() => fakeSocket.serverDisconnects())
    act(() => fakeSocket.serverConnects())

    await waitFor(() => expect(counters.data).toBe(2))
  })

  test('does not refetch the session after a reconnect', async () => {
    const counters = { data: 0, session: 0 }

    signIn()
    renderConnection(counters)

    await waitFor(() => expect(counters.session).toBe(1))

    act(() => fakeSocket.serverDisconnects())
    act(() => fakeSocket.serverConnects())

    await waitFor(() => expect(counters.data).toBe(2))

    expect(counters.session).toBe(1)
  })

  test('refreshes the token and connects again when the server closed the socket, then refetches', async () => {
    const counters = { data: 0, session: 0 }
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    signIn('old-token')
    renderConnection(counters)

    await waitFor(() => expect(counters.data).toBe(1))

    act(() => fakeSocket.serverDisconnects('io server disconnect'))

    await waitFor(() => expect(fakeSocket.connect).toHaveBeenCalledTimes(2))

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
    expect(fakeSocket.readToken()).toBe(AUTH_RESPONSE.accessToken)

    act(() => fakeSocket.serverConnects())

    await waitFor(() => expect(counters.data).toBe(2))

    expect(useToastStore.getState().message).toBeNull()
    expect(onSessionEnded).not.toHaveBeenCalled()
  })

  test('ends the session with a toast when the refresh fails after the server closed the socket', async () => {
    signIn('old-token')
    renderConnection()

    act(() => fakeSocket.serverDisconnects('io server disconnect'))

    await waitFor(() => expect(useAuthStore.getState().accessToken).toBeNull())

    expect(useToastStore.getState().message).toBe('Сеанс завершено')
    expect(onSessionEnded).toHaveBeenCalledTimes(1)
    expect(fakeSocket.connect).toHaveBeenCalledTimes(1)
  })

  test('refreshes the token once and connects again when the handshake is refused as unauthorized', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    signIn('expired-token')
    renderConnection()

    act(() => fakeSocket.serverRefuses(SOCKET_ERROR_CODE.UNAUTHORIZED))

    await waitFor(() => expect(fakeSocket.connect).toHaveBeenCalledTimes(2))

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
    expect(fakeSocket.readToken()).toBe(AUTH_RESPONSE.accessToken)

    act(() => fakeSocket.serverRefuses(SOCKET_ERROR_CODE.UNAUTHORIZED))

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
  })

  test('does not connect again when the refresh fails: the session is over', async () => {
    signIn('expired-token')
    renderConnection()

    act(() => fakeSocket.serverRefuses(SOCKET_ERROR_CODE.UNAUTHORIZED))

    await waitFor(() => expect(useAuthStore.getState().accessToken).toBeNull())

    expect(fakeSocket.connect).toHaveBeenCalledTimes(1)
    expect(fakeSocket.disconnect).toHaveBeenCalled()
    expect(useToastStore.getState().message).toBe('Сеанс завершено')
    expect(onSessionEnded).toHaveBeenCalledTimes(1)
  })
})
