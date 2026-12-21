import type { INestApplication } from '@nestjs/common'
import { verify } from 'argon2'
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
import { SESSION_BUS_EVENT } from '@shared/constants'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { ONE_SECOND_MS, NEW_PASSWORD } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  logInUser,
  REGISTRATION,
  registerUser,
  RETRY_AFTER_PATTERN,
} from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'

const PASSWORD_LIMIT = 5

const PASSWORD_WINDOW_MS = 15 * 60 * 1000

let app: INestApplication
let api: ApiClient

function register(email = REGISTRATION.email) {
  return registerUser(api, { ...REGISTRATION, email })
}

function userOf(id: string) {
  return db.users.find((user) => user.id === id)
}

function removeUser(id: string) {
  db.users.splice(
    db.users.findIndex((user) => user.id === id),
    1,
  )
}

async function startSession(open = () => logInUser(api)) {
  const knownSessionIds = new Set(db.refreshTokens.map((row) => row.sessionId))

  const response = await open()

  const { accessToken, user } = authResponseSchema.parse(response.body)

  const sessionId = db.refreshTokens.find(
    (row) => !knownSessionIds.has(row.sessionId),
  )?.sessionId

  return { accessToken, user, sessionId }
}

function validChange() {
  return { currentPassword: REGISTRATION.password, newPassword: NEW_PASSWORD }
}

