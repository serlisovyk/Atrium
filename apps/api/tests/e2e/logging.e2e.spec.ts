import { ServiceUnavailableException, type INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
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
import { SystemService } from '@modules/platform/system/system.service'
import { PinoLogger } from '@common/logger'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { createLogCapture } from '@tests/support/app/log-capture'
import { TEAM_SLUG } from '@tests/support/constants'
import { REGISTRATION } from '@tests/support/http/auth'
import { bearerOf } from '@tests/support/http/bearer'
import { LOGIN_PATH, REGISTER_PATH } from '@tests/support/paths/auth'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'
import { resetFakePrisma } from '../support/fake-prisma'

const REQUEST_ID = '5f0b6c1e-2a4d-4c8e-9b7a-1d2e3f4a5b6c'

const USER_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const PINO_LEVEL = { debug: 20, info: 30, warn: 40, error: 50 }

vi.hoisted(() => vi.stubEnv('LOG_LEVEL', 'debug'))

const capture = createLogCapture()

let app: INestApplication
let jwtService: JwtService
let server: App

function requestLines() {
  return capture.lines().filter(({ req }) => req)
}

beforeAll(async () => {
  ;({ app, jwtService, server } = await createTestApp({
    logStream: capture.stream,
  }))
  app.useLogger(app.get(PinoLogger))
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  capture.clear()
})

afterEach(() => vi.restoreAllMocks())

describe('X-Request-Id', () => {
  test('is sent with every answer', async () => {
    const answers = await Promise.all([
      request(server).get('/api/v1'),
      request(server).get('/api/v1/missing'),
      request(server).get('/docs'),
    ])

    for (const response of answers) {
      expect(response.headers['x-request-id']).toMatch(UUID_PATTERN)
    }
  })

  test('returns the id of a valid header and logs it', async () => {
    const response = await request(server)
      .get('/api/v1')
      .set('X-Request-Id', REQUEST_ID)

    expect(response.headers['x-request-id']).toBe(REQUEST_ID)
    expect(requestLines()[0]?.requestId).toBe(REQUEST_ID)
  })

  test('replaces an invalid id with a new one, and the log never sees the old one', async () => {
    const response = await request(server)
      .get('/api/v1')
      .set('X-Request-Id', 'not-a-uuid" forged')

    expect(response.headers['x-request-id']).toMatch(UUID_PATTERN)
    expect(capture.text()).not.toContain('forged')
    expect(requestLines()[0]?.requestId).toBe(response.headers['x-request-id'])
  })
})

describe('the request line', () => {
  test('is one line with the method, the path without a query, the status and the time', async () => {
    const response = await request(server).get('/api/v1?searchTerm=secret')

    const lines = requestLines()

    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({
      level: PINO_LEVEL.info,
      requestId: response.headers['x-request-id'],
      req: { method: 'GET', path: '/api/v1' },
      res: { statusCode: 200 },
    })
    expect(lines[0]?.responseTime).toEqual(expect.any(Number))
    expect(capture.text()).not.toContain('secret')
  })

  test('has no user and no workspace for an anonymous request', async () => {
    await request(server).get('/api/v1')

    expect(requestLines()[0]).not.toHaveProperty('userId')
    expect(requestLines()[0]).not.toHaveProperty('workspaceId')
  })

  test('names the user of an authorized request and the workspace of a workspace route', async () => {
    addUser('Ada', { id: USER_ID })
    const workspace = addWorkspace(TEAM_SLUG)
    join(USER_ID, workspace.id, 'owner')

    await request(server)
      .get('/api/v1/workspaces/team')
      .set('Authorization', await bearerOf(jwtService, USER_ID))

    expect(requestLines()[0]).toMatchObject({
      userId: USER_ID,
      workspaceId: workspace.id,
    })
  })

  test('is a warn for a 4xx answer', async () => {
    await request(server).get('/api/v1/missing')

    expect(requestLines()[0]).toMatchObject({
      level: PINO_LEVEL.warn,
      res: { statusCode: 404 },
    })
  })

  test('logs a successful health probe at debug only', async () => {
    vi.spyOn(app.get(SystemService), 'health').mockResolvedValue({
      status: 'ok',
      timestamp: new Date().toISOString(),
    })

    await request(server).get('/api/v1/health')

    expect(requestLines()[0]?.level).toBe(PINO_LEVEL.debug)
  })

  test('hides the token in the path of an invite link', async () => {
    await request(server).get('/api/v1/invites/dG9wLXNlY3JldC10b2tlbg')

    expect(requestLines()[0]?.req?.path).toBe('/api/v1/invites/[redacted]')
    expect(capture.text()).not.toContain('dG9wLXNlY3JldC10b2tlbg')
  })

  test('holds no password, cookie or token of a login', async () => {
    await request(server).post(REGISTER_PATH).send(REGISTRATION)
    capture.clear()

    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REGISTRATION.email, password: REGISTRATION.password })

    const text = capture.text()

    expect(requestLines()).toHaveLength(1)
    expect(requestLines()[0]).toMatchObject({
      req: { method: 'POST', path: LOGIN_PATH },
      res: { statusCode: 200 },
    })
    expect(text).not.toContain(REGISTRATION.password)
    expect(text).not.toContain(response.body.accessToken)
    expect(text.toLowerCase()).not.toContain('set-cookie')
    expect(text).not.toContain('atrium_refresh')
  })
})

describe('an unexpected error', () => {
  test('is logged with its stack and the id the client got', async () => {
    const failure = new Error('pool exploded')
    vi.spyOn(app.get(SystemService), 'health').mockRejectedValue(failure)

    const response = await request(server).get('/api/v1/health')

    const errorLines = capture
      .lines()
      .filter(({ level }) => level === PINO_LEVEL.error)

    const requestId = response.headers['x-request-id']

    expect(response.status).toBe(500)
    expect(errorLines.length).toBeGreaterThanOrEqual(2)
    expect(errorLines.every((line) => line.requestId === requestId)).toBe(true)
    expect(errorLines.some((line) => line.err?.message === 'pool exploded')).toBe(
      true,
    )
    expect(errorLines.find((line) => line.err)?.err?.stack).toContain(
      'pool exploded',
    )
  })

  test('is not logged for a client error', async () => {
    await request(server).get('/api/v1/missing')

    expect(capture.lines().filter(({ err }) => err)).toEqual([])
  })

  test('keeps the error level when a probe fails', async () => {
    vi.spyOn(app.get(SystemService), 'health').mockRejectedValue(
      new ServiceUnavailableException(),
    )

    await request(server).get('/api/v1/health')

    expect(requestLines()[0]?.level).toBe(PINO_LEVEL.error)
  })
})
