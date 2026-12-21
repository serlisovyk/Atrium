import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { AdminAccountsService } from '@modules/admin'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const GRACE_EMAIL = 'grace@example.com'

const GRACE_ID = '7d2e4b63-2e4f-4b9c-8c5a-6f7e8d9c0a44'

const WEB_URL = 'https://atrium.example.com'

const WEB_CONFIG = { 'app.webUrl': WEB_URL }

const RESET_URL_PATTERN =
  /^https:\/\/atrium\.example\.com\/reset\/(?<token>[A-Za-z0-9_-]+)$/

let app: INestApplication

function createUrl(context: INestApplication, email: string | undefined) {
  return context.get(AdminAccountsService).createConsoleResetUrl(email)
}

function tokenOf(url: string) {
  return RESET_URL_PATTERN.exec(url)?.groups?.token ?? ''
}

beforeEach(() => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  resetFakeRateLimits()
})

afterEach(() => app.close())

describe('createConsoleResetUrl', () => {
  test('makes a link of the web address that the reset page accepts', async () => {
    const testApp = await createTestApp({
      adminEmails: [ADMIN_EMAIL],
      config: WEB_CONFIG,
    })
    app = testApp.app

    const url = await createUrl(app, ADMIN_EMAIL)

    const check = await testApp.api.anonymous.get(
      API_ROUTES.passwordReset(tokenOf(url)),
    )

    expect(url).toMatch(RESET_URL_PATTERN)
    expect(check.status).toBe(200)
  })

  test('writes a reset_link_created event with the admin as actor and target', async () => {
    app = (
      await createTestApp({
        adminEmails: [ADMIN_EMAIL],
        config: WEB_CONFIG,
      })
    ).app

    await createUrl(app, ADMIN_EMAIL)

    expect(db.auditEvents).toEqual([
      expect.objectContaining({
        type: 'reset_link_created',
        actorId: ADMIN_ID,
        targetId: ADMIN_ID,
        details: { source: 'cli' },
      }),
    ])
  })

  test('makes the link of the second admin of the list, case aside', async () => {
    addUser('Grace', { id: GRACE_ID })
    const testApp = await createTestApp({
      adminEmails: [ADMIN_EMAIL, GRACE_EMAIL],
      config: WEB_CONFIG,
    })
    app = testApp.app

    const url = await createUrl(app, ' Grace@Example.com ')

    expect(url).toMatch(RESET_URL_PATTERN)
    expect(db.auditEvents).toEqual([
      expect.objectContaining({
        type: 'reset_link_created',
        actorId: GRACE_ID,
        targetId: GRACE_ID,
        details: { source: 'cli' },
      }),
    ])
  })

  test('fails without an email', async () => {
    app = (
      await createTestApp({
        adminEmails: [ADMIN_EMAIL],
        config: WEB_CONFIG,
      })
    ).app

    await expect(createUrl(app, undefined)).rejects.toThrow(
      /admin:reset-link <email>/,
    )
    expect(db.passwordResetLinks).toHaveLength(0)
  })

  test('fails for an email that is not in ADMIN_EMAILS', async () => {
    app = (
      await createTestApp({
        adminEmails: [ADMIN_EMAIL],
        config: WEB_CONFIG,
      })
    ).app

    await expect(createUrl(app, 'ada@example.com')).rejects.toThrow(
      /not in ADMIN_EMAILS/,
    )
    expect(db.passwordResetLinks).toHaveLength(0)
  })

  test('fails when ADMIN_EMAILS is empty', async () => {
    app = (
      await createTestApp({
        adminEmails: [],
        config: WEB_CONFIG,
      })
    ).app

    await expect(createUrl(app, ADMIN_EMAIL)).rejects.toThrow(/not in ADMIN_EMAILS/)
    expect(db.passwordResetLinks).toHaveLength(0)
  })

  test('fails when no account has the email of the list', async () => {
    db.users.splice(0, db.users.length)
    app = (
      await createTestApp({
        adminEmails: [ADMIN_EMAIL],
        config: WEB_CONFIG,
      })
    ).app

    await expect(createUrl(app, ADMIN_EMAIL)).rejects.toThrow(/no account/)
    expect(db.passwordResetLinks).toHaveLength(0)
  })
})
