import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { countRequests } from '@shared/testing/count-requests'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { DEFAULT_ACCESSIBILITY } from '../../constants'
import { useAccessibilityStore } from '../../accessibility-store'
import { useSetAccessibility } from './use-set-accessibility'

const ACCOUNT_PATH = '/api/v1/account'

function stubAccount(status = 200) {
  return stubFetchHandler(() =>
    status === 200
      ? Response.json({ user: { ...AUTH_RESPONSE.user, textSize: 'large' } })
      : Response.json({}, { status }),
  )
}

afterEach(() => {
  localStorage.clear()
  useAccessibilityStore.setState(DEFAULT_ACCESSIBILITY)
  document.documentElement.removeAttribute('style')
})

describe('useSetAccessibility', () => {
  test('applies the change and saves only the changed fields on the account', async () => {
    const fetchMock = stubAccount()

    useAuthStore.getState().setAccessToken('fresh-token')

    const { result } = renderHookWithQuery(() => useSetAccessibility())

    act(() => result.current({ textSize: 'large' }))

    expect(useAccessibilityStore.getState().textSize).toBe('large')
    expect(document.documentElement.style.fontSize).toBe('112%')

    await waitFor(() => expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1))

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('PATCH')
    expect(await request?.json()).toEqual({ textSize: 'large' })
  })

  test('only applies the change without a session', () => {
    const fetchMock = stubAccount()

    const { result } = renderHookWithQuery(() => useSetAccessibility())

    act(() => result.current({ highContrast: true }))

    expect(useAccessibilityStore.getState().highContrast).toBe(true)
    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(0)
  })

  test('keeps the choice when the save fails', async () => {
    const fetchMock = stubAccount(500)

    useAuthStore.getState().setAccessToken('fresh-token')

    const { result } = renderHookWithQuery(() => useSetAccessibility())

    act(() => result.current({ underlineLinks: true }))

    await waitFor(() => expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1))

    expect(useAccessibilityStore.getState().underlineLinks).toBe(true)
    expect(document.documentElement).toHaveAttribute('data-links', 'underline')
  })
})
