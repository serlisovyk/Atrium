import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { i18n, LANGUAGE_STORAGE_KEY } from '@shared/i18n'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useSetLanguage } from './use-set-language'

const ACCOUNT_PATH = '/api/v1/account'

afterEach(() => {
  localStorage.clear()
})

describe('useSetLanguage', () => {
  test('switches the interface and saves only the language on the account', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ user: { ...AUTH_RESPONSE.user, language: 'en' } }),
    )

    useAuthStore.getState().setAccessToken('fresh-token')

    const { result } = renderHookWithQuery(() => useSetLanguage())

    act(() => result.current('en'))

    expect(i18n.language).toBe('en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')

    await waitFor(() => {
      expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1)
    })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('PATCH')
    expect(await request?.json()).toEqual({ language: 'en' })
  })

  test('only switches the interface without a session', () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 401 }))

    const { result } = renderHookWithQuery(() => useSetLanguage())

    act(() => result.current('en'))

    expect(i18n.language).toBe('en')
    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(0)
  })

  test('keeps the chosen language when the save fails', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 500 }))

    useAuthStore.getState().setAccessToken('fresh-token')

    const { result } = renderHookWithQuery(() => useSetLanguage())

    act(() => result.current('en'))

    await waitFor(() => {
      expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1)
    })

    expect(i18n.language).toBe('en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
  })
})