function sessionIdsOf(userId: string) {
  return db.refreshTokens
    .filter((row) => row.userId === userId)
    .map((row) => row.sessionId)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/account/password', () => {
  test('answers 204 without a body and stores a hash of the new password', async () => {
    const { accessToken, user } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    const { passwordHash } = userOf(user.id) ?? { passwordHash: '' }

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(await verify(passwordHash, NEW_PASSWORD)).toBe(true)
    expect(await verify(passwordHash, REGISTRATION.password)).toBe(false)
    expect(passwordHash).not.toContain(NEW_PASSWORD)
  })

  test('lets the user log in with the new password and not with the old one', async () => {
    const { accessToken } = await startSession(register)

    await api.withToken(accessToken).post(API_ROUTES.account.password, validChange())

    const withNew = await api.anonymous.post(API_ROUTES.auth.login, {
      email: REGISTRATION.email,
      password: NEW_PASSWORD,
    })
    const withOld = await logInUser(api)

    expect(withNew.status).toBe(200)
    expect(withOld.status).toBe(401)
  })

  test('closes the other sessions of the user and keeps the session of the token', async () => {
    const own = await startSession(register)
    const other = await startSession()

    const response = await api
      .withToken(own.accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.status).toBe(204)
    expect(own.sessionId).toBeDefined()
    expect(other.sessionId).toBeDefined()
    expect(sessionIdsOf(own.user.id)).toEqual([own.sessionId])
  })

  test('leaves the cookie alone', async () => {
    const { accessToken } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.get('Set-Cookie')).toBeUndefined()
  })

  test('leaves the sessions of other users alone', async () => {
    const own = await startSession(register)
    const stranger = await startSession(() => register('grace@example.com'))

    await api
      .withToken(own.accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(sessionIdsOf(stranger.user.id)).toEqual([stranger.sessionId])
  })

  test('accepts a new password equal to the current one', async () => {
    const { accessToken } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: REGISTRATION.password,
        newPassword: REGISTRATION.password,
      })

    expect(response.status).toBe(204)
  })

  test('answers 400 with the currentPassword field for a wrong current password and changes nothing', async () => {
    const own = await startSession(register)
    await startSession()
    const hashBefore = userOf(own.user.id)?.passwordHash

    const response = await api
      .withToken(own.accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: 'wrong password',
        newPassword: NEW_PASSWORD,
      })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      error: {
        code: 'VALIDATION_FAILED',
        message: expect.any(String),
        details: { currentPassword: 'WRONG_PASSWORD' },
      },
    })
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
    expect(userOf(own.user.id)?.passwordHash).toBe(hashBefore)
    expect(sessionIdsOf(own.user.id)).toHaveLength(2)
  })

  test.each([
    ['currentPassword', 7, 'TOO_SHORT'],
    ['currentPassword', 129, 'TOO_LONG'],
    ['newPassword', 7, 'TOO_SHORT'],
    ['newPassword', 129, 'TOO_LONG'],
  ])('answers 400 when %s has %i characters', async (field, length, code) => {
    const { accessToken, user } = await startSession(register)
    const hashBefore = userOf(user.id)?.passwordHash

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        ...validChange(),
        [field]: 'x'.repeat(length),
      })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({ [field]: code })
    expect(userOf(user.id)?.passwordHash).toBe(hashBefore)
  })

  test('accepts a new password of 8 and of 128 characters', async () => {
    const { accessToken } = await startSession(register)

    const short = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: REGISTRATION.password,
        newPassword: 'x'.repeat(8),
      })
    const long = await api.withToken(accessToken).post(API_ROUTES.account.password, {
      currentPassword: 'x'.repeat(8),
      newPassword: 'y'.repeat(128),
    })

    expect([short.status, long.status]).toEqual([204, 204])
  })

  test('checks a current password of 128 characters against the hash, not the length', async () => {
    const { accessToken } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: 'x'.repeat(128),
        newPassword: NEW_PASSWORD,
      })

    expect(response.body.error.details).toEqual({
      currentPassword: 'WRONG_PASSWORD',
    })
  })

  test('answers 400 with every missing or empty field', async () => {
    const { accessToken } = await startSession(register)

    const missing = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {})
    const empty = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: '',
        newPassword: '',
      })

    expect(missing.status).toBe(400)
    expect(missing.body.error.details).toEqual({
      currentPassword: 'REQUIRED',
      newPassword: 'REQUIRED',
    })
    expect(empty.body.error.details).toEqual(missing.body.error.details)
  })

  test('does not check the current password of a request that fails validation', async () => {
    const { accessToken } = await startSession(register)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: 'wrong password',
        newPassword: 'short',
      })

    expect(response.body.error.details).toEqual({ newPassword: 'TOO_SHORT' })
  })

  test.each([
    ['no token', undefined],
    ['a garbage token', 'not-a-jwt'],
  ])('answers 401 with %s and changes nothing', async (_label, token) => {
    const { user } = await startSession(register)
    const hashBefore = userOf(user.id)?.passwordHash

    const response = await (token ? api.withToken(token) : api.anonymous).post(
      API_ROUTES.account.password,
      validChange(),
    )

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
    expect(userOf(user.id)?.passwordHash).toBe(hashBefore)
  })

  test('answers 401 when the user of the token no longer exists', async () => {
    const { accessToken, user } = await startSession(register)
    removeUser(user.id)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
  })

  test('refuses the sixth request from one address with 429 and Retry-After', async () => {
    const { accessToken } = await startSession(register)
    const statuses: number[] = []

    for (let attempt = 0; attempt <= PASSWORD_LIMIT; attempt += 1) {
      const response = await api
        .withToken(accessToken)
        .post(API_ROUTES.account.password, {
          currentPassword: 'wrong password',
          newPassword: NEW_PASSWORD,
        })

      statuses.push(response.status)
    }

    const refused = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(statuses).toEqual([400, 400, 400, 400, 400, 429])
    expect(refused.status).toBe(429)
    expect(errorCodeOf(refused)).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
  })

  test('refuses even the right password over the limit and changes nothing', async () => {
    const { accessToken, user } = await startSession(register)
    const hashBefore = userOf(user.id)?.passwordHash

    for (let attempt = 0; attempt < PASSWORD_LIMIT; attempt += 1) {
      await api.withToken(accessToken).post(API_ROUTES.account.password, {
        currentPassword: 'wrong password',
        newPassword: NEW_PASSWORD,
      })
    }

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.status).toBe(429)
    expect(userOf(user.id)?.passwordHash).toBe(hashBefore)
  })

  test('lets the client in again once the window has passed, and not a moment earlier', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { accessToken } = await startSession(register)

    for (let attempt = 0; attempt < PASSWORD_LIMIT; attempt += 1) {
      await api.withToken(accessToken).post(API_ROUTES.account.password, {})
    }

    vi.setSystemTime(Date.now() + PASSWORD_WINDOW_MS - ONE_SECOND_MS)
    const almost = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    vi.setSystemTime(Date.now() + 2 * ONE_SECOND_MS)
    const fresh = await startSession()
    const later = await api
      .withToken(fresh.accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(almost.status).toBe(429)
    expect(later.status).toBe(204)
  })
})

describe('session events on the bus after a password change', () => {
  afterEach(() => vi.restoreAllMocks())

  test('announces the end of the sessions and waits for the listeners', async () => {
    const { accessToken, user } = await startSession(register)

    const bus = spyOnBus(app)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.status).toBe(204)
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: user.id }])
  })

  test('announces nothing when the current password is wrong', async () => {
    const { accessToken } = await startSession(register)

    const bus = spyOnBus(app)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: 'not the password',
        newPassword: NEW_PASSWORD,
      })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})
