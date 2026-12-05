import { createHash, randomBytes } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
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
import {
  authResponseSchema,
  errorResponseSchema,
  meResponseSchema,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { Prisma, PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

vi.mock('argon2', async (importOriginal) => {
  const actual = await importOriginal<{ verify: typeof verify }>()

  return { ...actual, verify: vi.fn(actual.verify) }
})

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const REGISTER_PATH = '/api/v1/auth/register'

const LOGIN_PATH = '/api/v1/auth/login'

const ME_PATH = '/api/v1/auth/me'

const REFRESH_PATH = '/api/v1/auth/refresh'

const LOGOUT_PATH = '/api/v1/auth/logout'

const ACCESS_TOKEN_LIFETIME_SECONDS = 900

const REFRESH_COOKIE_NAME = 'atrium_refresh'

const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

const CLOCK_TOLERANCE_MS = 60_000

const BEYOND_REUSE_WINDOW_MS = 11_000

const WITHIN_REUSE_WINDOW_MS = 9_000

const SESSION_ID = '0195d6c0-0000-7000-8000-000000000002'

const SECOND_USER_EMAIL = 'grace@example.com'

const CLEARED_COOKIE_PATTERN = /^atrium_refresh=;/

const REFRESH_TOKEN_BYTES = 32

const LOGIN_LIMIT = 5

const LOGIN_WINDOW_MS = 15 * 60 * 1000

const REGISTER_LIMIT = 3

const REFRESH_LIMIT = 20

const UNLIMITED_ROUTE_CALLS = 30

const ONE_SECOND_MS = 1000

const RETRY_AFTER_PATTERN = /^\d+$/

const REQUEST = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  password: 'correct horse battery',
}

interface StoredUser {
  id: string
  email: string
  name: string
  language: string
  theme: string
  passwordHash: string
  bannedAt?: Date | null
}

interface StoredRefreshToken {
  id: string
  userId: string
  sessionId: string
  tokenHash: string
  expiresAt: Date
  rotatedAt: Date | null
  createdAt: Date
}

const storedUsers = new Map<string, StoredUser>()

const storedRefreshTokens = new Map<string, StoredRefreshToken>()

const fakeClient = {
  refreshToken: {
    findUnique: vi.fn(({ where }: { where: { tokenHash: string } }) =>
      Promise.resolve(storedRefreshTokens.get(where.tokenHash) ?? null),
    ),
    updateMany: vi.fn(
      ({
        where,
        data,
      }: {
        where: { tokenHash: string; rotatedAt: null }
        data: { rotatedAt: Date }
      }) => {
        const row = storedRefreshTokens.get(where.tokenHash)

        if (row?.rotatedAt !== null) return Promise.resolve({ count: 0 })

        row.rotatedAt = data.rotatedAt

        return Promise.resolve({ count: 1 })
      },
    ),
    deleteMany: vi.fn(
      ({ where }: { where: { userId: string; sessionId?: string } }) => {
        let count = 0

        for (const [tokenHash, row] of storedRefreshTokens) {
          const isOwned = row.userId === where.userId

          const isInSession = !where.sessionId || row.sessionId === where.sessionId

          if (!isOwned || !isInSession) continue

          storedRefreshTokens.delete(tokenHash)
          count += 1
        }

        return Promise.resolve({ count })
      },
    ),
    create: vi.fn(
      ({
        data,
      }: {
        data: Pick<
          StoredRefreshToken,
          'userId' | 'sessionId' | 'tokenHash' | 'expiresAt'
        >
      }) => {
        const row = {
          id: crypto.randomUUID(),
          rotatedAt: null,
          createdAt: new Date(),
          ...data,
        }

        storedRefreshTokens.set(row.tokenHash, row)

        return Promise.resolve(row)
      },
    ),
  },
  user: {
    create: vi.fn(
      ({ data }: { data: Omit<StoredUser, 'id' | 'language' | 'theme'> }) => {
        if (storedUsers.has(data.email)) {
          return Promise.reject(
            new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
              code: 'P2002',
              clientVersion: 'test',
            }),
          )
        }

        const user = {
          id: crypto.randomUUID(),
          language: 'uk',
          theme: 'system',
          ...data,
        }

        storedUsers.set(user.email, user)

        return Promise.resolve({
          id: user.id,
          email: user.email,
          name: user.name,
          language: user.language,
          theme: user.theme,
        })
      },
    ),
    findUnique: vi.fn(
      ({ where }: { where: { email?: string; id?: string; bannedAt?: null } }) => {
        const users = [...storedUsers.values()]

        const user = users.find(
          ({ id, email }) => id === where.id || email === where.email,
        )

        const isExcluded = where.bannedAt === null && Boolean(user?.bannedAt)

        return Promise.resolve(isExcluded ? null : (user ?? null))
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
let jwtService: JwtService
let server: App

async function createApp(isProduction = false) {
  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)

  if (isProduction) {
    const baseConfig = app.get(ConfigService)

    builder.overrideProvider(ConfigService).useValue({
      get: (key: string) => {
        if (key === 'app.isProduction') return isProduction

        return baseConfig.get(key)
      },
    })
  }

  const moduleRef = await builder.compile()

  const nestApp = moduleRef.createNestApplication()
  nestApp.useLogger(false)
  setupApp(nestApp)
  await nestApp.init()

  return nestApp
}

function registerUser(agent: App = server) {
  return request(agent).post(REGISTER_PATH).send(REQUEST)
}

function logInUser() {
  return request(server)
    .post(LOGIN_PATH)
    .send({ email: REQUEST.email, password: REQUEST.password })
}

function banStoredUser() {
  const user = storedUsers.get(REQUEST.email)

  if (user) user.bannedAt = new Date()
}

function findRefreshCookie(response: request.Response) {
  const cookies = response.get('Set-Cookie') ?? []

  return cookies.find((cookie) => cookie.startsWith(`${REFRESH_COOKIE_NAME}=`))
}

function readRefreshToken(response: request.Response) {
  const [pair] = findRefreshCookie(response)?.split(';') ?? []

  const token = pair?.slice(REFRESH_COOKIE_NAME.length + 1)

  if (!token) throw new Error('The response sets no refresh cookie')

  return token
}

function refreshWith(token?: string) {
  const call = request(server).post(REFRESH_PATH)

  return token ? call.set('Cookie', `${REFRESH_COOKIE_NAME}=${token}`) : call
}

function logOutWith(token?: string) {
  const call = request(server).post(LOGOUT_PATH)

  return token ? call.set('Cookie', `${REFRESH_COOKIE_NAME}=${token}`) : call
}

function setRotatedAgo(token: string, milliseconds: number) {
  const row = storedRefreshTokens.get(hashToken(token))

  if (row) row.rotatedAt = new Date(Date.now() - milliseconds)
}

function generateToken() {
  return randomBytes(REFRESH_TOKEN_BYTES).toString('base64url')
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

beforeAll(async () => {
  app = await createApp()

  jwtService = app.get(JwtService, { strict: false })
  server = app.getHttpServer()
})

afterAll(() => app.close())

beforeEach(() => {
  storedUsers.clear()
  storedRefreshTokens.clear()
  fakePrisma.user.create.mockClear()
  throttlerStorage.onApplicationShutdown()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/auth/register', () => {
  test('creates the user and answers 201 with an access token and its public fields', async () => {
    const response = await request(server).post(REGISTER_PATH).send(REQUEST)

    const { accessToken, user } = authResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(accessToken.split('.')).toHaveLength(3)
    expect(user).toMatchObject({ email: REQUEST.email, name: REQUEST.name })
    expect(Object.keys(response.body.user)).toEqual([
      'id',
      'email',
      'name',
      'language',
      'theme',
    ])
    expect(response.text).not.toContain(REQUEST.password)
    expect(response.text).not.toContain('argon2')
  })

  test('answers the default language and theme of a new account', async () => {
    const response = await request(server).post(REGISTER_PATH).send(REQUEST)

    expect(response.body.user).toMatchObject({ language: 'uk', theme: 'system' })
  })

  test('stores a trimmed lowercase email and the hash of the password', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: '  Ada@Example.COM ', name: '  Ada  ' })

    const stored = storedUsers.get(REQUEST.email)

    expect(response.status).toBe(201)
    expect(response.body.user).toMatchObject({ email: REQUEST.email, name: 'Ada' })
    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(stored?.passwordHash).not.toContain(REQUEST.password)
  })

  test('asks the database for the public fields of the user only', async () => {
    await request(server).post(REGISTER_PATH).send(REQUEST)

    expect(fakePrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        select: {
          id: true,
          email: true,
          name: true,
          language: true,
          theme: true,
        },
      }),
    )
  })

  test('answers 500 without the cause when the database fails', async () => {
    fakePrisma.user.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await request(server).post(REGISTER_PATH).send(REQUEST)

    expect(response.status).toBe(500)
    expect(response.body.error.code).toBe('INTERNAL')
    expect(response.text).not.toContain('connection lost')
  })

  test('answers 409 with the email field when the email is taken in another case', async () => {
    await request(server).post(REGISTER_PATH).send(REQUEST)

    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: 'ADA@example.com' })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: 'Email is already taken',
        details: { email: 'EMAIL_TAKEN' },
      },
    })
    expect(storedUsers.size).toBe(1)
  })

  test('answers 400 with the password field for a password of 7 characters', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, password: 'x'.repeat(7) })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toEqual({ password: 'TOO_SHORT' })
    expect(storedUsers.size).toBe(0)
  })

  test('answers 400 with every missing field', async () => {
    const response = await request(server).post(REGISTER_PATH).send({})

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toEqual({
      email: 'REQUIRED',
      name: 'REQUIRED',
      password: 'REQUIRED',
    })
  })

  test('answers 400 for an email that is not an email', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: 'ada' })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({ email: 'INVALID_EMAIL' })
  })

  test('answers 400 without a body', async () => {
    const response = await request(server).post(REGISTER_PATH)

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
  })

  test('ignores an id sent by the client', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({
        ...REQUEST,
        id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
      })

    expect(response.status).toBe(201)
    expect(response.body.user.id).not.toBe('f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11')
  })
})

