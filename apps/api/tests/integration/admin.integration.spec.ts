import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { adminUsersResponseSchema, authResponseSchema } from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

const EMAIL_DOMAIN = '@admin-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() => {
  vi.stubEnv('ADMIN_EMAIL', 'Admin@Admin-Integration.test')
})

const REGISTER_PATH = '/api/v1/auth/register'

const USERS_PATH = '/api/v1/admin/users'

const PASSWORD = 'correct horse battery'

const throttlerStorage = new ThrottlerStorageService()

let app: INestApplication
let prisma: PrismaService
let server: App

function uniqueEmail(prefix = 'user') {
  return `${prefix}-${crypto.randomUUID()}${EMAIL_DOMAIN}`
}

async function register(email: string, name = 'Ada Lovelace') {
  const response = await request(server)
    .post(REGISTER_PATH)
    .send({ email, name, password: PASSWORD })

  return authResponseSchema.parse(response.body)
}

async function createUser(prefix: string, name = 'Ada Lovelace') {
  return prisma.user.create({
    data: { email: uniqueEmail(prefix), name, passwordHash: 'unused' },
  })
}

function getUsers(accessToken: string, query = '') {
  return request(server)
    .get(`${USERS_PATH}?searchTerm=${EMAIL_DOMAIN}${query}`)
    .set('Authorization', `Bearer ${accessToken}`)
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)
    .compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  prisma = app.get(PrismaService)
  server = app.getHttpServer()
})

beforeEach(async () => {
  throttlerStorage.onApplicationShutdown()
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
})

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
  await app.close()
})

describe('GET /api/v1/admin/users on PostgreSQL', () => {
  async function registerAdmin() {
    return register(ADMIN_EMAIL, 'Server Admin')
  }

  test('lists the accounts newest first, the admin among them', async () => {
    const admin = await registerAdmin()
    const first = await createUser('first')
    const second = await createUser('second')

    const response = await getUsers(admin.accessToken)

    const { users, total } = adminUsersResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(total).toBe(3)
    expect(users.map(({ id }) => id)).toEqual([second.id, first.id, admin.user.id])
  })

  test('shows the ban of an account and leaves the others unbanned', async () => {
    const admin = await registerAdmin()
    const banned = await createUser('banned')

    await prisma.user.update({
      where: { id: banned.id },
      data: { bannedAt: new Date('2026-12-06T09:30:00.000Z'), banReason: 'Spam' },
    })

    const response = await getUsers(admin.accessToken)

    const { users } = adminUsersResponseSchema.parse(response.body)

    expect(users[0]).toMatchObject({
      id: banned.id,
      bannedAt: '2026-12-06T09:30:00.000Z',
      banReason: 'Spam',
    })
    expect(users[1]).toMatchObject({ bannedAt: null, banReason: null })
  })

  test('searches the email and the name in any letter case', async () => {
    const admin = await registerAdmin()
    const byName = await createUser('plain', 'Grace Zorblax')
    await createUser('other', 'Alan Turing')
    const byEmail = await createUser('Zorblax', 'Someone Else')

    const response = await request(server)
      .get(`${USERS_PATH}?searchTerm=%20ZORBLAX%20`)
      .set('Authorization', `Bearer ${admin.accessToken}`)

    const { users, total } = adminUsersResponseSchema.parse(response.body)

    expect(total).toBe(2)
    expect(users.map(({ id }) => id)).toEqual([byEmail.id, byName.id])
  })

  test('takes the percent sign and the underscore as plain characters', async () => {
    const admin = await registerAdmin()
    await createUser('a_b')
    await createUser('axb')

    const underscore = await request(server)
      .get(`${USERS_PATH}?searchTerm=a_b-`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
    const percent = await request(server)
      .get(`${USERS_PATH}?searchTerm=%25`)
      .set('Authorization', `Bearer ${admin.accessToken}`)

    expect(adminUsersResponseSchema.parse(underscore.body).total).toBe(1)
    expect(adminUsersResponseSchema.parse(percent.body).total).toBe(0)
  })

  test('pages through the accounts with the real total', async () => {
    const admin = await registerAdmin()
    const first = await createUser('first')
    const second = await createUser('second')

    const firstPage = await getUsers(admin.accessToken, '&pageSize=2')
    const secondPage = await getUsers(admin.accessToken, '&pageSize=2&page=2')
    const pastEnd = await getUsers(admin.accessToken, '&pageSize=2&page=3')

    const one = adminUsersResponseSchema.parse(firstPage.body)
    const two = adminUsersResponseSchema.parse(secondPage.body)
    const none = adminUsersResponseSchema.parse(pastEnd.body)

    expect(one.users.map(({ id }) => id)).toEqual([second.id, first.id])
    expect(two.users.map(({ id }) => id)).toEqual([admin.user.id])
    expect([one.total, two.total, none.total]).toEqual([3, 3, 3])
    expect(none.users).toEqual([])
  })

  test('answers 404 to an account that is not the admin', async () => {
    await registerAdmin()
    const user = await register(uniqueEmail())

    const response = await getUsers(user.accessToken)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('NOT_FOUND')
  })

  test('shows accounts only: no workspace data and no path to it', async () => {
    const admin = await registerAdmin()
    const owner = await register(uniqueEmail('owner'))

    const created = await request(server)
      .post('/api/v1/workspaces')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        name: 'Private team',
        slug: `private-${crypto.randomUUID().slice(0, 8)}`,
      })

    const workspace = await request(server)
      .get(`/api/v1/workspaces/${created.body.workspace.slug}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
    const list = await getUsers(admin.accessToken)

    expect(workspace.status).toBe(404)
    expect(JSON.stringify(list.body)).not.toContain('Private team')
    expect(Object.keys(list.body.users[0])).toEqual([
      'id',
      'email',
      'name',
      'createdAt',
      'bannedAt',
      'banReason',
    ])
  })
})
