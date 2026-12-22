import type { INestApplication } from '@nestjs/common'
import type request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { adminUsersResponseSchema, authResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import { REFRESH_COOKIE_NAME, type ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@admin-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() => vi.stubEnv('ADMIN_EMAILS', 'Admin@Admin-Integration.test'))

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { uniqueEmail, logIn, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function register(email: string, name = USER_NAME) {
  const response = await api.anonymous.post(API_ROUTES.auth.register, {
    email,
    name,
    password: PASSWORD,
  })

  return authResponseSchema.parse(response.body)
}

async function createUser(prefix: string, name = USER_NAME) {
  return prisma.db.user.create({
    data: { email: uniqueEmail(prefix), name, passwordHash: 'unused' },
  })
}

function getUsers(accessToken: string, query = '') {
  return api
    .withToken(accessToken)
    .get(`${API_ROUTES.admin.users}?searchTerm=${EMAIL_DOMAIN}${query}`)
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

beforeEach(async () => {
  await resetRedisRateLimits()
  await deleteTestData()
})

afterAll(async () => {
  await deleteTestData()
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

    await prisma.db.user.update({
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

    const response = await api
      .withToken(admin.accessToken)
      .get(`${API_ROUTES.admin.users}?searchTerm=%20ZORBLAX%20`)

    const { users, total } = adminUsersResponseSchema.parse(response.body)

    expect(total).toBe(2)
    expect(users.map(({ id }) => id)).toEqual([byEmail.id, byName.id])
  })

  test('takes the percent sign and the underscore as plain characters', async () => {
    const admin = await registerAdmin()
    await createUser('a_b')
    await createUser('axb')

    const underscore = await api
      .withToken(admin.accessToken)
      .get(`${API_ROUTES.admin.users}?searchTerm=a_b-`)
    const percent = await api
      .withToken(admin.accessToken)
      .get(`${API_ROUTES.admin.users}?searchTerm=%25`)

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
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('shows accounts only: no workspace data and no path to it', async () => {
    const admin = await registerAdmin()
    const owner = await register(uniqueEmail('owner'))

    const createResponse = await api
      .withToken(owner.accessToken)
      .post(API_ROUTES.workspaces, {
        name: 'Private team',
        slug: `private-${crypto.randomUUID().slice(0, 8)}`,
      })

    const workspace = await api
      .withToken(admin.accessToken)
      .get(API_ROUTES.workspace(createResponse.body.workspace.slug).root)
    const list = await getUsers(admin.accessToken)

    expect(workspace.status).toBe(404)
    expect(JSON.stringify(list.body)).not.toContain('Private team')
    expect(Object.keys(list.body.users[0])).toEqual([
      'id',
      'email',
      'name',
      'avatarUrl',
      'createdAt',
      'bannedAt',
      'banReason',
    ])
  })
})

describe('ban and unban on PostgreSQL', () => {
  function readRefreshCookie(response: request.Response) {
    const cookie = response
      .get('Set-Cookie')
      ?.find((item) => item.startsWith(`${REFRESH_COOKIE_NAME}=`))

    return cookie?.split(';')[0] ?? ''
  }

  function banUser(accessToken: string, id: string, reason = 'Spam') {
    return api.withToken(accessToken).post(API_ROUTES.admin.banUser(id), { reason })
  }

  function unbanUser(accessToken: string, id: string) {
    return api.withToken(accessToken).post(API_ROUTES.admin.unbanUser(id))
  }

  function refreshWith(cookie: string) {
    return api.anonymous.post(API_ROUTES.auth.refresh).set('Cookie', cookie)
  }

  async function registerWithTwoSessions() {
    const email = uniqueEmail('victim')

    const registration = await api.anonymous.post(API_ROUTES.auth.register, {
      email,
      name: 'Victim',
      password: PASSWORD,
    })
    const second = await logIn(email)

    return {
      email,
      user: authResponseSchema.parse(registration.body).user,
      cookies: [readRefreshCookie(registration), readRefreshCookie(second)],
    }
  }

  test('stores the ban and shows its reason to the admin', async () => {
    const admin = await register(ADMIN_EMAIL, 'Server Admin')
    const victim = await createUser('victim')

    const response = await banUser(admin.accessToken, victim.id, 'Spam in chats')
    const list = await getUsers(admin.accessToken)

    const storedUser = await prisma.db.user.findUniqueOrThrow({
      where: { id: victim.id },
    })

    expect(response.status).toBe(200)
    expect(storedUser.bannedAt).toBeInstanceOf(Date)
    expect(storedUser.banReason).toBe('Spam in chats')
    expect(
      adminUsersResponseSchema
        .parse(list.body)
        .users.find(({ id }) => id === victim.id),
    ).toMatchObject({ banReason: 'Spam in chats' })
  })

  test('closes every session of the account and no other', async () => {
    const admin = await register(ADMIN_EMAIL, 'Server Admin')
    const victim = await registerWithTwoSessions()

    const response = await banUser(admin.accessToken, victim.user.id)

    const victimSessions = await prisma.db.refreshToken.count({
      where: { userId: victim.user.id },
    })
    const adminSessions = await prisma.db.refreshToken.count({
      where: { userId: admin.user.id },
    })

    expect(response.status).toBe(200)
    expect(victimSessions).toBe(0)
    expect(adminSessions).toBe(1)
  })

  test('refuses the login and the old cookies of a banned account', async () => {
    const admin = await register(ADMIN_EMAIL, 'Server Admin')
    const victim = await registerWithTwoSessions()

    await banUser(admin.accessToken, victim.user.id)

    const login = await logIn(victim.email)
    const refreshes = await Promise.all(victim.cookies.map(refreshWith))

    expect(login.status).toBe(401)
    expect(errorCodeOf(login)).toBe('INVALID_CREDENTIALS')
    expect(refreshes.map(({ status }) => status)).toEqual([401, 401])
  })

  test('lets an unbanned account log in again, but not with its old cookies', async () => {
    const admin = await register(ADMIN_EMAIL, 'Server Admin')
    const victim = await registerWithTwoSessions()
    await banUser(admin.accessToken, victim.user.id)

    const response = await unbanUser(admin.accessToken, victim.user.id)

    const login = await logIn(victim.email)
    const oldCookie = await refreshWith(victim.cookies[0] ?? '')
    const storedUser = await prisma.db.user.findUniqueOrThrow({
      where: { id: victim.user.id },
    })

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({ bannedAt: null, banReason: null })
    expect(login.status).toBe(200)
    expect(oldCookie.status).toBe(401)
    expect(storedUser.banReason).toBeNull()
  })

  test('bans an account again with the new reason', async () => {
    const admin = await register(ADMIN_EMAIL, 'Server Admin')
    const victim = await createUser('victim')

    await banUser(admin.accessToken, victim.id, 'First reason')
    const response = await banUser(admin.accessToken, victim.id, 'Second reason')

    expect(response.status).toBe(200)
    expect(response.body.user.banReason).toBe('Second reason')
  })

  test('does not ban the admin and leaves their session open', async () => {
    const admin = await register(ADMIN_EMAIL, 'Server Admin')

    const response = await banUser(admin.accessToken, admin.user.id)

    const storedUser = await prisma.db.user.findUniqueOrThrow({
      where: { id: admin.user.id },
    })
    const sessions = await prisma.db.refreshToken.count({
      where: { userId: admin.user.id },
    })

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('CANNOT_BAN_SELF')
    expect(storedUser.bannedAt).toBeNull()
    expect(sessions).toBe(1)
  })

  test('answers 404 for an unknown account and 400 for a malformed id', async () => {
    const admin = await register(ADMIN_EMAIL, 'Server Admin')

    const unknown = await banUser(admin.accessToken, crypto.randomUUID())
    const unknownUnban = await unbanUser(admin.accessToken, crypto.randomUUID())
    const malformed = await banUser(admin.accessToken, 'ada')

    expect(unknown.status).toBe(404)
    expect(unknownUnban.status).toBe(404)
    expect(malformed.status).toBe(400)
  })

  test('lets nobody but the admin ban an account', async () => {
    await register(ADMIN_EMAIL, 'Server Admin')
    const attacker = await register(uniqueEmail('attacker'))
    const victim = await createUser('victim')

    const response = await banUser(attacker.accessToken, victim.id)

    const storedUser = await prisma.db.user.findUniqueOrThrow({
      where: { id: victim.id },
    })

    expect(response.status).toBe(404)
    expect(storedUser.bannedAt).toBeNull()
  })
})
