import { createHash } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import { verify } from 'argon2'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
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

const ACCESS_TOKEN_LIFETIME_SECONDS = 900

const REFRESH_COOKIE_NAME = 'atrium_refresh'

const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000

const CLOCK_TOLERANCE_MS = 60_000

const REQUEST = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  password: 'correct horse battery',
}

interface StoredUser {
  id: string
  email: string
  name: string
  passwordHash: string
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

const fakePrisma = {
  refreshToken: {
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
    create: vi.fn(({ data }: { data: Omit<StoredUser, 'id'> }) => {
      if (storedUsers.has(data.email))
        return Promise.reject(
          new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
            code: 'P2002',
            clientVersion: 'test',
          }),
        )

      const user = { id: crypto.randomUUID(), ...data }

      storedUsers.set(user.email, user)

      return Promise.resolve({ id: user.id, email: user.email, name: user.name })
    }),
    findUnique: vi.fn(({ where }: { where: { email?: string; id?: string } }) => {
      const users = [...storedUsers.values()]

      const user = users.find(
        ({ id, email }) => id === where.id || email === where.email,
      )

      return Promise.resolve(user ?? null)
    }),
  },
}

let app: INestApplication
let jwtService: JwtService
let server: App

async function createApp(isProduction = false) {
  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)

  if (isProduction) {
    const baseConfig = app.get(ConfigService)

    builder.overrideProvider(ConfigService).useValue({
      get: (key: string) =>
        key === 'app.isProduction' ? isProduction : baseConfig.get(key),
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

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

beforeAll(async () => {
  app = await createApp()

  jwtService = app.get(JwtService, { strict: false })
  server = app.getHttpServer()
})

afterAll(async () => {
  await app.close()
})

beforeEach(() => {
  storedUsers.clear()
  storedRefreshTokens.clear()
  fakePrisma.user.create.mockClear()
})

describe('POST /api/v1/auth/register', () => {
  test('creates the user and answers 201 with an access token and its public fields', async () => {
    const response = await request(server).post(REGISTER_PATH).send(REQUEST)

    const { accessToken, user } = authResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(accessToken.split('.')).toHaveLength(3)
    expect(user).toMatchObject({ email: REQUEST.email, name: REQUEST.name })
    expect(Object.keys(response.body.user)).toEqual(['id', 'email', 'name'])
    expect(response.text).not.toContain(REQUEST.password)
    expect(response.text).not.toContain('argon2')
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
      expect.objectContaining({ select: { id: true, email: true, name: true } }),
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
        details: { email: 'Email is already taken' },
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
    expect(Object.keys(response.body.error.details)).toEqual(['password'])
    expect(storedUsers.size).toBe(0)
  })

  test('answers 400 with every missing field', async () => {
    const response = await request(server).post(REGISTER_PATH).send({})

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(Object.keys(response.body.error.details).sort()).toEqual([
      'email',
      'name',
      'password',
    ])
  })

  test('answers 400 for an email that is not an email', async () => {
    const response = await request(server)
      .post(REGISTER_PATH)
      .send({ ...REQUEST, email: 'ada' })

    expect(response.status).toBe(400)
    expect(Object.keys(response.body.error.details)).toEqual(['email'])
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
    expect(Object.keys(response.body.user)).toEqual(['id', 'email', 'name'])
    expect(response.text).not.toContain('argon2')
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
    expect(Object.keys(response.body.error.details).sort()).toEqual([
      'email',
      'password',
    ])
  })

  test('answers 400 for an empty password and an email that is not an email', async () => {
    const response = await request(server)
      .post(LOGIN_PATH)
      .send({ email: 'ada', password: '' })

    expect(response.status).toBe(400)
    expect(Object.keys(response.body.error.details).sort()).toEqual([
      'email',
      'password',
    ])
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
    expect(Object.keys(response.body.user)).toEqual(['id', 'email', 'name'])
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
      await signToken({ sub: user.id }, { expiresIn: -10 }),
    )

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('UNAUTHORIZED')
  })

  test('answers 401 with a token signed with another secret', async () => {
    const { user } = await logIn()
    const forged = new JwtService({
      secret: 'another-secret-of-at-least-32-characters',
    })
    const token = await forged.signAsync({ sub: user.id })

    const response = await getMe(`Bearer ${token}`)

    expect(response.status).toBe(401)
  })

  test('answers 401 with a token signed with another algorithm', async () => {
    const { user } = await logIn()

    const response = await getMe(
      await signToken({ sub: user.id }, { algorithm: 'HS512' }),
    )

    expect(response.status).toBe(401)
  })

  test.each([
    ['no subject', {}],
    ['a subject that is not a user id', { sub: 'admin' }],
  ])('answers 401 with a token with %s', async (_label, payload) => {
    const response = await getMe(await signToken(payload))

    expect(response.status).toBe(401)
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

describe('the OpenAPI document', () => {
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

    expect(Object.keys(responses)).toEqual(['200', '400', '401'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })

  test('describes the answers of the registration', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, requestBody } = response.body.paths[REGISTER_PATH].post

    expect(Object.keys(responses)).toEqual(['201', '400', '409'])
    expect(Object.keys(requestBody.content)).toEqual(['application/json'])
  })
})
