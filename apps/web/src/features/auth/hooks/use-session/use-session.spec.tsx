import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useSession } from './use-session'

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('useSession', () => {
  test('is pending until the refresh answers, then holds the user', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result } = renderHookWithQuery(() => useSession())

    expect(result.current).toEqual({ user: null, isPending: true })

    await waitFor(() => {
      expect(result.current).toEqual({ user: AUTH_RESPONSE.user, isPending: false })
    })
  })

  test('holds null, not an error, when the refresh fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 401 }))

    const { result } = renderHookWithQuery(() => useSession())

    await waitFor(() => {
      expect(result.current).toEqual({ user: null, isPending: false })
    })
  })

  test('holds null as soon as the access token is cleared', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result } = renderHookWithQuery(() => useSession())

    await waitFor(() => {
      expect(result.current.user).toEqual(AUTH_RESPONSE.user)
    })

    act(() => useAuthStore.getState().clear())

    expect(result.current).toEqual({ user: null, isPending: false })
  })
})
