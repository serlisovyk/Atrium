import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { DEFAULT_THEME } from '../../constants'
import { useThemeStore } from '../../theme-store'
import { useSetTheme } from './use-set-theme'

const ACCOUNT_PATH = '/api/v1/account'

function stubAccount(status = 200) {
  return stubFetchHandler(() =>
    status === 200
      ? Response.json({ user: { ...AUTH_RESPONSE.user, theme: 'dark' } })
      : Response.json({}, { status }),
  )
}

afterEach(() => {
  localStorage.clear()
  useThemeStore.setState({ theme: DEFAULT_THEME })
  document.documentElement.removeAttribute('data-theme')
})

describe('useSetTheme', () => {
  test('applies the theme and saves only the theme on the account', async () => {
    const fetchMock = stubAccount()

    useAuthStore.getState().setAccessToken('fresh-token')

    const { result } = renderHookWithQuery(() => useSetTheme())

    act(() => result.current('dark'))

    expect(useThemeStore.getState().theme).toBe('dark')

    await waitFor(() => {
      expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1)
    })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('PATCH')
    expect(await request?.json()).toEqual({ theme: 'dark' })
  })

  test('only applies the theme without a session', () => {
    const fetchMock = stubAccount()

    const { result } = renderHookWithQuery(() => useSetTheme())

    act(() => result.current('dark'))

    expect(useThemeStore.getState().theme).toBe('dark')
    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(0)
  })

  test('keeps the chosen theme when the save fails', async () => {
    const fetchMock = stubAccount(500)

    useAuthStore.getState().setAccessToken('fresh-token')

    const { result } = renderHookWithQuery(() => useSetTheme())

    act(() => result.current('dark'))

    await waitFor(() => {
      expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1)
    })

    expect(useThemeStore.getState().theme).toBe('dark')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  })
})