describe('POST /api/v1/auth/login', () => {
  beforeEach(async () => {
    await request(server).post(REGISTER_PATH).send(REQUEST)
    vi.mocked(verify).mockClear()
  })

  test('answers 200 with an access token and the public fields of the user', async () => {
    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: REQUEST.password })

    const { accessToken, user } = authResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(accessToken.split('.')).toHaveLength(3)
    expect(user).toMatchObject({ email: REQUEST.email, name: REQUEST.name })
    expect(Object.keys(response.body.user)).toEqual([
      'id',
      'email',
      'name',
      'language',
      'theme',
    ])
    expect(response.text).not.toContain('argon2')
  })

  test('answers the language and the theme stored on the account', async () => {
    const stored = storedUsers.get(REQUEST.email)

    if (stored) Object.assign(stored, { language: 'en', theme: 'dark' })

    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: REQUEST.password })

    expect(response.body.user).toMatchObject({ language: 'en', theme: 'dark' })
  })

  test('signs a token of the user id that lives 15 minutes', async () => {
    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: REQUEST.password })

    const payload = await jwtService.verifyAsync<{
      sub: string
      iat: number
      exp: number
    }>(response.body.accessToken)

    expect(payload.sub).toBe(response.body.user.id)
    expect(payload.exp - payload.iat).toBe(ACCESS_TOKEN_LIFETIME_SECONDS)
  })

  test('signs the id of the session of the new refresh token into the token', async () => {
    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: REQUEST.password })

    const payload = await jwtService.verifyAsync<{ sid: string }>(
      response.body.accessToken,
    )

    const session = storedRefreshTokens.get(hashToken(readRefreshToken(response)))

    expect(payload.sid).toBe(session?.sessionId)
  })

  test('accepts the email in another case and with spaces', async () => {
    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: '  ADA@Example.com ', password: REQUEST.password })

    expect(response.status).toBe(200)
  })

  test('answers an unknown email and a wrong password with the same 401', async () => {
    const wrongPassword = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: 'wrong password' })
    const unknownEmail = await request(server)
      .post(LOGIN_PATH)
      .send({ email: 'nobody@example.com', password: REQUEST.password })

    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
    expect(wrongPassword.body).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
    })
    expect(errorResponseSchema.safeParse(wrongPassword.body).success).toBe(true)
  })

  test('answers a banned account the same 401 as a wrong password, with no cookie', async () => {
    const wrongPassword = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: 'wrong password' })
    banStoredUser()

    const response = await logInUser()

    expect(response.status).toBe(401)
    expect(response.body).toEqual(wrongPassword.body)
    expect(findRefreshCookie(response)).toBeUndefined()
  })

  test('verifies the password of a banned account before it refuses', async () => {
    banStoredUser()
    vi.mocked(verify).mockClear()

    await logInUser()

    expect(verify).toHaveBeenCalledTimes(1)
    expect(verify).toHaveBeenCalledWith(
      storedUsers.get(REQUEST.email)?.passwordHash,
      REQUEST.password,
    )
  })

  test('signs no token for a banned account', async () => {
    banStoredUser()
    const signAsync = vi.spyOn(jwtService, 'signAsync')

    const response = await logInUser()

    expect(signAsync).not.toHaveBeenCalled()
    expect(response.body).not.toHaveProperty('accessToken')
    signAsync.mockRestore()
  })

  test('verifies a dummy argon2 hash for an unknown email', async () => {
    await request(server)
      .post(LOGIN_PATH)
      .send({ email: 'nobody@example.com', password: REQUEST.password })

    expect(verify).toHaveBeenCalledTimes(1)
    expect(verify).toHaveBeenCalledWith(
      expect.stringMatching(/^\$argon2id\$/),
      REQUEST.password,
    )
    expect(verify).not.toHaveBeenCalledWith(
      storedUsers.get(REQUEST.email)?.passwordHash,
      expect.anything(),
    )
  })

  test('signs no token when the credentials are wrong', async () => {
    const signAsync = vi.spyOn(jwtService, 'signAsync')

    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: 'wrong password' })

    expect(signAsync).not.toHaveBeenCalled()
    expect(response.body).not.toHaveProperty('accessToken')
    signAsync.mockRestore()
  })

  test('does not apply the registration minimum to the password', async () => {
    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: 'x' })

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS')
  })

  test('answers 400 with every missing field', async () => {
    const response = await request(server).post(LOGIN_PATH).send({})

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(response.body.error.details).toEqual({
      email: 'REQUIRED',
      password: 'REQUIRED',
    })
  })

  test('answers 400 for an empty password and an email that is not an email', async () => {
    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: 'ada', password: '' })

    expect(response.status).toBe(400)
    expect(response.body.error.details).toEqual({
      email: 'INVALID_EMAIL',
      password: 'REQUIRED',
    })
  })
})

