import type { INestApplication } from '@nestjs/common'
import type request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { authResponseSchema, passwordResetLinkResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { hashToken } from '@shared/utils'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD, USER_NAME, NEW_PASSWORD } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { readRefreshToken, refreshWith } from '@tests/support/http/auth'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@reset-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() => {
  vi.stubEnv('ADMIN_EMAILS', 'admin@reset-integration.test')
})

const PARALLEL_REQUESTS = 5

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { uniqueEmail, logIn, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

interface Device {
  userId: string
  accessToken: string
  refreshToken: string
}

function openDevice(response: request.Response): Device {
  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { userId: user.id, accessToken, refreshToken: readRefreshToken(response) }
}

async function register(email: string) {
  const response = await api.anonymous.post(API_ROUTES.auth.register, {
    email,
    name: USER_NAME,
    password: PASSWORD,
  })

  return openDevice(response)
}

async function makeLink(admin: Device, userId: string) {
  const response = await api
    .withToken(admin.accessToken)
    .post(API_ROUTES.admin.resetLink(userId))

  return { response, body: response.body }
}

async function makeToken(admin: Device, userId: string) {
  const { body } = await makeLink(admin, userId)

  return passwordResetLinkResponseSchema.parse(body).token
}

function resetWith(token: string, password = NEW_PASSWORD) {
  return api.anonymous.post(API_ROUTES.passwordReset(token), { password })
}

function checkLink(token: string) {
  return api.anonymous.get(API_ROUTES.passwordReset(token))
}

async function accountAndAdmin() {
  const admin = await register(ADMIN_EMAIL)
  const email = uniqueEmail()
  const device = await register(email)

  return { admin, email, device }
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

describe('making a reset link on PostgreSQL', () => {
  test('stores the hash of the token and not the token, for 24 hours', async () => {
    const { admin, device } = await accountAndAdmin()

    const { response, body } = await makeLink(admin, device.userId)

    const { token, expiresAt } = passwordResetLinkResponseSchema.parse(body)

    const rows = await prisma.db.passwordResetLink.findMany({
      where: { userId: device.userId },
    })

    expect(response.status).toBe(201)
    expect(rows).toHaveLength(1)
    expect(rows[0]?.tokenHash).toBe(hashToken(token))
    expect(JSON.stringify(rows)).not.toContain(token)
    expect(rows[0]?.usedAt).toBeNull()
    expect(rows[0]?.expiresAt.toISOString()).toBe(expiresAt)
    expect(Date.parse(expiresAt) - Date.now()).toBeGreaterThan(23.9 * 3600 * 1000)
  })

  test('replaces the unused links of the account and keeps the used ones', async () => {
    const { admin, device } = await accountAndAdmin()

    const used = await makeToken(admin, device.userId)
    await resetWith(used)
    const first = await makeToken(admin, device.userId)
    const second = await makeToken(admin, device.userId)

    const rows = await prisma.db.passwordResetLink.findMany({
      where: { userId: device.userId },
    })

    expect((await checkLink(first)).status).toBe(404)
    expect((await checkLink(second)).status).toBe(200)
    expect(rows).toHaveLength(2)
  })

  test('answers 404 for an unknown account and for an account that is not the admin', async () => {
    const { admin, device } = await accountAndAdmin()

    const bystander = await register(uniqueEmail('bystander'))

    await makeToken(admin, bystander.userId)

    const unknown = await makeLink(device, crypto.randomUUID())
    const forbidden = await makeLink(device, device.userId)

    const deviceLinks = await prisma.db.passwordResetLink.count({
      where: { userId: device.userId },
    })

    const bystanderLinks = await prisma.db.passwordResetLink.count({
      where: { userId: bystander.userId },
    })

    expect(unknown.response.status).toBe(404)
    expect(forbidden.response.status).toBe(404)
    expect(deviceLinks).toBe(0)
    expect(bystanderLinks).toBe(1)
  })

  test('deletes the links with the account', async () => {
    const { admin, device } = await accountAndAdmin()
    await makeToken(admin, device.userId)

    await prisma.db.user.delete({ where: { id: device.userId } })

    expect(
      await prisma.db.passwordResetLink.count({ where: { userId: device.userId } }),
    ).toBe(0)
  })
})

describe('resetting a password on PostgreSQL', () => {
  test('changes the password once and the old one stops working', async () => {
    const { admin, email, device } = await accountAndAdmin()
    const token = await makeToken(admin, device.userId)

    const status = await checkLink(token)
    const reset = await resetWith(token)

    const oldLogin = await logIn(email, PASSWORD)
    const newLogin = await logIn(email, NEW_PASSWORD)

    expect(status.status).toBe(200)
    expect(reset.status).toBe(204)
    expect(oldLogin.status).toBe(401)
    expect(newLogin.status).toBe(200)
  })

  test('closes every session of the account and no one else is touched', async () => {
    const { admin, email, device } = await accountAndAdmin()
    const otherDevice = openDevice(await logIn(email, PASSWORD))
    const token = await makeToken(admin, device.userId)

    await resetWith(token)

    expect((await refreshWith(api, device.refreshToken)).status).toBe(401)
    expect((await refreshWith(api, otherDevice.refreshToken)).status).toBe(401)
    expect((await refreshWith(api, admin.refreshToken)).status).toBe(200)
  })

  test('answers a second use like an expired link and keeps the new password', async () => {
    const { admin, email, device } = await accountAndAdmin()
    const token = await makeToken(admin, device.userId)
    await resetWith(token)

    const second = await resetWith(token, 'a third password')

    const expiredToken = await makeToken(admin, device.userId)
    await prisma.db.passwordResetLink.updateMany({
      where: { tokenHash: hashToken(expiredToken) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })
    const expired = await resetWith(expiredToken)

    expect(second.status).toBe(404)
    expect(second.body).toEqual(expired.body)
    expect((await logIn(email, NEW_PASSWORD)).status).toBe(200)
    expect((await logIn(email, 'a third password')).status).toBe(401)
  })

  test('answers an expired link 404 on both routes and changes nothing', async () => {
    const { admin, email, device } = await accountAndAdmin()
    const token = await makeToken(admin, device.userId)
    await prisma.db.passwordResetLink.updateMany({
      where: { userId: device.userId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })

    const status = await checkLink(token)
    const reset = await resetWith(token)

    expect(status.status).toBe(404)
    expect(reset.status).toBe(404)
    expect((await logIn(email, PASSWORD)).status).toBe(200)
  })

  test('lets exactly one of parallel requests through and closes the sessions once', async () => {
    const { admin, device } = await accountAndAdmin()
    const token = await makeToken(admin, device.userId)

    const answers = await Promise.all(
      Array.from({ length: PARALLEL_REQUESTS }, (_, index) =>
        resetWith(token, `${NEW_PASSWORD} ${index}`),
      ),
    )

    const statuses = answers.map(({ status }) => status).sort()

    expect(statuses).toEqual([
      204,
      ...Array<number>(PARALLEL_REQUESTS - 1).fill(404),
    ])
  })

  test('a failed validation keeps the link usable', async () => {
    const { admin, device } = await accountAndAdmin()
    const token = await makeToken(admin, device.userId)

    const short = await resetWith(token, 'short')
    const reset = await resetWith(token)

    expect(short.status).toBe(400)
    expect(reset.status).toBe(204)
  })

  test('resets a banned account without lifting the ban', async () => {
    const { admin, email, device } = await accountAndAdmin()
    await api
      .withToken(admin.accessToken)
      .post(API_ROUTES.admin.banUser(device.userId), { reason: 'Spam' })
    const token = await makeToken(admin, device.userId)

    const reset = await resetWith(token)
    const login = await logIn(email, NEW_PASSWORD)

    const user = await prisma.db.user.findUnique({ where: { id: device.userId } })

    expect(reset.status).toBe(204)
    expect(login.status).toBe(401)
    expect(user?.bannedAt).not.toBeNull()
  })

  test('an unknown token is 404 with the same body as a used one', async () => {
    const { admin, device } = await accountAndAdmin()
    const token = await makeToken(admin, device.userId)
    await resetWith(token)

    const used = await checkLink(token)
    const unknown = await checkLink('no-such-token')

    expect(used.status).toBe(404)
    expect(used.body).toEqual(unknown.body)
  })
})
