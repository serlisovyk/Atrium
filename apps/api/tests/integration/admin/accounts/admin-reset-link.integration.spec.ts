import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { authResponseSchema } from '@atrium/shared'
import { AdminAccountsService } from '@modules/admin'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { LOGIN_PATH, REGISTER_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@admin-reset-link-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

vi.hoisted(() =>
  vi.stubEnv('ADMIN_EMAILS', 'admin@admin-reset-link-integration.test'),
)

const NEW_PASSWORD = 'a new password of the admin'

const RESET_PATH_PATTERN = /\/reset\/(?<token>[A-Za-z0-9_-]+)$/

let app: INestApplication
let prisma: PrismaService
let server: App

const { deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

async function registerAdmin() {
  const response = await request(server)
    .post(REGISTER_PATH)
    .send({ email: ADMIN_EMAIL, name: 'Server Admin', password: PASSWORD })

  return authResponseSchema.parse(response.body).user
}

function logInAdmin(password: string) {
  return request(server).post(LOGIN_PATH).send({ email: ADMIN_EMAIL, password })
}

function createUrl(context: INestApplication, email: string) {
  return context.get(AdminAccountsService).createConsoleResetUrl(email)
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

beforeEach(async () => {
  await resetRedisRateLimits()
  await deleteTestData()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the console reset link of the admin', () => {
  test('fails with a clear message while the admin has no account', async () => {
    await expect(createUrl(app, ADMIN_EMAIL)).rejects.toThrow(/no account/)
  })

  test('makes a link that changes the admin password and logs the event', async () => {
    const admin = await registerAdmin()

    const url = await createUrl(app, ADMIN_EMAIL)

    const token = RESET_PATH_PATTERN.exec(url)?.groups?.token ?? ''

    const reset = await request(server)
      .post(`/api/v1/password-reset/${token}`)
      .send({ password: NEW_PASSWORD })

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

    const first = await request(server)
      .post(`/api/v1/password-reset/${token}`)
      .send({ password: NEW_PASSWORD })
    const second = await request(server)
      .post(`/api/v1/password-reset/${token}`)
      .send({ password: NEW_PASSWORD })

    expect([first.status, second.status]).toEqual([204, 404])
  })
})
