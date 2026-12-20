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
import { authResponseSchema } from '@atrium/shared'
import { SESSION_BUS_EVENT } from '@shared/constants'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
import {
  CLEARED_COOKIE_PATTERN,
  logInUser,
  REGISTRATION,
  registerUser,
} from '@tests/support/http/auth'
import { errorCodeOf } from '@tests/support/http/error-code'

const LOGOUT_ALL_PATH = '/api/v1/account/logout-all'

let app: INestApplication
let server: App

function register(email = REGISTRATION.email) {
  return registerUser(server, { ...REGISTRATION, email })
}

function logIn() {
  return logInUser(server)
}

async function startSession(open = logIn) {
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
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/account/logout-all', () => {
  function logOutAll(accessToken?: string) {
    const call = request(server).post(LOGOUT_ALL_PATH)

    return accessToken ? call.set('Authorization', `Bearer ${accessToken}`) : call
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

describe('session events on the bus after a logout everywhere', () => {
  afterEach(() => vi.restoreAllMocks())

  test('announces the end of the sessions and waits for the listeners', async () => {
    const { accessToken, user } = await startSession(register)

    const bus = spyOnBus(app)

    const response = await request(server)
      .post(LOGOUT_ALL_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    expect(response.status).toBe(204)
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: user.id }])
  })

  test('announces nothing without a token', async () => {
    const bus = spyOnBus(app)

    const response = await request(server).post(LOGOUT_ALL_PATH)

    expect(response.status).toBe(401)
    expect(bus.isSilent()).toBe(true)
  })
})
