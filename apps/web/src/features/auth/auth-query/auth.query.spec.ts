import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, test } from 'vitest'
import { useThemeStore } from '@features/preferences'
import { i18n } from '@shared/i18n'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { sessionQueryOptions } from './auth.query'

afterEach(() => {
  useAuthStore.getState().clear()
  localStorage.clear()
  useThemeStore.setState({ theme: 'system' })
  document.documentElement.removeAttribute('data-theme')
})

describe('sessionQueryOptions', () => {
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
