import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useThemeStore } from '@features/preferences'
import { useAuthStore } from '@shared/api'
import { i18n } from '@shared/i18n'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { sessionQueryOptions } from '../../auth-query'
import { useLoginMutation } from './use-login-mutation'

const REQUEST = { email: 'ada@example.com', password: 'correct horse' }

afterEach(() => {
  useAuthStore.getState().clear()
  localStorage.clear()
  useThemeStore.setState({ theme: 'system' })
  document.documentElement.removeAttribute('data-theme')
})

describe('useLoginMutation', () => {
  test('keeps the access token and puts the user into the session', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const { result, queryClient } = renderHookWithQuery(() => useLoginMutation())

    await act(() => result.current.mutateAsync(REQUEST))

    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toEqual(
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

    await act(() => result.current.mutateAsync(REQUEST))

    expect(i18n.language).toBe('en')
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })

  test('leaves the session alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({ code: 'UNAUTHORIZED' }, { status: 401 }))

    const { result, queryClient } = renderHookWithQuery(() => useLoginMutation())

    act(() => result.current.mutate(REQUEST))

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })

    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(queryClient.getQueryData(sessionQueryOptions.queryKey)).toBeUndefined()
    expect(useThemeStore.getState().theme).toBe('system')
  })
})
