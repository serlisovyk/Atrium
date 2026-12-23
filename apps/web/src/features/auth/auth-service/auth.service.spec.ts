import { describe, expect, test } from 'vitest'
import { AUTH_RESPONSE } from '../testing'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { authService } from './auth.service'

const CREDENTIALS = { email: 'ada@example.com', password: 'correct horse' }

describe('authService', () => {
  test.each([
    ['login', '/api/v1/auth/login', () => authService.login(CREDENTIALS)],
    [
      'register',
      '/api/v1/auth/register',
      () => authService.register({ ...CREDENTIALS, name: 'Ada' }),
    ],
    ['refresh', '/api/v1/auth/refresh', () => authService.refresh()],
  ])(
    '%s posts to its endpoint and returns the auth response',
    async (_name, path, call) => {
      const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

      await expect(call()).resolves.toEqual(AUTH_RESPONSE)
      expect(countRequests(fetchMock, path)).toBe(1)
      expect(fetchMock.mock.calls[0]?.[0].method).toBe('POST')
    },
  )

  test('login sends the credentials as JSON', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    await authService.login(CREDENTIALS)

    await expect(fetchMock.mock.calls[0]?.[0].json()).resolves.toEqual(CREDENTIALS)
  })

  test('logout accepts an empty 204 answer', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await expect(authService.logout()).resolves.toBe('')
    expect(countRequests(fetchMock, '/api/v1/auth/logout')).toBe(1)
  })

  test('logoutAll posts to the account endpoint and accepts an empty answer', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await expect(authService.logoutAll()).resolves.toBe('')
    expect(countRequests(fetchMock, '/api/v1/account/logout-all')).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('POST')
  })

  test('deleteAccount sends the password with DELETE and accepts a 204', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await authService.deleteAccount({ currentPassword: 'right password' })

    const request = fetchMock.mock.calls[0]?.[0]

    expect(request?.method).toBe('DELETE')
    expect(countRequests(fetchMock, '/api/v1/account')).toBe(1)
    await expect(request?.json()).resolves.toEqual({
      currentPassword: 'right password',
    })
  })

  test('me returns the user and the admin flag of the answer', async () => {
    const answer = { user: AUTH_RESPONSE.user, isServerAdmin: true }

    stubFetchHandler(() => Response.json(answer))

    await expect(authService.me()).resolves.toEqual(answer)
  })

  test('rejects an answer that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ user: AUTH_RESPONSE.user }))

    await expect(authService.login(CREDENTIALS)).rejects.toThrow()
  })

  test('rejects a 401 with the error of the request', async () => {
    stubFetchHandler(() => Response.json({ code: 'UNAUTHORIZED' }, { status: 401 }))

    await expect(authService.login(CREDENTIALS)).rejects.toMatchObject({
      response: { status: 401 },
    })
  })
})
