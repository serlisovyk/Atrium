import type { INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import { verify } from 'argon2'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  errorResponseSchema,
  passwordResetLinkResponseSchema,
  passwordResetStatusResponseSchema,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'
import { hashToken } from '@shared/utils'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const UNKNOWN_ID = '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'

const SESSION_ID = '0195d6c0-0000-7000-8000-000000000002'

const NEW_PASSWORD = 'battery staple correct'

const RESET_LIMIT = 10

const RETRY_AFTER_PATTERN = /^\d+$/

const ONE_HOUR_MS = 60 * 60 * 1000

function resetLinkPath(id: string) {
  return `/api/v1/admin/users/${id}/reset-link`
}

function resetPath(token: string) {
  return `/api/v1/password-reset/${token}`
}

interface StoredUser {
  id: string
  email: string
  passwordHash: string
  bannedAt: Date | null
}

interface StoredLink {
  userId: string
  tokenHash: string
  expiresAt: Date
  usedAt: Date | null
}

interface LinkWhere {
  tokenHash?: string
  userId?: string
  usedAt: null
  expiresAt?: { gt: Date }
}

const storedUsers = new Map<string, StoredUser>()

const storedLinks = new Map<string, StoredLink>()

function matches(link: StoredLink, where: LinkWhere) {
  return (
    (where.tokenHash === undefined || link.tokenHash === where.tokenHash) &&
    (where.userId === undefined || link.userId === where.userId) &&
    link.usedAt === null &&
    (where.expiresAt === undefined || link.expiresAt > where.expiresAt.gt)
  )
}

const fakeClient = {
  user: {
    findUnique: vi.fn(({ where }: { where: { id: string } }) =>
      Promise.resolve(storedUsers.get(where.id) ?? null),
    ),
    update: vi.fn(
      ({
        where,
        data,
      }: {
        where: { id: string }
        data: { passwordHash: string }
      }) => {
        const user = storedUsers.get(where.id)

        if (user) user.passwordHash = data.passwordHash

        return Promise.resolve(user)
      },
    ),
  },
  passwordResetLink: {
    create: vi.fn(
      ({
        data,
      }: {
        data: { userId: string; tokenHash: string; expiresAt: Date }
      }) => {
        storedLinks.set(data.tokenHash, { ...data, usedAt: null })

        return Promise.resolve({ expiresAt: data.expiresAt })
      },
    ),
    deleteMany: vi.fn(({ where }: { where: LinkWhere }) => {
      let count = 0

      for (const [key, link] of storedLinks) {
        if (!matches(link, where)) continue

        storedLinks.delete(key)
        count += 1
      }

      return Promise.resolve({ count })
    }),
    findFirst: vi.fn(({ where }: { where: LinkWhere }) => {
      const link = [...storedLinks.values()].find((item) => matches(item, where))

      return Promise.resolve(link ? { ...link, id: link.tokenHash } : null)
    }),
    updateMany: vi.fn(
      ({ where, data }: { where: LinkWhere; data: { usedAt: Date } }) => {
        const link = [...storedLinks.values()].find((item) => matches(item, where))

        if (link) link.usedAt = data.usedAt

        return Promise.resolve({ count: link ? 1 : 0 })
      },
    ),
  },
  refreshToken: {
    deleteMany: vi.fn((_arguments: { where: { userId: string } }) =>
      Promise.resolve({ count: 2 }),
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

async function createApp(adminEmail: string | null) {
  const baseModule = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)
    .compile()

  const baseConfig = baseModule.get(ConfigService)

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)
    .overrideProvider(ConfigService)
    .useValue({
      get: (key: string) => {
        if (key === 'auth.adminEmail') return adminEmail

        return baseConfig.get(key)
      },
    })
    .compile()

  const nestApp = moduleRef.createNestApplication()
  nestApp.useLogger(false)
  setupApp(nestApp)
  await nestApp.init()

  jwtService = nestApp.get(JwtService, { strict: false })
  server = nestApp.getHttpServer()

  return nestApp
}

async function makeLink(userId: string | null, id = ADA_ID) {
  const call = request(server).post(resetLinkPath(id))

  if (!userId) return call

  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return call.set('Authorization', `Bearer ${token}`)
}

async function makeToken() {
  const response = await makeLink(ADMIN_ID)

  return passwordResetLinkResponseSchema.parse(response.body).token
}

function checkLink(token: string) {
  return request(server).get(resetPath(token))
}

function resetWith(token: string, body: object = { password: NEW_PASSWORD }) {
  return request(server).post(resetPath(token)).send(body)
}

function storeLink(token: string, changes: Partial<StoredLink> = {}) {
  const tokenHash = hashToken(token)

  storedLinks.set(tokenHash, {
    userId: ADA_ID,
    tokenHash,
    expiresAt: new Date(Date.now() + ONE_HOUR_MS),
    usedAt: null,
    ...changes,
  })
}

beforeEach(async () => {
  storedUsers.clear()
  storedLinks.clear()
  storedUsers.set(ADMIN_ID, {
    id: ADMIN_ID,
    email: ADMIN_EMAIL,
    passwordHash: 'admin-hash',
    bannedAt: null,
  })
  storedUsers.set(ADA_ID, {
    id: ADA_ID,
    email: 'ada@example.com',
    passwordHash: 'old-hash',
    bannedAt: null,
  })
  throttlerStorage.onApplicationShutdown()

  for (const model of [fakeClient.passwordResetLink, fakeClient.user]) {
    for (const mock of Object.values(model)) mock.mockClear()
  }

  fakeClient.refreshToken.deleteMany.mockClear()
  fakePrisma.$transaction.mockClear()

  app = await createApp(ADMIN_EMAIL)
})

afterEach(() => app.close())

describe('POST /api/v1/admin/users/:id/reset-link', () => {
  test('answers 201 with the token and an expiry 24 hours ahead', async () => {
    const response = await makeLink(ADMIN_ID)

    const { token, expiresAt } = passwordResetLinkResponseSchema.parse(response.body)
    const expiresIn = Date.parse(expiresAt) - Date.now()

    expect(response.status).toBe(201)
    expect(token.length).toBeGreaterThanOrEqual(32)
    expect(expiresIn).toBeGreaterThan(24 * ONE_HOUR_MS - 5000)
    expect(expiresIn).toBeLessThanOrEqual(24 * ONE_HOUR_MS)
  })

  test('stores the hash of the token and the token nowhere', async () => {
    const token = await makeToken()

    expect(fakeClient.passwordResetLink.create).toHaveBeenCalledWith({
      data: {
        userId: ADA_ID,
        tokenHash: hashToken(token),
        expiresAt: expect.any(Date),
      },
      select: { expiresAt: true },
    })
    expect(JSON.stringify([...storedLinks.values()])).not.toContain(token)
  })

  test('gives a different token every time and drops the older unused links of the account', async () => {
    const first = await makeToken()
    const second = await makeToken()

    expect(second).not.toBe(first)
    expect(fakeClient.passwordResetLink.deleteMany).toHaveBeenCalledWith({
      where: { userId: ADA_ID, usedAt: null },
    })
    expect((await checkLink(first)).status).toBe(404)
    expect((await checkLink(second)).status).toBe(200)
  })

  test('leaves the links of another account alone', async () => {
    storeLink('grace-token', { userId: UNKNOWN_ID })

    await makeToken()

    expect((await checkLink('grace-token')).status).toBe(200)
  })

  test('works in one transaction', async () => {
    await makeToken()

    expect(fakePrisma.$transaction).toHaveBeenCalledTimes(1)
  })

  test('gives a banned account a link and does not lift the ban', async () => {
    const ada = storedUsers.get(ADA_ID)

    if (ada) ada.bannedAt = new Date()

    const response = await makeLink(ADMIN_ID)

    expect(response.status).toBe(201)
    expect(storedUsers.get(ADA_ID)?.bannedAt).not.toBeNull()
  })

  test('gives the admin a link for their own account', async () => {
    const response = await makeLink(ADMIN_ID, ADMIN_ID)

    expect(response.status).toBe(201)
  })

  test('answers 404 for an unknown account and stores no link', async () => {
    const response = await makeLink(ADMIN_ID, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(fakeClient.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 400 for an id that is not an id', async () => {
    const response = await makeLink(ADMIN_ID, 'ada')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(fakeClient.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 to an account that is not the admin and stores no link', async () => {
    const response = await makeLink(ADA_ID, ADA_ID)

    expect(response.status).toBe(404)
    expect(fakeClient.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 404 to everyone when no admin is configured', async () => {
    await app.close()
    app = await createApp(null)

    const response = await makeLink(ADMIN_ID)

    expect(response.status).toBe(404)
    expect(fakeClient.passwordResetLink.create).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await makeLink(null)

    expect(response.status).toBe(401)
    expect(fakeClient.passwordResetLink.create).not.toHaveBeenCalled()
  })
})

describe('GET /api/v1/password-reset/:token', () => {
  test('answers 200 with the expiry of a valid link and never the token', async () => {
    const token = await makeToken()

    const response = await checkLink(token)

    expect(response.status).toBe(200)
    expect(passwordResetStatusResponseSchema.parse(response.body).expiresAt).toMatch(
      /Z$/,
    )
    expect(JSON.stringify(response.body)).not.toContain(token)
  })

  test('changes nothing', async () => {
    const token = await makeToken()

    await checkLink(token)
    await checkLink(token)

    expect(fakeClient.passwordResetLink.updateMany).not.toHaveBeenCalled()
    expect((await checkLink(token)).status).toBe(200)
  })

  test('gives the unknown, the expired and the used link one and the same answer', async () => {
    storeLink('expired-token', { expiresAt: new Date(Date.now() - 1000) })
    storeLink('used-token', { usedAt: new Date() })

    const unknown = await checkLink('unknown-token')
    const expired = await checkLink('expired-token')
    const used = await checkLink('used-token')

    expect([unknown.status, expired.status, used.status]).toEqual([404, 404, 404])
    expect(expired.body).toEqual(unknown.body)
    expect(used.body).toEqual(unknown.body)
    expect(errorResponseSchema.parse(unknown.body).error.code).toBe('NOT_FOUND')
  })

  test('never puts the token in the error', async () => {
    const response = await checkLink('secret-looking-token')

    expect(JSON.stringify(response.body)).not.toContain('secret-looking-token')
  })

  test('refuses the eleventh request from one address with 429 and Retry-After', async () => {
    const statuses: number[] = []

    for (let attempt = 0; attempt < RESET_LIMIT; attempt += 1) {
      statuses.push((await checkLink('unknown-token')).status)
    }

    const refused = await checkLink('unknown-token')

    expect(statuses).toEqual(Array<number>(RESET_LIMIT).fill(404))
    expect(refused.status).toBe(429)
    expect(refused.body.error.code).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
  })
})

describe('POST /api/v1/password-reset/:token', () => {
  test('answers 204 without a body and stores a hash of the new password', async () => {
    const token = await makeToken()

    const response = await resetWith(token)

    const { passwordHash } = storedUsers.get(ADA_ID) ?? { passwordHash: '' }

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(passwordHash).not.toContain(NEW_PASSWORD)
    expect(await verify(passwordHash, NEW_PASSWORD)).toBe(true)
  })

  test('marks the link used and closes every session of the account in one transaction', async () => {
    const token = await makeToken()
    fakePrisma.$transaction.mockClear()

    await resetWith(token)

    expect(fakePrisma.$transaction).toHaveBeenCalledTimes(1)
    expect(fakeClient.passwordResetLink.updateMany).toHaveBeenCalledWith({
      where: {
        tokenHash: hashToken(token),
        usedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { usedAt: expect.any(Date) },
    })
    expect(fakeClient.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: ADA_ID },
    })
  })

  test('answers a second use like an unknown link and changes nothing', async () => {
    const token = await makeToken()
    await resetWith(token)
    fakeClient.user.update.mockClear()
    fakeClient.refreshToken.deleteMany.mockClear()

    const second = await resetWith(token, { password: 'another password' })
    const unknown = await resetWith('unknown-token')

    expect(second.status).toBe(404)
    expect(second.body).toEqual(unknown.body)
    expect(fakeClient.user.update).not.toHaveBeenCalled()
    expect(fakeClient.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers an expired link like an unknown one and changes nothing', async () => {
    storeLink('expired-token', { expiresAt: new Date(Date.now() - 1000) })

    const expired = await resetWith('expired-token')
    const unknown = await resetWith('unknown-token')

    expect(expired.status).toBe(404)
    expect(expired.body).toEqual(unknown.body)
    expect(storedUsers.get(ADA_ID)?.passwordHash).toBe('old-hash')
    expect(fakeClient.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('lets exactly one of two parallel requests through', async () => {
    const token = await makeToken()

    const answers = await Promise.all([resetWith(token), resetWith(token)])

    expect(answers.map(({ status }) => status).sort()).toEqual([204, 404])
    expect(fakeClient.refreshToken.deleteMany).toHaveBeenCalledTimes(1)
  })

  test.each([
    ['no password', {}],
    ['an empty password', { password: '' }],
    ['a password of 7 characters', { password: 'x'.repeat(7) }],
    ['a password of 129 characters', { password: 'x'.repeat(129) }],
  ])(
    'answers 400 with the password field for %s and keeps the link',
    async (_label, body) => {
      const token = await makeToken()

      const response = await resetWith(token, body)

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('VALIDATION_FAILED')
      expect(response.body.error.details).toHaveProperty('password')
      expect(fakeClient.passwordResetLink.updateMany).not.toHaveBeenCalled()
      expect((await checkLink(token)).status).toBe(200)
    },
  )

  test('refuses the eleventh request from one address with 429 and changes nothing', async () => {
    const token = await makeToken()

    for (let attempt = 0; attempt < RESET_LIMIT; attempt += 1) {
      await resetWith(token, {})
    }

    const refused = await resetWith(token)

    expect(refused.status).toBe(429)
    expect(refused.body.error.code).toBe('TOO_MANY_REQUESTS')
    expect(refused.get('Retry-After')).toMatch(RETRY_AFTER_PATTERN)
    expect(storedUsers.get(ADA_ID)?.passwordHash).toBe('old-hash')
  })
})

describe('the OpenAPI document of the password reset', () => {
  test('describes the three routes with their answers', async () => {
    const { body } = await request(server).get('/openapi.json')

    const makeDocs = body.paths[resetLinkPath('{id}')].post
    const checkDocs = body.paths[resetPath('{token}')].get
    const resetDocs = body.paths[resetPath('{token}')].post

    expect(Object.keys(makeDocs.responses)).toEqual(['201', '400', '401', '404'])
    expect(makeDocs.security).toEqual([{ bearer: [] }])
    expect(Object.keys(checkDocs.responses)).toEqual(['200', '404', '429'])
    expect(checkDocs.security).toBeUndefined()
    expect(Object.keys(resetDocs.responses)).toEqual(['204', '400', '404', '429'])
    expect(resetDocs.security).toBeUndefined()
  })
})
