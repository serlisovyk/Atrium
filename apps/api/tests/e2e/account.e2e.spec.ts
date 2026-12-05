import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import { verify } from 'argon2'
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
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const REGISTER_PATH = '/api/v1/auth/register'

const LOGIN_PATH = '/api/v1/auth/login'

const PASSWORD_PATH = '/api/v1/account/password'

const LOGOUT_ALL_PATH = '/api/v1/account/logout-all'

const CLEARED_COOKIE_PATTERN = /^atrium_refresh=;/

const PASSWORD_LIMIT = 5

const PASSWORD_WINDOW_MS = 15 * 60 * 1000

const ONE_SECOND_MS = 1000

const RETRY_AFTER_PATTERN = /^\d+$/

const REQUEST = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  password: 'correct horse battery',
}

const NEW_PASSWORD = 'battery staple correct'

interface StoredUser {
  id: string
  email: string
  name: string
  language: string
  theme: string
  passwordHash: string
}

interface StoredRefreshToken {
  userId: string
  sessionId: string
  tokenHash: string
}

const storedUsers = new Map<string, StoredUser>()

const storedRefreshTokens = new Map<string, StoredRefreshToken>()

const fakeClient = {
  refreshToken: {
    create: vi.fn(({ data }: { data: StoredRefreshToken }) => {
      storedRefreshTokens.set(data.tokenHash, data)

      return Promise.resolve(data)
    }),
    deleteMany: vi.fn(
      ({ where }: { where: { userId: string; sessionId?: { not: string } } }) => {
        for (const [tokenHash, row] of storedRefreshTokens) {
          const isOwned = row.userId === where.userId

          const isKept = row.sessionId === where.sessionId?.not

          if (isOwned && !isKept) storedRefreshTokens.delete(tokenHash)
        }

        return Promise.resolve({ count: 0 })
      },
    ),
  },
  user: {
    create: vi.fn(
      ({ data }: { data: Omit<StoredUser, 'id' | 'language' | 'theme'> }) => {
        const user = {
          id: crypto.randomUUID(),
          language: 'uk',
          theme: 'system',
          ...data,
        }

        storedUsers.set(user.id, user)

        return Promise.resolve({
          id: user.id,
          email: user.email,
          name: user.name,
          language: user.language,
          theme: user.theme,
        })
      },
    ),
    findUnique: vi.fn(({ where }: { where: { email?: string; id?: string } }) => {
      const users = [...storedUsers.values()]

      const user = users.find(
        ({ id, email }) => id === where.id || email === where.email,
      )

      return Promise.resolve(user ?? null)
    }),
    update: vi.fn(
      ({
        where,
        data,
      }: {
        where: { id: string }
        data: Pick<StoredUser, 'passwordHash'>
      }) => {
        const user = storedUsers.get(where.id)

        if (user) user.passwordHash = data.passwordHash

        return Promise.resolve(user)
      },
    ),
  },
}

const fakePrisma = {
  ...fakeClient,
  $transaction: vi.fn(<T>(run: (client: typeof fakeClient) => Promise<T>) =>
    run(fakeClient),
  ),
}

const throttlerStorage = new ThrottlerStorageService()

let app: INestApplication
let server: App

function register(email = REQUEST.email) {
  return request(server)
    .post(REGISTER_PATH)
    .send({ ...REQUEST, email })
}

function logIn() {
  return request(server)
    .post(LOGIN_PATH)
    .send({ email: REQUEST.email, password: REQUEST.password })
}

async function startSession(open = logIn) {
  const knownSessionIds = new Set(
    [...storedRefreshTokens.values()].map((row) => row.sessionId),
  )

  const response = await open()

  const { accessToken, user } = authResponseSchema.parse(response.body)

  const sessionId = [...storedRefreshTokens.values()].find(
    (row) => !knownSessionIds.has(row.sessionId),
  )?.sessionId

  return { accessToken, user, sessionId }
}

