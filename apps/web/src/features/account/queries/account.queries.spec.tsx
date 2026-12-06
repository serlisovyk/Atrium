import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  useAccountQuery,
  useChangePasswordMutation,
  useUpdateAccountMutation,
} from './account.queries'

describe('useAccountQuery', () => {
  test('is loading until the account answers, then holds the user', async () => {
    stubFetchHandler(() => Response.json({ user: AUTH_RESPONSE.user }))

    const { result } = renderHookWithQuery(() => useAccountQuery())

    expect(result.current).toMatchObject({ user: undefined, isLoading: true })

    await waitFor(() => expect(result.current.user).toEqual(AUTH_RESPONSE.user))

    expect(result.current).toMatchObject({ isLoading: false, isError: false })
  })

  test('reports an error and no user when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() => useAccountQuery())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.user).toBeUndefined()
  })

  test('keeps the account under its key', async () => {
    stubFetchHandler(() => Response.json({ user: AUTH_RESPONSE.user }))

    const { result, queryClient } = renderHookWithQuery(() => useAccountQuery())

    await waitFor(() => expect(result.current.user).toBeDefined())

    expect(queryClient.getQueryData(API_QUERY_KEYS.ACCOUNT)).toEqual({
      user: AUTH_RESPONSE.user,
    })
  })
})

describe('useUpdateAccountMutation', () => {
  test('puts the saved user into the session and the account caches', async () => {
    const saved = { ...AUTH_RESPONSE.user, name: 'Ada Lovelace' }

    stubFetchHandler(() => Response.json({ user: saved }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useUpdateAccountMutation(),
    )

    await act(() => result.current.updateAccount({ name: 'Ada Lovelace' }))

    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(saved)
    expect(queryClient.getQueryData(API_QUERY_KEYS.ACCOUNT)).toEqual({ user: saved })
  })

  test('leaves the caches alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useUpdateAccountMutation(),
    )

    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)

    await act(() =>
      result.current.updateAccount({ name: 'x' }).catch(() => undefined),
    )

    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(
      AUTH_RESPONSE.user,
    )
  })
})

describe('useChangePasswordMutation', () => {
  const request = { currentPassword: 'old password', newPassword: 'new password' }

  test('resolves when the password is changed', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result } = renderHookWithQuery(() => useChangePasswordMutation())

    await expect(act(() => result.current.changePassword(request))).resolves.toBe('')
  })

  test('rejects when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 400 }))

    const { result } = renderHookWithQuery(() => useChangePasswordMutation())

    await expect(act(() => result.current.changePassword(request))).rejects.toThrow()
  })
})
