import type { QueryClient } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  useAccountQuery,
  useChangePasswordMutation,
  useRemoveAvatarMutation,
  useSetAvatarMutation,
  useUpdateAccountMutation,
} from './account.queries'

const PICTURE_URL = 'http://storage.test/atrium/accounts/ada/me.webp'

const FILE_ID = '0195d6c0-0000-7000-8000-000000000001'

const PEOPLE_KEYS = [
  API_QUERY_KEYS.members('ada-lab'),
  API_QUERY_KEYS.projectTasks('ada-lab', 'WEB'),
  API_QUERY_KEYS.adminUsers(undefined, 1),
  API_QUERY_KEYS.accountAudit({ page: 1 }),
]

function seedCaches(queryClient: QueryClient) {
  queryClient.setQueryData(API_QUERY_KEYS.SESSION, {
    ...AUTH_RESPONSE.user,
    avatarUrl: PICTURE_URL,
  })
  queryClient.setQueryData(API_QUERY_KEYS.ACCOUNT, {
    user: { ...AUTH_RESPONSE.user, avatarUrl: PICTURE_URL },
  })
  PEOPLE_KEYS.forEach((key) => queryClient.setQueryData(key, []))
}

function expectPeopleStale(queryClient: QueryClient) {
  for (const key of PEOPLE_KEYS) {
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  }
}

describe('useSetAvatarMutation', () => {
  test('puts the user into the caches and makes the lists of people stale', async () => {
    const saved = { ...AUTH_RESPONSE.user, avatarUrl: PICTURE_URL }

    stubFetchHandler(() => Response.json({ user: saved }))

    const { result, queryClient } = renderHookWithQuery(() => useSetAvatarMutation())
    seedCaches(queryClient)

    act(() => result.current.setAvatar(FILE_ID))

    await waitFor(() =>
      expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(saved),
    )
    expect(queryClient.getQueryData(API_QUERY_KEYS.ACCOUNT)).toEqual({
      user: saved,
    })
    expectPeopleStale(queryClient)
  })
})

describe('useRemoveAvatarMutation', () => {
  test('drops the picture from the caches and makes the lists stale', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useRemoveAvatarMutation(),
    )
    seedCaches(queryClient)

    act(() => result.current.removeAvatar())

    await waitFor(() =>
      expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(
        AUTH_RESPONSE.user,
      ),
    )
    expect(queryClient.getQueryData(API_QUERY_KEYS.ACCOUNT)).toEqual({
      user: AUTH_RESPONSE.user,
    })
    expectPeopleStale(queryClient)
  })

  test('keeps a session that was never read empty', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useRemoveAvatarMutation(),
    )

    act(() => result.current.removeAvatar())

    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toBeUndefined()
  })
})

describe('useAccountQuery', () => {
  test('is loading until the account answers, then holds the user', async () => {
    stubFetchHandler(() => Response.json({ user: AUTH_RESPONSE.user }))

    const { result } = renderHookWithQuery(() => useAccountQuery())

    expect(result.current).toMatchObject({ user: undefined, isPending: true })

    await waitFor(() => expect(result.current.user).toEqual(AUTH_RESPONSE.user))

    expect(result.current).toMatchObject({ isPending: false, isError: false })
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