describe('the refresh cookie of registration and login', () => {
  const openSession = [
    ['registration', () => registerUser()],
    [
      'login',
      async () => {
        await registerUser()

        return logInUser()
      },
    ],
  ] as const

  test.each(openSession)(
    '%s sets a strict httpOnly cookie scoped to the auth routes',
    async (_label, open) => {
      const response = await open()

      const cookie = findRefreshCookie(response)

      expect(cookie).toContain('HttpOnly')
      expect(cookie).toContain('SameSite=Strict')
      expect(cookie).toContain('Path=/api/v1/auth')
      expect(cookie).toContain('Max-Age=2592000')
      expect(cookie).not.toContain('Secure')
    },
  )

  test.each(openSession)(
    '%s keeps the refresh token out of the body',
    async (_label, open) => {
      const response = await open()

      expect(response.text).not.toContain(readRefreshToken(response))
      expect(Object.keys(response.body).sort()).toEqual(['accessToken', 'user'])
    },
  )

  test.each(openSession)(
    '%s stores only the hash of the token for 30 days',
    async (_label, open) => {
      const response = await open()

      const token = readRefreshToken(response)
      const row = storedRefreshTokens.get(hashToken(token))

      expect(row).toBeDefined()
      expect(row?.userId).toBe(response.body.user.id)
      expect(row?.rotatedAt).toBeNull()
      expect(
        Math.abs(
          (row?.expiresAt.getTime() ?? 0) - Date.now() - REFRESH_TOKEN_LIFETIME_MS,
        ),
      ).toBeLessThan(CLOCK_TOLERANCE_MS)
    },
  )

  test('every login opens a session of its own', async () => {
    await registerUser()
    await logInUser()
    await logInUser()

    const sessionIds = [...storedRefreshTokens.values()].map(
      ({ sessionId }) => sessionId,
    )

    expect(sessionIds).toHaveLength(3)
    expect(new Set(sessionIds).size).toBe(3)
  })

  test('sets no cookie when the credentials are wrong', async () => {
    await registerUser()

    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: 'wrong password' })

    expect(findRefreshCookie(response)).toBeUndefined()
    expect(storedRefreshTokens.size).toBe(1)
  })

  test('marks the cookie Secure in production', async () => {
    const productionApp = await createApp(true)

    try {
      const response = await registerUser(productionApp.getHttpServer())

      expect(findRefreshCookie(response)).toContain('Secure')
    } finally {
      await productionApp.close()
    }
  })
})

