import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { accessTokenStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { sessionQueryOptions } from '../../auth-query'
import { useLogoutMutation } from './use-logout-mutation'

afterEach(() => {
  accessTokenStore.set(null)
})

describe('useLogoutMutation', () => {
  test('clears the access token and the user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    accessTokenStore.set('fresh-token')
    queryClient.setQueryData(sessionQueryOptions.queryKey, AUTH_RESPONSE.user)

    await act(() => result.current.mutateAsync())

    expect(accessTokenStore.get()).toBeNull()
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toBeNull()
  })

  test('keeps the session when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    accessTokenStore.set('fresh-token')
    queryClient.setQueryData(sessionQueryOptions.queryKey, AUTH_RESPONSE.user)

    act(() => result.current.mutate())

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })

    expect(accessTokenStore.get()).toBe('fresh-token')
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toEqual(
      AUTH_RESPONSE.user,
    )
  })
})
