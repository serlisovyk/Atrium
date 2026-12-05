import type { INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  adminUserResponseSchema,
  adminUsersResponseSchema,
  errorResponseSchema,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { Prisma, PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const USERS_PATH = '/api/v1/admin/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const SESSION_ID = '0195d6c0-0000-7000-8000-000000000002'

const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  createdAt: true,
  bannedAt: true,
  banReason: true,
}

interface StoredUser {
  id: string
  email: string
  name: string
  language: string
  theme: string
}

interface FindManyArguments {
  where?: object
  select: object
  orderBy: object
  skip: number
  take: number
}

const storedUsers = new Map<string, StoredUser>()

const listedRows = [
  {
    id: ADA_ID,
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    createdAt: new Date('2026-12-05T10:00:00.000Z'),
    bannedAt: null,
    banReason: null,
  },
  {
    id: '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33',
    email: 'grace@example.com',
    name: 'Grace Hopper',
    createdAt: new Date('2026-12-04T10:00:00.000Z'),
    bannedAt: new Date('2026-12-06T09:30:00.000Z'),
    banReason: 'Spam',
  },
]

interface UpdateArguments {
  where: { id: string }
  data: { bannedAt: Date | null; banReason: string | null }
  select: object
}

const bannedRow = {
  ...listedRows[0],
  id: ADA_ID,
  email: 'ada@example.com',
}

const fakeClient = {
  user: {
    update: vi.fn(({ where, data }: UpdateArguments) => {
      if (where.id !== ADA_ID) {
        return Promise.reject(
          new Prisma.PrismaClientKnownRequestError('Record not found', {
            code: 'P2025',
            clientVersion: 'test',
          }),
        )
      }

      return Promise.resolve({ ...bannedRow, ...data })
    }),
  },
  refreshToken: {
    deleteMany: vi.fn((_arguments: { where: { userId: string } }) =>
      Promise.resolve({ count: 2 }),
    ),
  },
}

const fakePrisma = {
  $transaction: vi.fn(<T>(run: (client: typeof fakeClient) => Promise<T>) =>
    run(fakeClient),
  ),
  user: {
    ...fakeClient.user,
    findUnique: vi.fn(({ where }: { where: { id: string } }) =>
      Promise.resolve(storedUsers.get(where.id) ?? null),
    ),
    findMany: vi.fn((_arguments: FindManyArguments) => Promise.resolve(listedRows)),
    count: vi.fn((_arguments: { where?: object }) => Promise.resolve(41)),
  },
}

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

async function post(userId: string | null, path: string, body?: object) {
  const call = request(server).post(path).send(body)

  if (!userId) return call

  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return call.set('Authorization', `Bearer ${token}`)
}

function banAs(
  userId: string | null,
  id: string,
  body: object = { reason: 'Spam' },
) {
  return post(userId, `${USERS_PATH}/${id}/ban`, body)
}

function unbanAs(userId: string | null, id: string) {
  return post(userId, `${USERS_PATH}/${id}/unban`)
}

async function getUsers(userId: string | null = ADMIN_ID, query = '') {
  const call = request(server).get(`${USERS_PATH}${query}`)

  if (!userId) return call

  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return call.set('Authorization', `Bearer ${token}`)
}

function storeUser(id: string, email: string) {
  storedUsers.set(id, { id, email, name: 'Name', language: 'uk', theme: 'system' })
}

beforeEach(() => {
  storedUsers.clear()
  storeUser(ADMIN_ID, ADMIN_EMAIL)
  storeUser(ADA_ID, 'ada@example.com')
  fakePrisma.user.findMany.mockClear()
  fakePrisma.user.count.mockClear()
  fakeClient.user.update.mockClear()
  fakeClient.refreshToken.deleteMany.mockClear()
})

afterEach(() => app.close())

describe('the server admin guard', () => {
  test('lets the account of ADMIN_EMAIL in', async () => {
    app = await createApp(ADMIN_EMAIL)

    const response = await getUsers(ADMIN_ID)

    expect(response.status).toBe(200)
  })

  test('answers another account 404 NOT_FOUND and reads no accounts', async () => {
    app = await createApp(ADMIN_EMAIL)

    const response = await getUsers(ADA_ID)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(fakePrisma.user.findMany).not.toHaveBeenCalled()
  })

  test('answers every account 404 when no admin is configured', async () => {
    app = await createApp(null)

    const admin = await getUsers(ADMIN_ID)
    const ada = await getUsers(ADA_ID)

    expect(admin.status).toBe(404)
    expect(ada.status).toBe(404)
    expect(fakePrisma.user.findMany).not.toHaveBeenCalled()
  })

  test('answers 404 when the account of a valid token no longer exists', async () => {
    app = await createApp(ADMIN_EMAIL)
    storedUsers.delete(ADMIN_ID)

    const response = await getUsers(ADMIN_ID)

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token and with a bad one', async () => {
    app = await createApp(ADMIN_EMAIL)

    const missing = await getUsers(null)
    const bad = await request(server)
      .get(USERS_PATH)
      .set('Authorization', 'Bearer not-a-jwt')

    expect(missing.status).toBe(401)
    expect(bad.status).toBe(401)
  })
})

describe('GET /api/v1/admin/users', () => {
  beforeEach(async () => {
    app = await createApp(ADMIN_EMAIL)
  })

  test('answers a page of accounts with the ban fields and the total', async () => {
    const response = await getUsers()

    expect(response.status).toBe(200)
    expect(adminUsersResponseSchema.parse(response.body)).toEqual({
      users: [
        {
          id: ADA_ID,
          email: 'ada@example.com',
          name: 'Ada Lovelace',
          createdAt: '2026-12-05T10:00:00.000Z',
          bannedAt: null,
          banReason: null,
        },
        {
          id: '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33',
          email: 'grace@example.com',
          name: 'Grace Hopper',
          createdAt: '2026-12-04T10:00:00.000Z',
          bannedAt: '2026-12-06T09:30:00.000Z',
          banReason: 'Spam',
        },
      ],
      total: 41,
      page: 1,
      pageSize: 20,
    })
  })

  test('asks for the first 20 accounts, newest first, with the listed fields only', async () => {
    await getUsers()

    expect(fakePrisma.user.findMany).toHaveBeenCalledWith({
      where: undefined,
      select: ADMIN_USER_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: 0,
      take: 20,
    })
  })

  test('skips the earlier pages', async () => {
    const response = await getUsers(ADMIN_ID, '?page=3&pageSize=10')

    expect(response.body).toMatchObject({ page: 3, pageSize: 10 })
    expect(fakePrisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    )
  })

  test('searches the email and the name in any letter case, and counts the same match', async () => {
    await getUsers(ADMIN_ID, '?searchTerm=%20Ada%20')

    const where = {
      OR: [
        { email: { contains: 'Ada', mode: 'insensitive' } },
        { name: { contains: 'Ada', mode: 'insensitive' } },
      ],
    }

    expect(fakePrisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    )
    expect(fakePrisma.user.count).toHaveBeenCalledWith({ where })
  })

  test('treats a blank search as no search', async () => {
    await getUsers(ADMIN_ID, '?searchTerm=%20%20')

    expect(fakePrisma.user.count).toHaveBeenCalledWith({ where: undefined })
  })

  test.each([
    ['page=0', 'page'],
    ['page=10001', 'page'],
    ['page=abc', 'page'],
    ['pageSize=0', 'pageSize'],
    ['pageSize=101', 'pageSize'],
    [`searchTerm=${'x'.repeat(101)}`, 'searchTerm'],
  ])('answers 400 for %s and names the field', async (query, field) => {
    const response = await getUsers(ADMIN_ID, `?${query}`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
    expect(fakePrisma.user.findMany).not.toHaveBeenCalled()
  })

  test('leaves no password hash in the answer', async () => {
    const response = await getUsers()

    expect(JSON.stringify(response.body)).not.toMatch(/password/i)
  })
})

describe('POST /api/v1/admin/users/:id/ban', () => {
  beforeEach(async () => {
    app = await createApp(ADMIN_EMAIL)
  })

  test('answers 200 with the banned account, its time and its reason', async () => {
    const response = await banAs(ADMIN_ID, ADA_ID, { reason: '  Spam  ' })

    const { user } = adminUserResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(user.id).toBe(ADA_ID)
    expect(user.banReason).toBe('Spam')
    expect(Date.now() - Date.parse(user.bannedAt ?? '')).toBeLessThan(5000)
  })

  test('stores the time and the trimmed reason and asks for the listed fields only', async () => {
    await banAs(ADMIN_ID, ADA_ID, { reason: '  Spam  ' })

    expect(fakeClient.user.update).toHaveBeenCalledWith({
      where: { id: ADA_ID },
      data: { bannedAt: expect.any(Date), banReason: 'Spam' },
      select: ADMIN_USER_SELECT,
    })
  })

  test('closes every session of the account in the same transaction', async () => {
    await banAs(ADMIN_ID, ADA_ID)

    expect(fakePrisma.$transaction).toHaveBeenCalled()
    expect(fakeClient.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: ADA_ID },
    })
  })

  test('answers 200 again for an account that is banned already', async () => {
    const first = await banAs(ADMIN_ID, ADA_ID)
    const second = await banAs(ADMIN_ID, ADA_ID, { reason: 'Another reason' })

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(second.body.user.banReason).toBe('Another reason')
  })

  test('answers 400 CANNOT_BAN_SELF for the admin and changes nothing', async () => {
    const response = await banAs(ADMIN_ID, ADMIN_ID)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'CANNOT_BAN_SELF',
    )
    expect(fakeClient.user.update).not.toHaveBeenCalled()
    expect(fakeClient.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers 404 for an unknown account and closes no session', async () => {
    const response = await banAs(ADMIN_ID, '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33')

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('NOT_FOUND')
    expect(fakeClient.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers 400 for an id that is not an id', async () => {
    const response = await banAs(ADMIN_ID, 'ada')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_FAILED')
    expect(fakeClient.user.update).not.toHaveBeenCalled()
  })

  test.each([
    ['no reason', {}],
    ['an empty reason', { reason: '' }],
    ['a blank reason', { reason: '   ' }],
    ['a reason over 500 characters', { reason: 'r'.repeat(501) }],
  ])('answers 400 with the reason field for %s', async (_label, body) => {
    const response = await banAs(ADMIN_ID, ADA_ID, body)

    expect(response.status).toBe(400)
    expect(response.body.error.details).toHaveProperty('reason')
    expect(fakeClient.user.update).not.toHaveBeenCalled()
  })

  test('answers 404 to an account that is not the admin and bans no one', async () => {
    const response = await banAs(ADA_ID, ADMIN_ID)

    expect(response.status).toBe(404)
    expect(fakeClient.user.update).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await banAs(null, ADA_ID)

    expect(response.status).toBe(401)
    expect(fakeClient.user.update).not.toHaveBeenCalled()
  })
})

describe('POST /api/v1/admin/users/:id/unban', () => {
  beforeEach(async () => {
    app = await createApp(ADMIN_EMAIL)
  })

  test('answers 200 and clears the time and the reason', async () => {
    const response = await unbanAs(ADMIN_ID, ADA_ID)

    expect(response.status).toBe(200)
    expect(adminUserResponseSchema.parse(response.body).user).toMatchObject({
      id: ADA_ID,
      bannedAt: null,
      banReason: null,
    })
    expect(fakeClient.user.update).toHaveBeenCalledWith({
      where: { id: ADA_ID },
      data: { bannedAt: null, banReason: null },
      select: ADMIN_USER_SELECT,
    })
  })

  test('answers 200 again for an account that is not banned', async () => {
    const first = await unbanAs(ADMIN_ID, ADA_ID)
    const second = await unbanAs(ADMIN_ID, ADA_ID)

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
  })

  test('does not open a session', async () => {
    await unbanAs(ADMIN_ID, ADA_ID)

    expect(fakeClient.refreshToken.deleteMany).not.toHaveBeenCalled()
  })

  test('answers 404 for an unknown account', async () => {
    const response = await unbanAs(ADMIN_ID, '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33')

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('NOT_FOUND')
  })

  test('answers 404 to an account that is not the admin', async () => {
    const response = await unbanAs(ADA_ID, ADA_ID)

    expect(response.status).toBe(404)
    expect(fakeClient.user.update).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await unbanAs(null, ADA_ID)

    expect(response.status).toBe(401)
  })
})

describe('the admin routes when no admin is configured', () => {
  test('answers 404 to ban and unban, whoever asks', async () => {
    app = await createApp(null)

    const ban = await banAs(ADMIN_ID, ADA_ID)
    const unban = await unbanAs(ADMIN_ID, ADA_ID)

    expect(ban.status).toBe(404)
    expect(unban.status).toBe(404)
    expect(fakeClient.user.update).not.toHaveBeenCalled()
  })
})