describe('POST /api/v1/auth/refresh', () => {
  async function startSession() {
    const response = await registerUser()

    return readRefreshToken(response)
  }

  function allTokens() {
    return [...storedRefreshTokens.values()]
  }

  function countSessions() {
    return new Set(allTokens().map(({ sessionId }) => sessionId)).size
  }

  test('answers 200 with a new access token, the user and a new cookie', async () => {
    const token = await startSession()

    const response = await refreshWith(token)

    const { accessToken, user } = authResponseSchema.parse(response.body)
    const cookie = findRefreshCookie(response)
    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    expect(response.status).toBe(200)
    expect(user).toMatchObject({ email: REQUEST.email, name: REQUEST.name })
    expect(Object.keys(response.body).sort()).toEqual(['accessToken', 'user'])
    expect(readRefreshToken(response)).not.toBe(token)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
    expect(cookie).toContain('Path=/api/v1/auth')
    expect(cookie).toContain('Max-Age=2592000')
    expect(me.status).toBe(200)
    expect(me.body.user).toEqual(user)
  })

  test('signs the id of the same session into the new access token', async () => {
    const token = await startSession()

    const response = await refreshWith(token)

    const payload = await jwtService.verifyAsync<{ sid: string }>(
      response.body.accessToken,
    )

    expect(payload.sid).toBe(storedRefreshTokens.get(hashToken(token))?.sessionId)
  })

  test('rotates the token: marks it and issues a successor in the same session', async () => {
    const token = await startSession()

    const response = await refreshWith(token)

    const successorToken = readRefreshToken(response)
    const previous = storedRefreshTokens.get(hashToken(token))
    const successor = storedRefreshTokens.get(hashToken(successorToken))
    const expiresIn = (successor?.expiresAt.getTime() ?? 0) - Date.now()

    expect(previous?.rotatedAt).toBeInstanceOf(Date)
    expect(successor?.rotatedAt).toBeNull()
    expect(successor?.sessionId).toBe(previous?.sessionId)
    expect(successor?.userId).toBe(previous?.userId)
    expect(Math.abs(expiresIn - REFRESH_TOKEN_LIFETIME_MS)).toBeLessThan(
      CLOCK_TOLERANCE_MS,
    )
    expect(response.text).not.toContain(successorToken)
  })

  test('keeps rotating along the chain', async () => {
    const token = await startSession()

    const second = await refreshWith(token)
    const third = await refreshWith(readRefreshToken(second))

    expect(third.status).toBe(200)
    expect(allTokens()).toHaveLength(3)
    expect(countSessions()).toBe(1)
  })

  test('issues another successor for a replay within 10 seconds and keeps the session', async () => {
    const token = await startSession()
    const first = await refreshWith(token)
    setRotatedAgo(token, WITHIN_REUSE_WINDOW_MS)

    const replay = await refreshWith(token)

    const afterReplay = await refreshWith(readRefreshToken(first))

    expect(replay.status).toBe(200)
    expect(authResponseSchema.safeParse(replay.body).success).toBe(true)
    expect(readRefreshToken(replay)).not.toBe(readRefreshToken(first))
    expect(allTokens()).toHaveLength(4)
    expect(countSessions()).toBe(1)
    expect(afterReplay.status).toBe(200)
  })

  test('keeps both successors of a replay valid', async () => {
    const token = await startSession()
    const first = await refreshWith(token)
    const replay = await refreshWith(token)

    const withFirst = await refreshWith(readRefreshToken(first))
    const withReplay = await refreshWith(readRefreshToken(replay))

    expect(withFirst.status).toBe(200)
    expect(withReplay.status).toBe(200)
  })

  test('answers 401 for a replay after 10 seconds and deletes every session of the user', async () => {
    const token = await startSession()
    await logInUser()
    const first = await refreshWith(token)
    setRotatedAgo(token, BEYOND_REUSE_WINDOW_MS)

    const replay = await refreshWith(token)

    const withSuccessor = await refreshWith(readRefreshToken(first))

    expect(replay.status).toBe(401)
    expect(replay.body.error.code).toBe('UNAUTHORIZED')
    expect(allTokens()).toHaveLength(0)
    expect(withSuccessor.status).toBe(401)
  })

  test('leaves the sessions of other users alone when a token is replayed', async () => {
    const token = await startSession()
    const other = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: SECOND_USER_EMAIL })
    await refreshWith(token)
    setRotatedAgo(token, BEYOND_REUSE_WINDOW_MS)

    await refreshWith(token)

    const rows = allTokens()

    expect(rows).toHaveLength(1)
    expect(rows[0]?.userId).toBe(other.body.user.id)
  })

  test('clears the cookie when it answers 401', async () => {
    const response = await refreshWith('garbage')

    const cookie = findRefreshCookie(response)

    expect(cookie).toMatch(CLEARED_COOKIE_PATTERN)
    expect(cookie).toContain('Path=/api/v1/auth')
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970')
  })

  test('answers 401 for an expired token and does not rotate it', async () => {
    const token = await startSession()
    const row = storedRefreshTokens.get(hashToken(token))
    if (row) row.expiresAt = new Date(Date.now() - 1000)

    const response = await refreshWith(token)

    expect(response.status).toBe(401)
    expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
    expect(storedRefreshTokens.get(hashToken(token))?.rotatedAt).toBeNull()
  })

  test('answers the same 401 for no cookie, a bad token, an unknown token and a replay', async () => {
    const token = await startSession()
    await refreshWith(token)
    setRotatedAgo(token, BEYOND_REUSE_WINDOW_MS)

    const answers = [
      await refreshWith(),
      await refreshWith('garbage'),
      await refreshWith('x'.repeat(1000)),
      await refreshWith(generateToken()),
      await refreshWith(token),
    ]

    for (const response of answers) {
      expect(response.status).toBe(401)
      expect(response.body).toEqual({
        error: { code: 'UNAUTHORIZED', message: 'Authentication is required' },
      })
      expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
      expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
    }
  })

  test('signs no access token for a refresh that fails', async () => {
    const signAsync = vi.spyOn(jwtService, 'signAsync')

    await refreshWith('garbage')

    expect(signAsync).not.toHaveBeenCalled()
    signAsync.mockRestore()
  })

  test('answers 401 when the user of a token no longer exists', async () => {
    const token = await startSession()
    storedUsers.clear()

    const response = await refreshWith(token)

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('answers 401 and clears the cookie for a banned account with a live session', async () => {
    const token = await startSession()
    banStoredUser()

    const response = await refreshWith(token)

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
    expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
  })

  test('leaves no session of a banned account behind', async () => {
    const token = await startSession()
    banStoredUser()

    await refreshWith(token)

    expect(allTokens()).toHaveLength(0)
  })

  test('does not take an access token for a refresh token', async () => {
    const { body } = await registerUser()

    const response = await refreshWith(body.accessToken)

    expect(response.status).toBe(401)
  })
})

