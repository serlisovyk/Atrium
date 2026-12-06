import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { passwordResetService } from './password-reset.service'

const EXPIRES_AT = '2026-12-07T10:00:00.000Z'

describe('passwordResetService', () => {
  test('check reads the link and returns when it expires', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ expiresAt: EXPIRES_AT }),
    )

    await expect(passwordResetService.check('a-token')).resolves.toEqual({
      expiresAt: EXPIRES_AT,
    })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(new URL(request?.url ?? '').pathname).toBe(
      '/api/v1/password-reset/a-token',
    )
    expect(request?.method).toBe('GET')
  })

  test('reset posts only the password as JSON and expects no body', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await passwordResetService.reset('a-token', { password: 'new password' })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(new URL(request?.url ?? '').pathname).toBe(
      '/api/v1/password-reset/a-token',
    )
    expect(request?.method).toBe('POST')
    expect(await request?.json()).toEqual({ password: 'new password' })
  })

  test('encodes a token that is not path safe', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ expiresAt: EXPIRES_AT }),
    )

    await passwordResetService.check('a/b?c')

    const request = fetchMock.mock.calls[0]?.[0]

    expect(new URL(request?.url ?? '').pathname).toBe(
      '/api/v1/password-reset/a%2Fb%3Fc',
    )
  })

  test('rejects an answer that fails the schema', async () => {
    stubFetchHandler(() => Response.json({ expiresAt: 5 }))

    await expect(passwordResetService.check('a-token')).rejects.toThrow()
  })
})
