import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { sessionQueryOptions } from '../../auth-query'
import { useLogoutMutation } from './use-logout-mutation'

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('useLogoutMutation', () => {
  test('clears the access token and the user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    useAuthStore.getState().setAccessToken('fresh-token')
    queryClient.setQueryData(sessionQueryOptions.queryKey, AUTH_RESPONSE.user)

    await act(() => result.current.mutateAsync())

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toBeNull()
  })

  test('removes every other cached query', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    queryClient.setQueryData(sessionQueryOptions.queryKey, AUTH_RESPONSE.user)
    queryClient.setQueryData(['tasks'], ['a task'])

    await act(() => result.current.mutateAsync())

    expect(queryClient.getQueryData(['tasks'])).toBeUndefined()
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toBeNull()
  })

  test('keeps the session when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    useAuthStore.getState().setAccessToken('fresh-token')
    queryClient.setQueryData(sessionQueryOptions.queryKey, AUTH_RESPONSE.user)

    act(() => result.current.mutate())

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })

    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toEqual(
      AUTH_RESPONSE.user,
    )
  })
})