describe('POST /api/v1/auth/logout', () => {
  test('answers 204 without a body and clears the cookie', async () => {
    const token = readRefreshToken(await registerUser())

    const response = await logOutWith(token)

    const cookie = findRefreshCookie(response)

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(cookie).toMatch(CLEARED_COOKIE_PATTERN)
    expect(cookie).toContain('Path=/api/v1/auth')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
  })

  test('deletes the session, so refresh answers 401 afterwards', async () => {
    const token = readRefreshToken(await registerUser())

    await logOutWith(token)

    const response = await refreshWith(token)

    expect(response.status).toBe(401)
    expect(storedRefreshTokens.size).toBe(0)
  })

  test('deletes the whole chain of the session, rotated tokens included', async () => {
    const first = readRefreshToken(await registerUser())
    const second = readRefreshToken(await refreshWith(first))
    const third = readRefreshToken(await refreshWith(second))

    await logOutWith(second)

    const withThird = await refreshWith(third)

    expect(storedRefreshTokens.size).toBe(0)
    expect(withThird.status).toBe(401)
  })

  test('leaves the other sessions of the user and the sessions of others alone', async () => {
    const thisDevice = readRefreshToken(await registerUser())
    const otherDevice = readRefreshToken(await logInUser())
    const otherUser = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: SECOND_USER_EMAIL })

    await logOutWith(thisDevice)

    const withOtherDevice = await refreshWith(otherDevice)
    const withOtherUser = await refreshWith(readRefreshToken(otherUser))

    expect(withOtherDevice.status).toBe(200)
    expect(withOtherUser.status).toBe(200)
  })

  test.each([
    ['no cookie', undefined],
    ['a garbage token', 'garbage'],
    ['an unknown token', generateToken()],
  ])('answers 204 and clears the cookie with %s', async (_label, token) => {
    await registerUser()

    const response = await logOutWith(token)

    expect(response.status).toBe(204)
    expect(findRefreshCookie(response)).toMatch(CLEARED_COOKIE_PATTERN)
    expect(storedRefreshTokens.size).toBe(1)
  })

  test('answers 204 twice in a row', async () => {
    const token = readRefreshToken(await registerUser())

    const first = await logOutWith(token)
    const second = await logOutWith(token)

    expect(first.status).toBe(204)
    expect(second.status).toBe(204)
  })

  test('needs no access token and leaves the access token itself alone', async () => {
    const response = await registerUser()

    await logOutWith(readRefreshToken(response))

    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${response.body.accessToken}`)

    expect(me.status).toBe(200)
  })
})

describe('GET /api/v1/auth/me', () => {
  async function logIn() {
    await request(server).post(REGISTER_PATH).send(REQUEST)

    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: REQUEST.password })

    return authResponseSchema.parse(response.body)
  }

  function getMe(authorization?: string) {
    const call = request(server).get(ME_PATH)

    return authorization ? call.set('Authorization', authorization) : call
  }

  async function signToken(
    payload: object,
    options?: Parameters<JwtService['signAsync']>[1],
  ) {
    const token = await jwtService.signAsync(payload, options)

    return `Bearer ${token}`
  }

  test('answers 200 with the user of the access token', async () => {
    const { accessToken, user } = await logIn()

    const response = await getMe(`Bearer ${accessToken}`)

    expect(response.status).toBe(200)
    expect(meResponseSchema.parse(response.body)).toEqual({ user })
    expect(Object.keys(response.body.user)).toEqual([
      'id',
      'email',
      'name',
      'language',
      'theme',
    ])
  })

  test('takes the Bearer scheme in any letter case', async () => {
    const { accessToken } = await logIn()

    const response = await getMe(`bearer ${accessToken}`)

    expect(response.status).toBe(200)
  })

  test('answers 401 UNAUTHORIZED without a token', async () => {
    const response = await getMe()

    expect(response.status).toBe(401)
    expect(response.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: expect.any(String) },
    })
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
  })

  test.each([
    ['a garbage token', 'Bearer not-a-jwt'],
    ['another scheme', 'Basic dXNlcjpwYXNz'],
    ['no scheme', 'abc.def.ghi'],
    ['no token', 'Bearer'],
    ['two tokens', 'Bearer a.b.c d.e.f'],
  ])('answers 401 with %s', async (_label, authorization) => {
    const response = await getMe(authorization)

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('answers 401 with an expired token', async () => {
    const { user } = await logIn()

    const response = await getMe(
      await signToken({ sub: user.id, sid: SESSION_ID }, { expiresIn: -10 }),
    )

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('answers 401 with a token signed with another secret', async () => {
    const { user } = await logIn()
    const forged = new JwtService({
      secret: 'another-secret-of-at-least-32-characters',
    })
    const token = await forged.signAsync({ sub: user.id, sid: SESSION_ID })

    const response = await getMe(`Bearer ${token}`)

    expect(response.status).toBe(401)
  })

  test('answers 401 with a token signed with another algorithm', async () => {
    const { user } = await logIn()

    const response = await getMe(
      await signToken({ sub: user.id, sid: SESSION_ID }, { algorithm: 'HS512' }),
    )

    expect(response.status).toBe(401)
  })

  test.each([
    ['no subject', { sid: SESSION_ID }],
    ['a subject that is not a user id', { sub: 'admin', sid: SESSION_ID }],
  ])('answers 401 with a token with %s', async (_label, payload) => {
    const response = await getMe(await signToken(payload))

    expect(response.status).toBe(401)
  })

  test.each([
    ['no session id', undefined],
    ['a session id that is not an id', 'admin'],
  ])('answers 401 for a token of a real user with %s', async (_label, sid) => {
    const { user } = await logIn()

    const response = await getMe(await signToken({ sub: user.id, sid }))

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('does not tell a missing token from a bad one', async () => {
    const missing = await getMe()
    const malformed = await getMe('Bearer not-a-jwt')

    expect(missing.body).toEqual(malformed.body)
  })

  test('answers 401 when the user of a valid token was deleted', async () => {
    const { accessToken } = await logIn()
    storedUsers.clear()

    const response = await getMe(`Bearer ${accessToken}`)

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('answers 401 for a valid token of a banned account', async () => {
    const { accessToken } = await logIn()
    banStoredUser()

    const response = await getMe(`Bearer ${accessToken}`)

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('keeps the public routes open without a token', async () => {
    const hello = await request(server).get('/api/v1')
    const register = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: 'grace@example.com' })
    const login = await request(server)
      .post(LOGIN_PATH)
      .send({ email: 'nobody@example.com', password: 'x' })

    expect(hello.status).toBe(200)
    expect(register.status).toBe(201)
    expect(login.status).toBe(401)
    expect(login.body.error.code).toBe('INVALID_CREDENTIALS')
  })
})

describe('the rate limits', () => {
  function logInWithWrongPassword() {
    return request(server)
      .post(LOGIN_PATH)
      .send({ email: REQUEST.email, password: 'wrong password' })
  }

  async function exhaustLogins() {
    for (let attempt = 0; attempt < LOGIN_LIMIT; attempt += 1) {
      await logInWithWrongPassword()
    }
  }

  async function collectStatuses(count: number, call: () => request.Test) {
    const statuses: number[] = []

    for (let attempt = 0; attempt < count; attempt += 1) {
      const response = await call()

      statuses.push(response.status)
    }

    return statuses
  }

  test('answers the login over the limit with 429 in the error envelope and Retry-After', async () => {
    await registerUser()

    const statuses = await collectStatuses(LOGIN_LIMIT, logInUser)
    const response = await logInUser()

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
    await registerUser()
    await exhaustLogins()
    vi.mocked(verify).mockClear()

    const response = await logInUser()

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
    await registerUser()
    vi.useFakeTimers({ toFake: ['Date'] })
    await exhaustLogins()

    const refused = await collectStatuses(3, logInUser)

    vi.setSystemTime(Date.now() + LOGIN_WINDOW_MS - ONE_SECOND_MS)
    const almost = await logInUser()

    vi.setSystemTime(Date.now() + 2 * ONE_SECOND_MS)
    const later = await logInUser()

    expect(refused).toEqual([429, 429, 429])
    expect(almost.status).toBe(429)
    expect(Number(almost.get('Retry-After'))).toBe(1)
    expect(later.status).toBe(200)
  })

  test('answers the registration over the limit with 429', async () => {
    const statuses = await collectStatuses(REGISTER_LIMIT + 1, registerUser)

    expect(statuses).toEqual([201, 409, 409, 429])
  })

  test('answers the refresh over the limit with 429, whatever the earlier answers were', async () => {
    const statuses = await collectStatuses(REFRESH_LIMIT + 1, refreshWith)

    expect(statuses).toEqual([...Array<number>(REFRESH_LIMIT).fill(401), 429])
  })

  test('keeps the cookie and the token when it refuses a refresh', async () => {
    const registered = await registerUser()
    const token = readRefreshToken(registered)
    await collectStatuses(REFRESH_LIMIT, refreshWith)

    const response = await refreshWith(token)

    expect(response.status).toBe(429)
    expect(response.get('Set-Cookie')).toBeUndefined()
    expect(storedRefreshTokens.get(hashToken(token))?.rotatedAt).toBeNull()
  })

  test('counts every route on its own', async () => {
    await exhaustLogins()

    const login = await logInWithWrongPassword()
    const register = await registerUser()
    const refresh = await refreshWith()

    expect(login.status).toBe(429)
    expect(register.status).toBe(201)
    expect(refresh.status).toBe(401)
  })

  test('leaves the logout and the current user unlimited', async () => {
    const registered = await registerUser()
    const { accessToken } = authResponseSchema.parse(registered.body)

    const logouts = await collectStatuses(UNLIMITED_ROUTE_CALLS, logOutWith)
    const users = await collectStatuses(UNLIMITED_ROUTE_CALLS, () =>
      request(server).get(ME_PATH).set('Authorization', `Bearer ${accessToken}`),
    )

    expect(logouts).toEqual(Array<number>(UNLIMITED_ROUTE_CALLS).fill(204))
    expect(users).toEqual(Array<number>(UNLIMITED_ROUTE_CALLS).fill(200))
  })

  test('leaves the logout and the current user open when the limited routes are exhausted', async () => {
    const registered = await registerUser()
    const { accessToken } = authResponseSchema.parse(registered.body)
    await exhaustLogins()
    await collectStatuses(REFRESH_LIMIT, refreshWith)

    const logout = await logOutWith()
    const me = await request(server)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${accessToken}`)

    expect(logout.status).toBe(204)
    expect(me.status).toBe(200)
  })
})

describe('the OpenAPI document', () => {
  test('describes the logout as an answer without a body', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[LOGOUT_PATH].post

    expect(Object.keys(responses)).toEqual(['204'])
    expect(requestBody).toBeUndefined()
    expect(security).toBeUndefined()
  })

  test('describes the answers of the refresh, which needs no body and no bearer token', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody, security } =
      response.body.paths[REFRESH_PATH].post

    expect(Object.keys(responses)).toEqual(['200', '401', '429'])
    expect(requestBody).toBeUndefined()
    expect(security).toBeUndefined()
  })

  test('describes the answers of the current user and its bearer scheme', async () => {
    const response = await request(server).get('/openapi.json')

    const { paths, components } = response.body
    const { responses, security } = paths[ME_PATH].get

    expect(Object.keys(responses)).toEqual(['200', '401'])
    expect(security).toEqual([{ bearer: [] }])
    expect(components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    })
  })

  test('describes the answers of the login', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody } = response.body.paths[LOGIN_PATH].post

    expect(Object.keys(responses)).toEqual(['200', '400', '401', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })

  test('describes the answers of the registration', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody } = response.body.paths[REGISTER_PATH].post

    expect(Object.keys(responses)).toEqual(['201', '400', '409', '429'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })
})
