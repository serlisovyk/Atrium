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
import { authResponseSchema } from '@atrium/shared'
import { SESSION_BUS_EVENT } from '@shared/constants'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  CLEARED_COOKIE_PATTERN,
  logInUser,
  REGISTRATION,
  registerUser,
} from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'

let app: INestApplication
let api: ApiClient

function register(email = REGISTRATION.email) {
  return registerUser(api, { ...REGISTRATION, email })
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

describe('POST /api/v1/account/logout-all', () => {
  function logOutAll(accessToken?: string) {
    const caller = accessToken ? api.withToken(accessToken) : api.anonymous

    return caller.post(API_ROUTES.account.logoutAll)
  }

  test('answers 204 without a body, deletes every session of the user and clears the cookie', async () => {
    const own = await startSession(register)
    await startSession()

    const response = await logOutAll(own.accessToken)

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(sessionIdsOf(own.user.id)).toEqual([])
    expect(response.get('Set-Cookie')?.[0]).toMatch(CLEARED_COOKIE_PATTERN)
    expect(response.get('Set-Cookie')?.[0]).toContain('Path=/api/v1/auth')
  })

  test('leaves the sessions of other users alone', async () => {
    const own = await startSession(register)
    const stranger = await startSession(() => register('grace@example.com'))

    await logOutAll(own.accessToken)

    expect(sessionIdsOf(stranger.user.id)).toEqual([stranger.sessionId])
  })

  test('answers 204 again for a user without sessions', async () => {
    const { accessToken } = await startSession(register)

    await logOutAll(accessToken)
    const again = await logOutAll(accessToken)

    expect(again.status).toBe(204)
  })

  test.each([
    ['no token', undefined],
    ['a garbage token', 'not-a-jwt'],
  ])('answers 401 with %s and keeps the sessions', async (_label, token) => {
    const { user } = await startSession(register)

    const response = await logOutAll(token)

    expect(response.status).toBe(401)
    expect(errorCodeOf(response)).toBe('UNAUTHORIZED')
    expect(response.get('Set-Cookie')).toBeUndefined()
    expect(sessionIdsOf(user.id)).toHaveLength(1)
  })
})

describe('POST /api/v1/account/logout-all, session events on the bus', () => {
  afterEach(() => vi.restoreAllMocks())

  test('announces the end of the sessions and waits for the listeners', async () => {
    const { accessToken, user } = await startSession(register)

    const bus = spyOnBus(app)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.logoutAll)

    expect(response.status).toBe(204)
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: user.id }])
  })

  test('announces nothing without a token', async () => {
    const bus = spyOnBus(app)

    const response = await api.anonymous.post(API_ROUTES.account.logoutAll)

    expect(response.status).toBe(401)
    expect(bus.isSilent()).toBe(true)
  })
})