function changePassword(accessToken?: string, body: object = {}) {
  const call = request(server).post(PASSWORD_PATH)

  return (
    accessToken ? call.set('Authorization', `Bearer ${accessToken}`) : call
  ).send(body)
}

function validChange() {
  return { currentPassword: REQUEST.password, newPassword: NEW_PASSWORD }
}

function sessionIdsOf(userId: string) {
  return [...storedRefreshTokens.values()]
    .filter((row) => row.userId === userId)
    .map((row) => row.sessionId)
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)
    .compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  server = app.getHttpServer()
})

afterAll(async () => {
  await app.close()
})

beforeEach(() => {
  storedUsers.clear()
  storedRefreshTokens.clear()
  throttlerStorage.onApplicationShutdown()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('POST /api/v1/account/password', () => {
  test('answers 204 without a body and stores a hash of the new password', async () => {
    const { accessToken, user } = await startSession(register)

    const response = await changePassword(accessToken, validChange())

    const { passwordHash } = storedUsers.get(user.id) ?? { passwordHash: '' }

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(await verify(passwordHash, NEW_PASSWORD)).toBe(true)
    expect(await verify(passwordHash, REQUEST.password)).toBe(false)
    expect(passwordHash).not.toContain(NEW_PASSWORD)
  })

  test('lets the user log in with the new password and not with the old one', async () => {
    const { accessToken } = await startSession(register)

    await changePassword(accessToken, validChange())

    const withNew = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: NEW_PASSWORD })
    const withOld = await logIn()

    expect(withNew.status).toBe(200)
    expect(withOld.status).toBe(401)
  })

  test('closes the other sessions of the user and keeps the session of the token', async () => {
    const own = await startSession(register)
    const other = await startSession()

    const response = await changePassword(own.accessToken, validChange())

    expect(response.status).toBe(204)
    expect(own.sessionId).toBeDefined()
    expect(other.sessionId).toBeDefined()
    expect(sessionIdsOf(own.user.id)).toEqual([own.sessionId])
  })

  test('leaves the cookie alone', async () => {
    const { accessToken } = await startSession(register)

    const response = await changePassword(accessToken, validChange())

    expect(response.get('Set-Cookie')).toBeUndefined()
  })

  test('leaves the sessions of other users alone', async () => {
    const own = await startSession(register)
    const stranger = await startSession(() => register('grace@example.com'))

    await changePassword(own.accessToken, validChange())

    expect(sessionIdsOf(stranger.user.id)).toEqual([stranger.sessionId])
  })

  test('accepts a new password equal to the current one', async () => {
    const { accessToken } = await startSession(register)

    const response = await changePassword(accessToken, {
      currentPassword: REQUEST.password,
      newPassword: REQUEST.password,
    })

    expect(response.status).toBe(204)
  })

  test('answers 400 with the currentPassword field for a wrong current password and changes nothing', async () => {
    const own = await startSession(register)
    await startSession()
    const hashBefore = storedUsers.get(own.user.id)?.passwordHash

    const response = await changePassword(own.accessToken, {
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
    expect(storedUsers.get(own.user.id)?.passwordHash).toBe(hashBefore)
    expect(sessionIdsOf(own.user.id)).toHaveLength(2)
  })

  test.each([
    ['currentPassword', 7, 'TOO_SHORT'],
    ['currentPassword', 129, 'TOO_LONG'],
    ['newPassword', 7, 'TOO_SHORT'],
    ['newPassword', 129, 'TOO_LONG'],
  ])('answers 400 when %s has %i characters', async (field, length, code) => {
    const { accessToken, user } = await startSession(register)
    const hashBefore = storedUsers.get(user.id)?.passwordHash

    const response = await changePassword(accessToken, {
      ...validChange(),
      [field]: 'x'.repeat(length),
    })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({ [field]: code })
    expect(storedUsers.get(user.id)?.passwordHash).toBe(hashBefore)
  })

  test('accepts a new password of 8 and of 128 characters', async () => {
    const { accessToken } = await startSession(register)

    const short = await changePassword(accessToken, {
      currentPassword: REQUEST.password,
      newPassword: 'x'.repeat(8),
    })
    const long = await changePassword(accessToken, {
      currentPassword: 'x'.repeat(8),
      newPassword: 'y'.repeat(128),
    })

    expect([short.status, long.status]).toEqual([204, 204])
  })

  test('checks a current password of 128 characters against the hash, not the length', async () => {
    const { accessToken } = await startSession(register)

    const response = await changePassword(accessToken, {
      currentPassword: 'x'.repeat(128),
      newPassword: NEW_PASSWORD,
    })

    expect(response.body.error.details).toEqual({
      currentPassword: 'WRONG_PASSWORD',
    })
  })

  test('answers 400 with every missing or empty field', async () => {
    const { accessToken } = await startSession(register)

    const missing = await changePassword(accessToken)
    const empty = await changePassword(accessToken, {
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

    const response = await changePassword(accessToken, {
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
    const hashBefore = storedUsers.get(user.id)?.passwordHash

    const response = await changePassword(token, validChange())

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
    expect(storedUsers.get(user.id)?.passwordHash).toBe(hashBefore)
  })

  test('answers 401 when the user of the token no longer exists', async () => {
    const { accessToken, user } = await startSession(register)
    storedUsers.delete(user.id)

    const response = await changePassword(accessToken, validChange())

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('refuses the sixth request from one address with 429 and Retry-After', async () => {
    const { accessToken } = await startSession(register)
    const statuses: number[] = []

    for (let attempt = 0; attempt <= PASSWORD_LIMIT; attempt += 1) {
      const response = await changePassword(accessToken, {
        currentPassword: 'wrong password',
        newPassword: NEW_PASSWORD,
      })

      statuses.push(response.status)
    }

    const refused = await changePassword(accessToken, validChange())

    expect(statuses).toEqual([400, 400, 400, 400, 400, 429])
    expect(refused.status).toBe(429)
    expect(refused.body.error.code).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
  })

  test('refuses even the right password over the limit and changes nothing', async () => {
    const { accessToken, user } = await startSession(register)
    const hashBefore = storedUsers.get(user.id)?.passwordHash

    for (let attempt = 0; attempt < PASSWORD_LIMIT; attempt += 1) {
      await changePassword(accessToken, {
        currentPassword: 'wrong password',
        newPassword: NEW_PASSWORD,
      })
    }

    const response = await changePassword(accessToken, validChange())

    expect(response.status).toBe(429)
    expect(storedUsers.get(user.id)?.passwordHash).toBe(hashBefore)
  })

  test('lets the client in again once the window has passed, and not a moment earlier', async () => {
    const { accessToken } = await startSession(register)
    vi.useFakeTimers({ toFake: ['Date'] })

    for (let attempt = 0; attempt < PASSWORD_LIMIT; attempt += 1) {
      await changePassword(accessToken, {})
    }

    vi.setSystemTime(Date.now() + PASSWORD_WINDOW_MS - ONE_SECOND_MS)
    const almost = await changePassword(accessToken, validChange())

    vi.setSystemTime(Date.now() + 2 * ONE_SECOND_MS)
    const fresh = await startSession()
    const later = await changePassword(fresh.accessToken, validChange())

    expect(almost.status).toBe(429)
    expect(later.status).toBe(204)
  })
})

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
    expect(response.body.error.code).toBe('UNAUTHORIZED')
    expect(response.get('Set-Cookie')).toBeUndefined()
    expect(sessionIdsOf(user.id)).toHaveLength(1)
  })
})

describe('the OpenAPI document of the account', () => {
  test('describes the password change with its body, bearer scheme and answers', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[PASSWORD_PATH].post

    expect(Object.keys(responses)).toEqual(['204', '400', '401', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
    expect(security).toEqual([{ bearer: [] }])
  })

  test('describes the log out everywhere as an answer without a body', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[LOGOUT_ALL_PATH].post

    expect(Object.keys(responses)).toEqual(['204', '401'])
    expect(requestBody).toBeUndefined()
    expect(security).toEqual([{ bearer: [] }])
  })
})
