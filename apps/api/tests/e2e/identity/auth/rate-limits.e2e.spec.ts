import { Logger, type INestApplication } from '@nestjs/common'
import { verify } from 'argon2'
import type * as argon2 from 'argon2'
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
import { authResponseSchema, errorResponseSchema } from '@atrium/shared'
import {
  createTestApp,
  resetFakeFailureLimits,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { ONE_SECOND_MS } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { fakeRedis } from '@tests/support/fakes/fake-redis'
import {
  logInUser,
  logOutWith,
  readRefreshToken,
  refreshWith,
  REGISTRATION,
  registerUser,
  RETRY_AFTER_PATTERN,
} from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'
import { LOGIN_PATH, ME_PATH } from '@tests/support/paths/auth'
import { refreshTokenOf } from '@tests/support/seed/users'

vi.mock('argon2', async (importOriginal) => {
  const { withCheapArgon2 } = await import('@tests/support/fakes/cheap-argon2')
  const actual = withCheapArgon2(await importOriginal<typeof argon2>())

  return { ...actual, verify: vi.fn(actual.verify) }
})

const LOGIN_LIMIT = 5

const LOGIN_WINDOW_MS = 15 * 60 * 1000

const EMAIL_FAILURE_LIMIT = 10

const EMAIL_WINDOW_MS = 60 * 60 * 1000

const REGISTER_LIMIT = 3

const REFRESH_LIMIT = 20

const UNLIMITED_ROUTE_CALLS = 30

let app: INestApplication
let server: App

beforeAll(async () => {
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  resetFakeFailureLimits()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function collectStatuses(count: number, call: () => request.Test) {
  const statuses: number[] = []

  for (let attempt = 0; attempt < count; attempt += 1) {
    const response = await call()

    statuses.push(response.status)
  }

  return statuses
}

describe('the rate limits', () => {
  function logInWithWrongPassword() {
    return request(server)
      .post(LOGIN_PATH)
      .send({ email: REGISTRATION.email, password: 'wrong password' })
  }

  async function exhaustLogins() {
    for (let attempt = 0; attempt < LOGIN_LIMIT; attempt += 1) {
      await logInWithWrongPassword()
    }
  }

  test('answers the login over the limit with 429 in the error envelope and Retry-After', async () => {
    await registerUser(server)

    const statuses = await collectStatuses(LOGIN_LIMIT, () => logInUser(server))
    const response = await logInUser(server)

    const { error } = errorResponseSchema.parse(response.body)

    expect(statuses).toEqual(Array<number>(LOGIN_LIMIT).fill(200))
    expect(response.status).toBe(429)
    expect(error).toEqual({
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests, try again later',
    })
    expect(response.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
    expect(Number(response.get('Retry-After'))).toBeGreaterThan(0)
    expect(Number(response.get('Retry-After'))).toBeLessThanOrEqual(
      LOGIN_WINDOW_MS / ONE_SECOND_MS,
    )
  })

  test('counts a failed login as well and refuses even the right password over the limit', async () => {
    await registerUser(server)
    await exhaustLogins()
    vi.mocked(verify).mockClear()

    const response = await logInUser(server)

    expect(response.status).toBe(429)
    expect(response.get('Set-Cookie')).toBeUndefined()
    expect(verify).not.toHaveBeenCalled()
  })

  test('counts a request that fails validation', async () => {
    const statuses = await collectStatuses(LOGIN_LIMIT + 1, () =>
      request(server).post(LOGIN_PATH).send({}),
    )

    expect(statuses).toEqual([400, 400, 400, 400, 400, 429])
  })

  test('lets the client in again once the window has passed, and not a moment earlier', async () => {
    await registerUser(server)
    vi.useFakeTimers({ toFake: ['Date'] })
    await exhaustLogins()

    const refused = await collectStatuses(3, () => logInUser(server))

    vi.setSystemTime(Date.now() + LOGIN_WINDOW_MS - ONE_SECOND_MS)
    const almost = await logInUser(server)

    vi.setSystemTime(Date.now() + 2 * ONE_SECOND_MS)
    const later = await logInUser(server)

    expect(refused).toEqual([429, 429, 429])
    expect(almost.status).toBe(429)
    expect(Number(almost.get('Retry-After'))).toBe(1)
    expect(later.status).toBe(200)
  })

  test('answers the registration over the limit with 429', async () => {
    const statuses = await collectStatuses(REGISTER_LIMIT + 1, () =>
      registerUser(server),
    )

    expect(statuses).toEqual([201, 409, 409, 429])
  })

  test('answers the refresh over the limit with 429, whatever the earlier answers were', async () => {
    const statuses = await collectStatuses(REFRESH_LIMIT + 1, () =>
      refreshWith(server),
    )

    expect(statuses).toEqual([...Array<number>(REFRESH_LIMIT).fill(401), 429])
  })

  test('keeps the cookie and the token when it refuses a refresh', async () => {
    const registered = await registerUser(server)
    const token = readRefreshToken(registered)
    await collectStatuses(REFRESH_LIMIT, () => refreshWith(server))

    const response = await refreshWith(server, token)

    expect(response.status).toBe(429)
    expect(response.get('Set-Cookie')).toBeUndefined()
    expect(refreshTokenOf(token)?.rotatedAt).toBeNull()
  })

  test('counts every route on its own', async () => {
    await exhaustLogins()

    const login = await logInWithWrongPassword()
    const register = await registerUser(server)
    const refresh = await refreshWith(server)

    expect(login.status).toBe(429)
    expect(register.status).toBe(201)
    expect(refresh.status).toBe(401)
  })

  test('leaves the logout and the current user unlimited', async () => {
    const registered = await registerUser(server)
    const { accessToken } = authResponseSchema.parse(registered.body)

    const logouts = await collectStatuses(UNLIMITED_ROUTE_CALLS, () =>
      logOutWith(server),
    )
    const users = await collectStatuses(UNLIMITED_ROUTE_CALLS, () =>
      request(server).get(ME_PATH).set('Authorization', `Bearer ${accessToken}`),
    )

    expect(logouts).toEqual(Array<number>(UNLIMITED_ROUTE_CALLS).fill(204))
    expect(users).toEqual(Array<number>(UNLIMITED_ROUTE_CALLS).fill(200))
  })

  test('leaves the logout and the current user open when the limited routes are exhausted', async () => {
    const registered = await registerUser(server)
    const { accessToken } = authResponseSchema.parse(registered.body)
    await exhaustLogins()
    await collectStatuses(REFRESH_LIMIT, () => refreshWith(server))

    const logout = await logOutWith(server)
    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    expect(logout.status).toBe(204)
    expect(me.status).toBe(200)
  })
})

describe('the limits while Redis is down', () => {
  test('lets every request through and logs the error', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockReturnValue()
    fakeRedis.failWith(new Error('Redis is down'))

    try {
      const attempts = EMAIL_FAILURE_LIMIT + 2

      const statuses = await collectStatuses(attempts, () =>
        request(server)
          .post(LOGIN_PATH)
          .send({ email: REGISTRATION.email, password: 'wrong password' }),
      )

      expect(statuses).toEqual(Array<number>(attempts).fill(401))
      expect(error).toHaveBeenCalledWith(expect.stringContaining('Redis is down'))
    } finally {
      fakeRedis.failWith(null)
    }
  })
})

describe('the login limit per email', () => {
  function logInAs(email: string, password: string) {
    return request(server).post(LOGIN_PATH).send({ email, password })
  }

  async function failFromOtherAddresses(email: string, count: number) {
    for (let attempt = 0; attempt < count; attempt += 1) {
      resetFakeRateLimits()
      await logInAs(email, 'wrong password')
    }

    resetFakeRateLimits()
  }

  test('refuses the eleventh failed login on one email from another address, even with the right password', async () => {
    const email = 'limited-known@example.com'
    await registerUser(server, { ...REGISTRATION, email })
    await failFromOtherAddresses(email, EMAIL_FAILURE_LIMIT)
    vi.mocked(verify).mockClear()

    const response = await logInAs(email, REGISTRATION.password)

    expect(response.status).toBe(429)
    expect(errorCodeOf(response)).toBe('TOO_MANY_REQUESTS')
    expect(response.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
    expect(response.get('Set-Cookie')).toBeUndefined()
    expect(verify).not.toHaveBeenCalled()
  })

  test('has the same limit for an email without an account', async () => {
    const email = 'limited-unknown@example.com'
    await failFromOtherAddresses(email, EMAIL_FAILURE_LIMIT)

    const response = await logInAs(email, 'wrong password')

    expect(response.status).toBe(429)
  })

  test('answers the tenth failed login with 401 and leaves other emails alone', async () => {
    const email = 'limited-tenth@example.com'
    await registerUser(server, { ...REGISTRATION, email: 'other@example.com' })
    await failFromOtherAddresses(email, EMAIL_FAILURE_LIMIT - 1)

    const tenth = await logInAs(email, 'wrong password')
    resetFakeRateLimits()
    const other = await logInAs('other@example.com', REGISTRATION.password)

    expect(tenth.status).toBe(401)
    expect(other.status).toBe(200)
  })

  test('does not count successful logins', async () => {
    const email = 'limited-success@example.com'
    await registerUser(server, { ...REGISTRATION, email })

    for (let attempt = 0; attempt < EMAIL_FAILURE_LIMIT + 2; attempt += 1) {
      resetFakeRateLimits()
      const response = await logInAs(email, REGISTRATION.password)

      expect(response.status).toBe(200)
    }
  })

  test('clears the failed attempts of the email after a successful login', async () => {
    const email = 'limited-cleared@example.com'
    await registerUser(server, { ...REGISTRATION, email })
    await failFromOtherAddresses(email, EMAIL_FAILURE_LIMIT - 1)

    const success = await logInAs(email, REGISTRATION.password)
    await failFromOtherAddresses(email, EMAIL_FAILURE_LIMIT - 1)
    const stillAllowed = await logInAs(email, 'wrong password')
    resetFakeRateLimits()
    const refused = await logInAs(email, 'wrong password')

    expect(success.status).toBe(200)
    expect(stillAllowed.status).toBe(401)
    expect(refused.status).toBe(429)
  })

  test('counts the email in any letter case and with spaces as one', async () => {
    const email = 'limited-case@example.com'
    await failFromOtherAddresses(`  ${email.toUpperCase()} `, EMAIL_FAILURE_LIMIT)

    const response = await logInAs(email, 'wrong password')

    expect(response.status).toBe(429)
  })

  test('lets the email in again once the hour has passed, and not a moment earlier', async () => {
    const email = 'limited-window@example.com'
    await registerUser(server, { ...REGISTRATION, email })
    vi.useFakeTimers({ toFake: ['Date'] })
    await failFromOtherAddresses(email, EMAIL_FAILURE_LIMIT)

    vi.setSystemTime(Date.now() + EMAIL_WINDOW_MS - ONE_SECOND_MS)
    const almost = await logInAs(email, REGISTRATION.password)

    vi.setSystemTime(Date.now() + 2 * ONE_SECOND_MS)
    resetFakeRateLimits()
    const later = await logInAs(email, REGISTRATION.password)

    expect(almost.status).toBe(429)
    expect(later.status).toBe(200)
  })
})
