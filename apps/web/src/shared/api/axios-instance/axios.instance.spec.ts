import { afterEach, describe, expect, test } from 'vitest'
import { TAB_ID_HEADER } from '@atrium/shared'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { TAB_ID } from '../constants'
import { API } from './axios.instance'

const REFRESH_PATH = '/api/v1/auth/refresh'

function unauthorizedResponse(code = 'UNAUTHORIZED') {
  return Response.json({ error: { code, message: 'Rejected' } }, { status: 401 })
}

function stubExpiredToken(refreshResponse: () => Response) {
  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)

    if (pathname === REFRESH_PATH) return refreshResponse()

    const isFresh = request.headers.get('Authorization') === 'Bearer fresh-token'

    return isFresh ? Response.json({ pathname }) : unauthorizedResponse()
  })
}

afterEach(() => useAuthStore.getState().clear())

describe('API', () => {
  test('sends the access token as a Bearer header', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}))

    useAuthStore.getState().setAccessToken('token-1')
    await API.get('/item')

    expect(fetchMock.mock.calls[0]?.[0].headers.get('Authorization')).toBe(
      'Bearer token-1',
    )
  })

  test('sends the id of the tab in the tab header', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}))

    await API.get('/item')

    expect(fetchMock.mock.calls[0]?.[0].headers.get(TAB_ID_HEADER)).toBe(TAB_ID)
  })

  test('sends no Authorization header without a token', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}))

    await API.get('/item')

    expect(fetchMock.mock.calls[0]?.[0].headers.has('Authorization')).toBe(false)
  })

  test('refreshes once for three parallel 401s and repeats each request', async () => {
    const fetchMock = stubExpiredToken(() => Response.json(AUTH_RESPONSE))

    useAuthStore.getState().setAccessToken('expired-token')

    const answers = await Promise.all([
      API.get<unknown>('/a'),
      API.get<unknown>('/b'),
      API.get<unknown>('/c'),
    ])

    expect(answers.map(({ data }) => data)).toEqual([
      { pathname: '/api/v1/a' },
      { pathname: '/api/v1/b' },
      { pathname: '/api/v1/c' },
    ])
    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
    expect(countRequests(fetchMock, '/api/v1/a')).toBe(2)
    expect(countRequests(fetchMock, '/api/v1/b')).toBe(2)
    expect(countRequests(fetchMock, '/api/v1/c')).toBe(2)
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
  })

  test('rejects every waiting request with its 401 when the refresh fails', async () => {
    const fetchMock = stubExpiredToken(() => unauthorizedResponse())

    useAuthStore.getState().setAccessToken('expired-token')

    const results = await Promise.allSettled([API.get('/a'), API.get('/b')])

    expect(results).toMatchObject([
      {
        status: 'rejected',
        reason: { config: { url: '/a' }, response: { status: 401 } },
      },
      {
        status: 'rejected',
        reason: { config: { url: '/b' }, response: { status: 401 } },
      },
    ])
    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  test('repeats a request with its JSON body', async () => {
    const fetchMock = stubExpiredToken(() => Response.json(AUTH_RESPONSE))

    useAuthStore.getState().setAccessToken('expired-token')

    await API.post('/a', { name: 'Ada' })

    const repeated = fetchMock.mock.calls.at(-1)?.[0]

    expect(repeated?.headers.get('Content-Type')).toBe('application/json')
    await expect(repeated?.json()).resolves.toEqual({ name: 'Ada' })
  })

  test('does not refresh again when the repeated request gets a 401', async () => {
    const fetchMock = stubFetchHandler((request) => {
      const { pathname } = new URL(request.url)

      return pathname === REFRESH_PATH
        ? Response.json(AUTH_RESPONSE)
        : unauthorizedResponse()
    })

    useAuthStore.getState().setAccessToken('expired-token')

    await expect(API.get('/a')).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  test('does not refresh a request that carried no token', async () => {
    const fetchMock = stubExpiredToken(() => Response.json(AUTH_RESPONSE))

    await expect(API.post('/auth/login')).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('repeats a late 401 with the new token and no second refresh', async () => {
    let isFirstAnswer = true
    const fetchMock = stubFetchHandler((request) => {
      if (!isFirstAnswer) {
        return Response.json({ authorization: request.headers.get('Authorization') })
      }

      isFirstAnswer = false
      useAuthStore.getState().setAccessToken('fresh-token')

      return unauthorizedResponse()
    })

    useAuthStore.getState().setAccessToken('expired-token')

    const { data } = await API.get<unknown>('/a')

    expect(data).toEqual({ authorization: 'Bearer fresh-token' })
    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  test('passes on an error that is not a 401', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}, { status: 500 }))

    useAuthStore.getState().setAccessToken('token-1')

    await expect(API.get('/a')).rejects.toMatchObject({
      response: { status: 500 },
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('does not refresh a 401 that does not reject the token', async () => {
    const fetchMock = stubFetchHandler((request) => {
      const { pathname } = new URL(request.url)

      return pathname === REFRESH_PATH
        ? Response.json(AUTH_RESPONSE)
        : unauthorizedResponse('INVALID_CREDENTIALS')
    })

    useAuthStore.getState().setAccessToken('token-1')

    await expect(
      API.post('/auth/login', { password: 'wrong' }),
    ).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(useAuthStore.getState().accessToken).toBe('token-1')
  })

  test('does not repeat a late 401 once the session is gone', async () => {
    const fetchMock = stubFetchHandler(() => {
      useAuthStore.getState().clear()

      return unauthorizedResponse()
    })

    useAuthStore.getState().setAccessToken('expired-token')

    await expect(API.get('/a')).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(countRequests(fetchMock, REFRESH_PATH)).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
