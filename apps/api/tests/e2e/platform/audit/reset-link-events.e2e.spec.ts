import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE, passwordResetLinkResponseSchema } from '@atrium/shared'
import { hashToken } from '@shared/utils'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, NEW_PASSWORD } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

let app: INestApplication
let api: ApiClient

async function makeToken() {
  const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

  return passwordResetLinkResponseSchema.parse(response.body).token
}

beforeEach(async () => {
  resetFakePrisma()
  resetFakeRateLimits()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  ;({ app, api } = await createTestApp({
    adminEmails: [ADMIN_EMAIL],
  }))
})

afterEach(() => app.close())

describe('POST /api/v1/admin/users/:id/reset-link, the audit event', () => {
  test('is written with the admin as actor and the owner as target', async () => {
    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(201)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
        actorId: ADMIN_ID,
        targetId: ADA_ID,
        workspaceId: null,
        reason: null,
        details: null,
        createdAt: expect.any(Date),
      },
    ])
  })

  test('holds neither the token nor its hash', async () => {
    const token = await makeToken()

    const serializedAuditEvents = JSON.stringify(db.auditEvents)

    expect(serializedAuditEvents).not.toContain(token)
    expect(serializedAuditEvents).not.toContain(hashToken(token))
  })

  test('is written once for every link made', async () => {
    await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))
    await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
      AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
    ])
  })

  test('is not written for an unknown account', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.resetLink(UNKNOWN_ID))

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a caller who is not the admin', async () => {
    const response = await api.as(ADA_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('leaves no link behind when the event cannot be written', async () => {
    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

    expect(response.status).toBe(500)
    expect(db.passwordResetLinks).toEqual([])
    expect(db.auditEvents).toEqual([])
  })
})

describe('POST /api/v1/password-reset/:token, the audit event', () => {
  test('is written with the owner of the link as actor and target', async () => {
    const token = await makeToken()

    const response = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    expect(response.status).toBe(204)
    expect(db.auditEvents.at(-1)).toEqual({
      id: expect.any(String),
      type: AUDIT_EVENT_TYPE.PASSWORD_RESET,
      actorId: ADA_ID,
      targetId: ADA_ID,
      workspaceId: null,
      reason: null,
      details: null,
      createdAt: expect.any(Date),
    })
  })

  test('is written once when the link is used twice', async () => {
    const token = await makeToken()

    await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    const second = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    const types = db.auditEvents.map(({ type }) => type)

    expect(second.status).toBe(404)
    expect(
      types.filter((type) => type === AUDIT_EVENT_TYPE.PASSWORD_RESET),
    ).toHaveLength(1)
  })

  test('is not written for an unknown link', async () => {
    const response = await api.anonymous.post(
      API_ROUTES.passwordReset('no-such-link'),
      {
        password: NEW_PASSWORD,
      },
    )

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a password that fails its schema', async () => {
    const token = await makeToken()

    const response = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: 'short',
    })

    expect(response.status).toBe(400)
    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
    ])
  })

  test('keeps the link usable when the event cannot be written', async () => {
    const token = await makeToken()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const failed = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    const retried = await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    expect(failed.status).toBe(500)
    expect(retried.status).toBe(204)
  })

  test('holds no password, hash or token', async () => {
    const token = await makeToken()

    await api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })

    const serializedAuditEvents = JSON.stringify(db.auditEvents)

    const passwordHash = db.users.find(({ id }) => id === ADA_ID)?.passwordHash ?? ''

    expect(serializedAuditEvents).not.toContain(NEW_PASSWORD)
    expect(serializedAuditEvents).not.toContain(passwordHash)
    expect(serializedAuditEvents).not.toContain(token)
    expect(serializedAuditEvents).not.toContain(hashToken(token))
  })
})
