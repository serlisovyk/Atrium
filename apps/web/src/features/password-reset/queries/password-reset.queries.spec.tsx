import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  useResetLinkQuery,
  useResetPasswordMutation,
} from './password-reset.queries'

const EXPIRES_AT = '2026-12-07T10:00:00.000Z'

const RESET_PATH = '/api/v1/password-reset/a-token'

function renderLinkAndReset() {
  return renderHookWithQuery(() => ({
    link: useResetLinkQuery('a-token'),
    reset: useResetPasswordMutation('a-token'),
  }))
}

describe('useResetLinkQuery', () => {
  test('is loading until the link answers, then neither invalid nor failed', async () => {
    stubFetchHandler(() => Response.json({ expiresAt: EXPIRES_AT }))

    const { result } = renderHookWithQuery(() => useResetLinkQuery('a-token'))

    expect(result.current).toMatchObject({ isLoading: true, isInvalid: false })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current).toMatchObject({ isInvalid: false, isError: false })
  })

  test('calls a 404 an invalid link, not a failure', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    const { result } = renderHookWithQuery(() => useResetLinkQuery('a-token'))

    await waitFor(() => expect(result.current.isInvalid).toBe(true))

    expect(result.current.isError).toBe(false)
  })

  test('calls any other failure an error, not an invalid link', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    const { result } = renderHookWithQuery(() => useResetLinkQuery('a-token'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.isInvalid).toBe(false)
  })

  test('refetch asks again', async () => {
    const fetchMock = stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    const { result } = renderHookWithQuery(() => useResetLinkQuery('a-token'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    await act(() => result.current.refetch())

    expect(countRequests(fetchMock, RESET_PATH)).toBe(2)
  })

  test('keeps the answer under the key of its token', async () => {
    stubFetchHandler(() => Response.json({ expiresAt: EXPIRES_AT }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useResetLinkQuery('a-token'),
    )

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(
      queryClient.getQueryData(API_QUERY_KEYS.passwordReset('a-token')),
    ).toEqual({
      expiresAt: EXPIRES_AT,
    })
  })
})

describe('useResetPasswordMutation', () => {
  test('sends the password and resolves with no body', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result } = renderHookWithQuery(() => useResetPasswordMutation('a-token'))

    await act(() => result.current.resetPassword({ password: 'new password' }))

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('POST')
    expect(await request?.json()).toEqual({ password: 'new password' })
  })

  test('turns the link invalid when the reset answers 404', async () => {
    let isUsed = false

    stubFetchHandler((request) => {
      if (request.method === 'POST') isUsed = true

      if (isUsed) return errorResponse(404, 'NOT_FOUND')

      return Response.json({ expiresAt: EXPIRES_AT })
    })

    const { result } = renderLinkAndReset()

    await waitFor(() => expect(result.current.link.isLoading).toBe(false))

    await act(async () => {
      await expect(
        result.current.reset.resetPassword({ password: 'new password' }),
      ).rejects.toThrow()
    })

    await waitFor(() => expect(result.current.link.isInvalid).toBe(true))
  })

  test('leaves the link alone when the reset fails any other way', async () => {
    const fetchMock = stubFetchHandler((request) => {
      if (request.method === 'GET') return Response.json({ expiresAt: EXPIRES_AT })

      return errorResponse(400, 'VALIDATION_FAILED', { password: 'TOO_SHORT' })
    })

    const { result } = renderLinkAndReset()

    await waitFor(() => expect(result.current.link.isLoading).toBe(false))

    await act(async () => {
      await expect(
        result.current.reset.resetPassword({ password: 'new password' }),
      ).rejects.toThrow()
    })

    const gets = fetchMock.mock.calls.filter(([request]) => request.method === 'GET')

    expect(gets).toHaveLength(1)
    expect(result.current.link.isInvalid).toBe(false)
  })
})
