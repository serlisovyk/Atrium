import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { authResponseSchema } from '@atrium/shared'
import { AdminAccountsService } from '@modules/admin'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@admin-reset-link-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() =>
  vi.stubEnv('ADMIN_EMAILS', 'admin@admin-reset-link-integration.test'),
)

const NEW_PASSWORD = 'a new password of the admin'

const RESET_PATH_PATTERN = /\/reset\/(?<token>[A-Za-z0-9_-]+)$/

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function registerAdmin() {
  const response = await api.anonymous.post(API_ROUTES.auth.register, {
    email: ADMIN_EMAIL,
    name: 'Server Admin',
    password: PASSWORD,
  })

  return authResponseSchema.parse(response.body).user
}

function logInAdmin(password: string) {
  return api.anonymous.post(API_ROUTES.auth.login, { email: ADMIN_EMAIL, password })
}

function createUrl(context: INestApplication, email: string) {
  return context.get(AdminAccountsService).createConsoleResetUrl(email)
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

describe('the console reset link of the admin on PostgreSQL', () => {
  test('fails with a clear message while the admin has no account', async () => {
    await expect(createUrl(app, ADMIN_EMAIL)).rejects.toThrow(/no account/)
  })

  test('makes a link that changes the admin password and logs the event', async () => {
    const admin = await registerAdmin()

    const url = await createUrl(app, ADMIN_EMAIL)

    const token = RESET_PATH_PATTERN.exec(url)?.groups?.token ?? ''

    const reset = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    const oldLogin = await logInAdmin(PASSWORD)
    const newLogin = await logInAdmin(NEW_PASSWORD)

    const events = await prisma.db.auditEvent.findMany({
      where: { targetId: admin.id, type: 'reset_link_created' },
    })

    expect(url.startsWith('http://localhost:5173/reset/')).toBe(true)
    expect(reset.status).toBe(204)
    expect(oldLogin.status).toBe(401)
    expect(newLogin.status).toBe(200)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      actorId: admin.id,
      targetId: admin.id,
      details: { source: 'cli' },
    })
  })

  test('makes a link that works once', async () => {
    await registerAdmin()

    const url = await createUrl(app, ADMIN_EMAIL)

    const token = RESET_PATH_PATTERN.exec(url)?.groups?.token ?? ''

    const first = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })
    const second = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    expect([first.status, second.status]).toEqual([204, 404])
  })
})
