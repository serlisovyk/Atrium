import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { authResponseSchema, AUDIT_EVENT_TYPE } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { NEW_PASSWORD } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  readRefreshToken,
  REGISTRATION,
  registerUser,
} from '@tests/support/http/auth'

let app: INestApplication
let api: ApiClient

async function startSession() {
  const response = await registerUser(api)

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { accessToken, refreshToken: readRefreshToken(response), user }
}

function validChange() {
  return { currentPassword: REGISTRATION.password, newPassword: NEW_PASSWORD }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

describe('POST /api/v1/account/password, the audit event', () => {
  test('is written with the user as actor and target, no workspace and no reason', async () => {
    const { accessToken, user } = await startSession()

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.status).toBe(204)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
        actorId: user.id,
        targetId: user.id,
        workspaceId: null,
        reason: null,
        details: null,
        createdAt: expect.any(Date),
      },
    ])
  })

  test('is written through the transaction of the password change', async () => {
    const { accessToken } = await startSession()

    fakePrisma.runTransaction.mockClear()

    await api.withToken(accessToken).post(API_ROUTES.account.password, validChange())

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
    expect(fakePrisma.auditEvent.create).toHaveBeenCalledTimes(1)
  })

  test('is not written for a wrong current password', async () => {
    const { accessToken } = await startSession()

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        ...validChange(),
        currentPassword: 'not the password',
      })

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a body that fails its schema', async () => {
    const { accessToken } = await startSession()

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, { newPassword: 'short' })

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written without a token', async () => {
    const response = await api.anonymous.post(
      API_ROUTES.account.password,
      validChange(),
    )

    expect(response.status).toBe(401)
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the password as it was when the event cannot be written', async () => {
    const { accessToken, user } = await startSession()

    const passwordHash = db.users.find(({ id }) => id === user.id)?.passwordHash

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.status).toBe(500)
    expect(response.text).not.toContain('connection lost')
    expect(db.users.find(({ id }) => id === user.id)?.passwordHash).toBe(
      passwordHash,
    )
    expect(db.auditEvents).toEqual([])
  })

  test('holds no password, hash or token', async () => {
    const { accessToken, refreshToken, user } = await startSession()

    await api.withToken(accessToken).post(API_ROUTES.account.password, validChange())

    const serializedAuditEvents = JSON.stringify(db.auditEvents)

    const secrets = [
      REGISTRATION.password,
      NEW_PASSWORD,
      accessToken,
      refreshToken,
      db.users.find(({ id }) => id === user.id)?.passwordHash ?? '',
    ]

    for (const secret of secrets) expect(serializedAuditEvents).not.toContain(secret)
  })
})

describe('POST /api/v1/account/logout-all, the audit event', () => {
  test('is written with the user as actor and target', async () => {
    const { accessToken, user } = await startSession()

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.logoutAll)

    expect(response.status).toBe(204)
    expect(db.auditEvents).toEqual([
      expect.objectContaining({
        type: AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE,
        actorId: user.id,
        targetId: user.id,
        workspaceId: null,
        reason: null,
      }),
    ])
  })

  test('is not written without a token', async () => {
    const response = await api.anonymous.post(API_ROUTES.account.logoutAll)

    expect(response.status).toBe(401)
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the sessions when the event cannot be written', async () => {
    const { accessToken, user } = await startSession()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.logoutAll)

    expect(response.status).toBe(500)
    expect(db.refreshTokens.filter(({ userId }) => userId === user.id)).toHaveLength(
      1,
    )
    expect(db.auditEvents).toEqual([])
  })

  test('holds no token', async () => {
    const { accessToken, refreshToken } = await startSession()

    await api.withToken(accessToken).post(API_ROUTES.account.logoutAll)

    const serializedAuditEvents = JSON.stringify(db.auditEvents)

    expect(serializedAuditEvents).not.toContain(accessToken)
    expect(serializedAuditEvents).not.toContain(refreshToken)
  })
})
