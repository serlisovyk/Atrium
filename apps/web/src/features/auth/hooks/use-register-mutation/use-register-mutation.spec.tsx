import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { sessionQueryOptions } from '../../auth-query'
import { useRegisterMutation } from './use-register-mutation'

const REQUEST = { email: 'ada@example.com', password: 'correct horse', name: 'Ada' }

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('useRegisterMutation', () => {
  test('keeps the access token and puts the user into the session', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result, queryClient } = renderHookWithQuery(() => useRegisterMutation())

    await act(() => result.current.mutateAsync(REQUEST))

    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toEqual(
      AUTH_RESPONSE.user,
    )
  })

  test('leaves the session alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({ code: 'CONFLICT' }, { status: 409 }))

    const { result, queryClient } = renderHookWithQuery(() => useRegisterMutation())

    act(() => result.current.mutate(REQUEST))

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toBeUndefined()
  })
})
