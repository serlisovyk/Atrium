import { QueryClient } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { useThemeStore } from '@features/preferences'
import { API_QUERY_KEYS } from '@shared/config'
import { getDraftKey } from '@shared/drafts'
import { hideFirstSteps, readFirstStepsHidden } from '@shared/first-steps'
import { i18n } from '@shared/i18n'
import { readCommandUsage, recordCommandUse } from '@shared/command-usage'
import { readRecentTasks, recordRecentTask } from '@shared/recent-tasks'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '../testing'
import { countRequests } from '@shared/testing/count-requests'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  sessionQueryOptions,
  useLoginMutation,
  useLogoutAllMutation,
  useLogoutMutation,
  useRegisterMutation,
  useServerAdminQuery,
  useSessionQuery,
} from './auth.queries'

const LOGIN_REQUEST = { email: 'ada@example.com', password: 'correct horse' }

const REGISTER_REQUEST = { ...LOGIN_REQUEST, name: 'Ada' }

afterEach(() => {
  useAuthStore.getState().clear()
  localStorage.clear()
  useThemeStore.setState({ theme: 'system' })
  document.documentElement.removeAttribute('data-theme')
})

describe('sessionQueryOptions', () => {
  test('is keyed by the session key', () => {
    expect(sessionQueryOptions.queryKey).toBe(API_QUERY_KEYS.SESSION)
  })

  test('resolves to the user when the refresh succeeds', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const user = await new QueryClient().query(sessionQueryOptions)

    expect(user).toEqual(AUTH_RESPONSE.user)
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
  })

  test('applies the language and the theme of the restored account', async () => {
    stubFetchHandler(() =>
      Response.json({
        ...AUTH_RESPONSE,
        user: { ...AUTH_RESPONSE.user, language: 'en', theme: 'dark' },
      }),
    )

    await new QueryClient().query(sessionQueryOptions)

    expect(i18n.language).toBe('en')
    expect(useThemeStore.getState().theme).toBe('dark')
  })

  test('keeps the browser choice when the refresh fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 401 }))
    useThemeStore.setState({ theme: 'light' })

    await new QueryClient().query(sessionQueryOptions)

    expect(i18n.language).toBe('uk')
    expect(useThemeStore.getState().theme).toBe('light')
  })

  test('resolves to null when the refresh fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 401 }))

    const user = await new QueryClient().query(sessionQueryOptions)

    expect(user).toBeNull()
  })

  test('resolves to null when the answer fails its schema', async () => {
    stubFetchHandler(() => Response.json({ accessToken: 'fresh-token' }))

    const user = await new QueryClient().query(sessionQueryOptions)

    expect(user).toBeNull()
  })
})

describe('useSessionQuery', () => {
  test('is loading until the refresh answers, then holds the user', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result } = renderHookWithQuery(() => useSessionQuery())

    expect(result.current).toEqual({ user: null, isPending: true })

    await waitFor(() => {
      expect(result.current).toEqual({ user: AUTH_RESPONSE.user, isPending: false })
    })
  })

  test('holds null, not an error, when the refresh fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 401 }))

    const { result } = renderHookWithQuery(() => useSessionQuery())

    await waitFor(() => {
      expect(result.current).toEqual({ user: null, isPending: false })
    })
  })

  test('holds null as soon as the access token is cleared', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result } = renderHookWithQuery(() => useSessionQuery())

    await waitFor(() => expect(result.current.user).toEqual(AUTH_RESPONSE.user))

    act(() => useAuthStore.getState().clear())

    expect(result.current).toEqual({ user: null, isPending: false })
  })
})

describe('useServerAdminQuery', () => {
  const ME_PATH = '/api/v1/auth/me'

  beforeEach(() => useAuthStore.getState().setAccessToken('fresh-token'))

  test('holds false until me answers, then the flag of the answer', async () => {
    stubFetchHandler(() =>
      Response.json({ user: AUTH_RESPONSE.user, isServerAdmin: true }),
    )

    const { result, queryClient } = renderHookWithQuery(() => useServerAdminQuery())

    expect(result.current).toEqual({ isServerAdmin: false, isPending: true })

    await waitFor(() => expect(result.current.isServerAdmin).toBe(true))

    expect(queryClient.getQueryData(API_QUERY_KEYS.ME)).toBe(true)
  })

  test('holds false for an account that is not the admin', async () => {
    stubFetchHandler(() =>
      Response.json({ user: AUTH_RESPONSE.user, isServerAdmin: false }),
    )

    const { result } = renderHookWithQuery(() => useServerAdminQuery())

    await waitFor(() => expect(result.current.isPending).toBe(false))

    expect(result.current.isServerAdmin).toBe(false)
  })

  test('holds false when me fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() => useServerAdminQuery())

    await waitFor(() => expect(result.current.isPending).toBe(false))

    expect(result.current.isServerAdmin).toBe(false)
  })

  test('asks me once for as many readers', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ user: AUTH_RESPONSE.user, isServerAdmin: true }),
    )

    const { result } = renderHookWithQuery(() => {
      useServerAdminQuery()

      return useServerAdminQuery()
    })

    await waitFor(() => expect(result.current.isServerAdmin).toBe(true))

    expect(countRequests(fetchMock, ME_PATH)).toBe(1)
  })
})

