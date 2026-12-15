import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { countRequests } from '@shared/testing/count-requests'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ACCESSIBILITY_STORAGE_KEY, DEFAULT_ACCESSIBILITY } from '../../constants'
import { useAccessibilityStore } from '../../accessibility-store'
import { useResetAccessibility } from './use-reset-accessibility'

const ACCOUNT_PATH = '/api/v1/account'

const CHOSEN = {
  textSize: 'xlarge',
  highContrast: true,
  underlineLinks: true,
  reduceMotion: true,
} as const

afterEach(() => {
  localStorage.clear()
  useAccessibilityStore.setState(DEFAULT_ACCESSIBILITY)
  document.documentElement.removeAttribute('style')
})

describe('useResetAccessibility', () => {
  test('puts the defaults back, clears the browser key and saves the defaults on the account', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ user: AUTH_RESPONSE.user }),
    )

    useAuthStore.getState().setAccessToken('fresh-token')
    useAccessibilityStore.getState().setAccessibility(CHOSEN)

    const { result } = renderHookWithQuery(() => useResetAccessibility())

    act(() => result.current())

    expect(useAccessibilityStore.getState()).toMatchObject(DEFAULT_ACCESSIBILITY)
    expect(document.documentElement).not.toHaveAttribute('data-contrast')
    expect(localStorage.getItem(ACCESSIBILITY_STORAGE_KEY)).toBeNull()

    await waitFor(() => expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1))

    expect(await fetchMock.mock.calls[0]?.[0]?.json()).toEqual(DEFAULT_ACCESSIBILITY)
  })

  test('only resets the browser without a session', () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ user: AUTH_RESPONSE.user }),
    )

    useAccessibilityStore.getState().setAccessibility(CHOSEN)

    const { result } = renderHookWithQuery(() => useResetAccessibility())

    act(() => result.current())

    expect(useAccessibilityStore.getState()).toMatchObject(DEFAULT_ACCESSIBILITY)
    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(0)
  })
})
