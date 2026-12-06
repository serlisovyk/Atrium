import { act } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { SESSION_QUERY_KEY } from '@shared/session'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { accountQueryOptions } from '../../account-query'
import { useUpdateAccountMutation } from './use-update-account-mutation'

describe('useUpdateAccountMutation', () => {
  test('puts the saved user into the session and the account caches', async () => {
    const saved = { ...AUTH_RESPONSE.user, name: 'Ada Lovelace' }

    stubFetchHandler(() => Response.json({ user: saved }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useUpdateAccountMutation(),
    )

    await act(() => result.current.mutateAsync({ name: 'Ada Lovelace' }))

    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toEqual(saved)
    expect(queryClient.getQueryData(accountQueryOptions.queryKey)).toEqual({
      user: saved,
    })
  })

  test('leaves the caches alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useUpdateAccountMutation(),
    )

    queryClient.setQueryData(SESSION_QUERY_KEY, AUTH_RESPONSE.user)

    await act(() => result.current.mutateAsync({ name: 'x' }).catch(() => undefined))

    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toEqual(AUTH_RESPONSE.user)
  })
})
