import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { createAdminResetUrl } from '@modules/identity/admin'
import { db, resetFakePrisma } from '../../../support/fake-prisma'
import { addUser } from '../../../support/seed'
import { createTestApp, throttlerStorage } from '../../../support/test-app'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const WEB_URL = 'https://atrium.example.com'

const RESET_URL_PATTERN =
  /^https:\/\/atrium\.example\.com\/reset\/(?<token>[A-Za-z0-9_-]+)$/

let app: INestApplication

function createApp(adminEmail: string | null) {
  return createTestApp({
    config: { 'auth.adminEmail': adminEmail, 'app.webUrl': WEB_URL },
  })
}

function tokenOf(url: string) {
  return RESET_URL_PATTERN.exec(url)?.groups?.token ?? ''
}

beforeEach(() => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  throttlerStorage.onApplicationShutdown()
})

afterEach(() => app.close())

describe('createAdminResetUrl', () => {
  test('makes a link of the web address that the reset page accepts', async () => {
    const testApp = await createApp(ADMIN_EMAIL)
    app = testApp.app

    const url = await createAdminResetUrl(app)

    const check = await request(testApp.server).get(
      `/api/v1/password-reset/${tokenOf(url)}`,
    )

    expect(url).toMatch(RESET_URL_PATTERN)
    expect(check.status).toBe(200)
  })

  test('writes a reset_link_created event with the admin as actor and target', async () => {
    app = (await createApp(ADMIN_EMAIL)).app

    await createAdminResetUrl(app)

    expect(db.auditEvents).toEqual([
      expect.objectContaining({
        type: 'reset_link_created',
        actorId: ADMIN_ID,
        targetId: ADMIN_ID,
        details: { source: 'cli' },
      }),
    ])
  })

  test('fails without ADMIN_EMAIL', async () => {
    app = (await createApp(null)).app

    await expect(createAdminResetUrl(app)).rejects.toThrow(/ADMIN_EMAIL/)
    expect(db.passwordResetLinks).toHaveLength(0)
  })

  test('fails when no account has the ADMIN_EMAIL', async () => {
    db.users.splice(0, db.users.length)
    app = (await createApp(ADMIN_EMAIL)).app

    await expect(createAdminResetUrl(app)).rejects.toThrow(/no account/)
    expect(db.passwordResetLinks).toHaveLength(0)
  })
})
