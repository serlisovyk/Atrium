import type { INestApplication } from '@nestjs/common'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { generateToken } from '@shared/utils'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  CLEARED_COOKIE_PATTERN,
  findRefreshCookie,
  logInUser,
  logOutWith,
  readRefreshToken,
  refreshWith,
  REGISTRATION,
  registerUser,
} from '@tests/support/http/auth'

const SECOND_USER_EMAIL = 'grace@example.com'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/auth/logout', () => {
  test('answers 204 without a body and clears the cookie', async () => {
    const token = readRefreshToken(await registerUser(api))

    const response = await logOutWith(api, token)

    const cookie = findRefreshCookie(response)

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(cookie).toMatch(CLEARED_COOKIE_PATTERN)
    expect(cookie).toContain('Path=/api/v1/auth')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
  })

  test('deletes the session, so refresh answers 401 afterwards', async () => {
    const token = readRefreshToken(await registerUser(api))

    await logOutWith(api, token)

    const response = await refreshWith(api, token)

    expect(response.status).toBe(401)
    expect(db.refreshTokens.length).toBe(0)
  })

  test('deletes the whole chain of the session, rotated tokens included', async () => {
    const first = readRefreshToken(await registerUser(api))
    const second = readRefreshToken(await refreshWith(api, first))
    const third = readRefreshToken(await refreshWith(api, second))

    await logOutWith(api, second)

    const withThird = await refreshWith(api, third)

    expect(db.refreshTokens.length).toBe(0)
    expect(withThird.status).toBe(401)
  })

  test('leaves the other sessions of the user and the sessions of others alone', async () => {
    const thisDevice = readRefreshToken(await registerUser(api))
    const otherDevice = readRefreshToken(await logInUser(api))
    const otherUser = await api.anonymous.post(API_ROUTES.auth.register, {
      ...REGISTRATION,
      email: SECOND_USER_EMAIL,
    })

    await logOutWith(api, thisDevice)

    const withOtherDevice = await refreshWith(api, otherDevice)
    const withOtherUser = await refreshWith(api, readRefreshToken(otherUser))

    expect(withOtherDevice.status).toBe(200)
    expect(withOtherUser.status).toBe(200)
  })

  test.each([
    ['no cookie', undefined],
    ['a garbage token', 'garbage'],
    ['an unknown token', generateToken()],
  ])('answers 204 and clears the cookie with %s', async (_label, token) => {
    await registerUser(api)

    const response = await logOutWith(api, token)

    expect(response.status).toBe(204)
    expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
    expect(db.refreshTokens.length).toBe(1)
  })

  test('answers 204 twice in a row', async () => {
    const token = readRefreshToken(await registerUser(api))

    const first = await logOutWith(api, token)
    const second = await logOutWith(api, token)

    expect(first.status).toBe(204)
    expect(second.status).toBe(204)
  })

  test('needs no access token and leaves the access token itself alone', async () => {
    const response = await registerUser(api)

    await logOutWith(api, readRefreshToken(response))

    const me = await api.withToken(response.body.accessToken).get(API_ROUTES.auth.me)

    expect(me.status).toBe(200)
  })
})
