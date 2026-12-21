import type { INestApplication } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { SESSION_ID, UNKNOWN_ID } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

let app: INestApplication
let api: ApiClient

const BAN_BODY = { reason: 'Spam' }

function adaRow() {
  return db.users.find(({ id }) => id === ADA_ID)
}

beforeEach(async () => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  ;({ app, api } = await createTestApp({
    adminEmails: [ADMIN_EMAIL],
  }))
})

afterEach(() => app.close())

describe('POST /api/v1/admin/users/:id/ban, the audit event', () => {
  test('is written with the admin as actor, the account as target and the reason', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), { reason: '  Spam  ' })

    expect(response.status).toBe(200)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.ACCOUNT_BANNED,
        actorId: ADMIN_ID,
        targetId: ADA_ID,
        workspaceId: null,
        reason: 'Spam',
        details: null,
        createdAt: expect.any(Date),
      },
    ])
  })

  test('is written again with the new reason for a ban of a banned account', async () => {
    await api.as(ADMIN_ID).post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)
    await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), { reason: 'Another reason' })

    expect(db.auditEvents.map(({ reason }) => reason)).toEqual([
      'Spam',
      'Another reason',
    ])
  })

  test('is not written for the admin banning themself', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADMIN_ID), BAN_BODY)

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for an unknown account', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(UNKNOWN_ID), BAN_BODY)

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a blank reason', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), { reason: '   ' })

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a caller who is not the admin', async () => {
    const response = await api
      .as(ADA_ID)
      .post(API_ROUTES.admin.banUser(ADMIN_ID), BAN_BODY)

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('leaves the account unbanned and its sessions when the event cannot be written', async () => {
    db.refreshTokens.push({
      id: 'token',
      userId: ADA_ID,
      sessionId: SESSION_ID,
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60_000),
      rotatedAt: null,
      createdAt: new Date(),
    })

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)

    expect(response.status).toBe(500)
    expect(adaRow()?.bannedAt).toBeNull()
    expect(db.refreshTokens).toHaveLength(1)
  })
})

describe('POST /api/v1/admin/users/:id/unban, the audit event', () => {
  test('is written with the admin as actor and the account as target', async () => {
    await api.as(ADMIN_ID).post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)

    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(200)
    expect(db.auditEvents.at(-1)).toEqual({
      id: expect.any(String),
      type: AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED,
      actorId: ADMIN_ID,
      targetId: ADA_ID,
      workspaceId: null,
      reason: null,
      details: null,
      createdAt: expect.any(Date),
    })
  })

  test('is written for an account that is not banned', async () => {
    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(200)
    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED,
    ])
  })

  test('is not written for an unknown account', async () => {
    const response = await api
      .as(ADMIN_ID)
      .post(API_ROUTES.admin.unbanUser(UNKNOWN_ID))

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a caller who is not the admin', async () => {
    const response = await api.as(ADA_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the ban when the event cannot be written', async () => {
    await api.as(ADMIN_ID).post(API_ROUTES.admin.banUser(ADA_ID), BAN_BODY)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.unbanUser(ADA_ID))

    expect(response.status).toBe(500)
    expect(adaRow()?.bannedAt).toBeInstanceOf(Date)
  })
})