describe('useLoginMutation', () => {
  test('keeps the access token and puts the user into the session', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result, queryClient } = renderHookWithQuery(() => useLoginMutation())

    await act(() => result.current.login(LOGIN_REQUEST))

    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(
      AUTH_RESPONSE.user,
    )
  })

  test('applies the language and the theme of the account', async () => {
    stubFetchHandler(() =>
      Response.json({
        ...AUTH_RESPONSE,
        user: { ...AUTH_RESPONSE.user, language: 'en', theme: 'dark' },
      }),
    )

    const { result } = renderHookWithQuery(() => useLoginMutation())

    await act(() => result.current.login(LOGIN_REQUEST))

    expect(i18n.language).toBe('en')
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  test('rejects and leaves the session alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({ code: 'UNAUTHORIZED' }, { status: 401 }))

    const { result, queryClient } = renderHookWithQuery(() => useLoginMutation())

    await expect(act(() => result.current.login(LOGIN_REQUEST))).rejects.toThrow()

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toBeUndefined()
    expect(useThemeStore.getState().theme).toBe('system')
  })
})

describe('useRegisterMutation', () => {
  test('keeps the access token and puts the user into the session', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result, queryClient } = renderHookWithQuery(() => useRegisterMutation())

    await act(() => result.current.register(REGISTER_REQUEST))

    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(
      AUTH_RESPONSE.user,
    )
  })

  test('rejects and leaves the session alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({ code: 'CONFLICT' }, { status: 409 }))

    const { result, queryClient } = renderHookWithQuery(() => useRegisterMutation())

    await expect(
      act(() => result.current.register(REGISTER_REQUEST)),
    ).rejects.toThrow()

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toBeUndefined()
  })
})

const DRAFT_KEY = getDraftKey('user-1', 'task-1.comment')

const OTHER_DRAFT_KEY = getDraftKey('user-2', 'task-2.description')

describe('useLogoutMutation', () => {
  test('clears the access token and the user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    useAuthStore.getState().setAccessToken('fresh-token')
    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)

    act(() => result.current.logout())

    await waitFor(() => expect(useAuthStore.getState().accessToken).toBeNull())

    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toBeNull()
  })

  test('removes the drafts of every user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result } = renderHookWithQuery(() => useLogoutMutation())

    localStorage.setItem(DRAFT_KEY, 'Hello')
    localStorage.setItem(OTHER_DRAFT_KEY, 'Hi')

    act(() => result.current.logout())

    await waitFor(() => expect(localStorage.getItem(DRAFT_KEY)).toBeNull())

    expect(localStorage.getItem(OTHER_DRAFT_KEY)).toBeNull()
  })

  test('removes the recent tasks of every user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result } = renderHookWithQuery(() => useLogoutMutation())

    const task = {
      workspaceSlug: 'ada-lab',
      projectKey: 'WEB',
      number: 1,
      title: 'A',
    }

    recordRecentTask('user-1', task)
    recordRecentTask('user-2', task)

    act(() => result.current.logout())

    await waitFor(() => expect(readRecentTasks('user-1')).toEqual([]))

    expect(readRecentTasks('user-2')).toEqual([])
  })

  test('removes the command counts of every user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result } = renderHookWithQuery(() => useLogoutMutation())

    recordCommandUse('user-1', 'theme')
    recordCommandUse('user-2', 'theme')

    act(() => result.current.logout())

    await waitFor(() => expect(readCommandUsage('user-1')).toEqual({}))

    expect(readCommandUsage('user-2')).toEqual({})
  })

  test('removes the first-steps flags of every user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result } = renderHookWithQuery(() => useLogoutMutation())

    hideFirstSteps('user-1', 'workspace-1')
    hideFirstSteps('user-2', 'workspace-2')

    act(() => result.current.logout())

    await waitFor(() =>
      expect(readFirstStepsHidden('user-1', 'workspace-1')).toBe(false),
    )

    expect(readFirstStepsHidden('user-2', 'workspace-2')).toBe(false)
  })

  test('removes every other cached query', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)
    queryClient.setQueryData(['tasks'], ['a task'])

    act(() => result.current.logout())

    await waitFor(() => expect(queryClient.getQueryData(['tasks'])).toBeUndefined())

    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toBeNull()
  })

  test('runs the onSuccess of the call once the session is closed', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)

    let sessionInOnSuccess: unknown = undefined

    const onSuccess = () => {
      sessionInOnSuccess = queryClient.getQueryData(API_QUERY_KEYS.SESSION)
    }

    act(() => result.current.logout(undefined, { onSuccess }))

    await waitFor(() => expect(sessionInOnSuccess).toBeNull())
  })

  test('keeps the session and reports the error when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutMutation())

    useAuthStore.getState().setAccessToken('fresh-token')
    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)

    act(() => result.current.logout())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(
      AUTH_RESPONSE.user,
    )
  })
})

describe('useLogoutAllMutation', () => {
  test('removes the drafts of every user', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result } = renderHookWithQuery(() => useLogoutAllMutation())

    localStorage.setItem(DRAFT_KEY, 'Hello')

    act(() => result.current.logoutAll())

    await waitFor(() => expect(localStorage.getItem(DRAFT_KEY)).toBeNull())
  })

  test('calls the endpoint, then clears the token and every cached query', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutAllMutation())

    useAuthStore.getState().setAccessToken('fresh-token')
    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)
    queryClient.setQueryData(['tasks'], ['a task'])

    act(() => result.current.logoutAll())

    await waitFor(() => expect(useAuthStore.getState().accessToken).toBeNull())

    expect(countRequests(fetchMock, '/api/v1/account/logout-all')).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('POST')
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toBeNull()
    expect(queryClient.getQueryData(['tasks'])).toBeUndefined()
  })

  test('keeps the session and reports the error when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() => useLogoutAllMutation())

    useAuthStore.getState().setAccessToken('fresh-token')
    queryClient.setQueryData(API_QUERY_KEYS.SESSION, AUTH_RESPONSE.user)

    act(() => result.current.logoutAll())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(API_QUERY_KEYS.SESSION)).toEqual(
      AUTH_RESPONSE.user,
    )
  })
})
