import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { sessionQueryOptions } from '../../auth-query'
import { useLogoutAllMutation } from './use-logout-all-mutation'

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('useLogoutAllMutation', () => {
  test('calls the endpoint, then clears the token and every cached query', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutAllMutation())

    useAuthStore.getState().setAccessToken('fresh-token')
    queryClient.setQueryData(sessionQueryOptions.queryKey, AUTH_RESPONSE.user)
    queryClient.setQueryData(['tasks'], ['a task'])

    await act(() => result.current.mutateAsync())

    expect(countRequests(fetchMock, '/api/v1/account/logout-all')).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('POST')
    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toBeNull()
    expect(queryClient.getQueryData(['tasks'])).toBeUndefined()
  })

  test('keeps the session when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutAllMutation())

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
