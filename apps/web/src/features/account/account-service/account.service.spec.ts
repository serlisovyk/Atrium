import { describe, expect, test } from 'vitest'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { accountService } from './account.service'

const ACCOUNT_PATH = '/api/v1/account'

describe('accountService', () => {
  test('getAccount reads the account and returns the user', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ user: AUTH_RESPONSE.user }),
    )

    await expect(accountService.getAccount()).resolves.toEqual({
      user: AUTH_RESPONSE.user,
    })
    expect(countRequests(fetchMock, ACCOUNT_PATH)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('updateAccount patches the given fields as JSON', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ user: { ...AUTH_RESPONSE.user, theme: 'dark' } }),
    )

    const { user } = await accountService.updateAccount({ theme: 'dark' })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(user.theme).toBe('dark')
    expect(request?.method).toBe('PATCH')
    expect(await request?.json()).toEqual({ theme: 'dark' })
  })

  test('changePassword posts both passwords as JSON and expects no body', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await accountService.changePassword({
      currentPassword: 'old password',
      newPassword: 'new password',
    })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(new URL(request?.url ?? '').pathname).toBe('/api/v1/account/password')
    expect(request?.method).toBe('POST')
    expect(await request?.json()).toEqual({
      currentPassword: 'old password',
      newPassword: 'new password',
    })
  })

  test('rejects an answer that fails the schema', async () => {
    stubFetchHandler(() => Response.json({ user: { id: 1 } }))

    await expect(accountService.getAccount()).rejects.toThrow()
  })
})
