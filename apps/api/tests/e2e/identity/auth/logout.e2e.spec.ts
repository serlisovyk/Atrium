import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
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
import { ME_PATH, REGISTER_PATH } from '@tests/support/paths/auth'

const SECOND_USER_EMAIL = 'grace@example.com'

let app: INestApplication
let server: App

beforeAll(async () => {
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/auth/logout', () => {
  test('answers 204 without a body and clears the cookie', async () => {
    const token = readRefreshToken(await registerUser(server))

    const response = await logOutWith(server, token)

    const cookie = findRefreshCookie(response)

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(cookie).toMatch(CLEARED_COOKIE_PATTERN)
    expect(cookie).toContain('Path=/api/v1/auth')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
  })

  test('deletes the session, so refresh answers 401 afterwards', async () => {
    const token = readRefreshToken(await registerUser(server))

    await logOutWith(server, token)

    const response = await refreshWith(server, token)

    expect(response.status).toBe(401)
    expect(db.refreshTokens.length).toBe(0)
  })

  test('deletes the whole chain of the session, rotated tokens included', async () => {
    const first = readRefreshToken(await registerUser(server))
    const second = readRefreshToken(await refreshWith(server, first))
    const third = readRefreshToken(await refreshWith(server, second))

    await logOutWith(server, second)

    const withThird = await refreshWith(server, third)

    expect(db.refreshTokens.length).toBe(0)
    expect(withThird.status).toBe(401)
  })

  test('leaves the other sessions of the user and the sessions of others alone', async () => {
    const thisDevice = readRefreshToken(await registerUser(server))
    const otherDevice = readRefreshToken(await logInUser(server))
    const otherUser = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REGISTRATION, email: SECOND_USER_EMAIL })

    await logOutWith(server, thisDevice)

    const withOtherDevice = await refreshWith(server, otherDevice)
    const withOtherUser = await refreshWith(server, readRefreshToken(otherUser))

    expect(withOtherDevice.status).toBe(200)
    expect(withOtherUser.status).toBe(200)
  })

  test.each([
    ['no cookie', undefined],
    ['a garbage token', 'garbage'],
    ['an unknown token', generateToken()],
  ])('answers 204 and clears the cookie with %s', async (_label, token) => {
    await registerUser(server)

    const response = await logOutWith(server, token)

    expect(response.status).toBe(204)
    expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
    expect(db.refreshTokens.length).toBe(1)
  })

  test('answers 204 twice in a row', async () => {
    const token = readRefreshToken(await registerUser(server))

    const first = await logOutWith(server, token)
    const second = await logOutWith(server, token)

    expect(first.status).toBe(204)
    expect(second.status).toBe(204)
  })

  test('needs no access token and leaves the access token itself alone', async () => {
    const response = await registerUser(server)

    await logOutWith(server, readRefreshToken(response))

    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${response.body.accessToken}`)

    expect(me.status).toBe(200)
  })
})
