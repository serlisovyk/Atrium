import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { authResponseSchema, AUDIT_EVENT_TYPE } from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { NEW_PASSWORD } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import {
  readRefreshToken,
  REGISTRATION,
  registerUser,
} from '@tests/support/http/auth'

const PASSWORD_PATH = '/api/v1/account/password'

const LOGOUT_ALL_PATH = '/api/v1/account/logout-all'

let app: INestApplication
let server: App

async function startSession() {
  const response = await registerUser(server)

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { accessToken, refreshToken: readRefreshToken(response), user }
}

function post(accessToken: string, path: string, body: object = {}) {
  return request(server)
    .post(path)
    .set('Authorization', `Bearer ${accessToken}`)
    .send(body)
}

function changePassword(accessToken: string, body: object) {
  return post(accessToken, PASSWORD_PATH, body)
}

function validChange() {
  return { currentPassword: REGISTRATION.password, newPassword: NEW_PASSWORD }
}

beforeAll(async () => {
  ;({ app, server } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

describe('the audit event of a password change', () => {
  test('is written with the user as actor and target, no workspace and no reason', async () => {
    const { accessToken, user } = await startSession()

    const response = await changePassword(accessToken, validChange())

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

    await changePassword(accessToken, validChange())

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
    expect(fakePrisma.auditEvent.create).toHaveBeenCalledTimes(1)
  })

  test('is not written for a wrong current password', async () => {
    const { accessToken } = await startSession()

    const response = await changePassword(accessToken, {
      ...validChange(),
      currentPassword: 'not the password',
    })

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a body that fails its schema', async () => {
    const { accessToken } = await startSession()

    const response = await changePassword(accessToken, { newPassword: 'short' })

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written without a token', async () => {
    const response = await request(server).post(PASSWORD_PATH).send(validChange())

    expect(response.status).toBe(401)
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the password as it was when the event cannot be written', async () => {
    const { accessToken, user } = await startSession()

    const passwordHash = db.users.find(({ id }) => id === user.id)?.passwordHash

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await changePassword(accessToken, validChange())

    expect(response.status).toBe(500)
    expect(response.text).not.toContain('connection lost')
    expect(db.users.find(({ id }) => id === user.id)?.passwordHash).toBe(
      passwordHash,
    )
    expect(db.auditEvents).toEqual([])
  })

  test('holds no password, hash or token', async () => {
    const { accessToken, refreshToken, user } = await startSession()

    await changePassword(accessToken, validChange())

    const stored = JSON.stringify(db.auditEvents)

    const secrets = [
      REGISTRATION.password,
      NEW_PASSWORD,
      accessToken,
      refreshToken,
      db.users.find(({ id }) => id === user.id)?.passwordHash ?? '',
    ]

    for (const secret of secrets) expect(stored).not.toContain(secret)
  })
})

describe('the audit event of logging out everywhere', () => {
  test('is written with the user as actor and target', async () => {
    const { accessToken, user } = await startSession()

    const response = await post(accessToken, LOGOUT_ALL_PATH)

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
    const response = await request(server).post(LOGOUT_ALL_PATH)

    expect(response.status).toBe(401)
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the sessions when the event cannot be written', async () => {
    const { accessToken, user } = await startSession()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await post(accessToken, LOGOUT_ALL_PATH)

    expect(response.status).toBe(500)
    expect(db.refreshTokens.filter(({ userId }) => userId === user.id)).toHaveLength(
      1,
    )
    expect(db.auditEvents).toEqual([])
  })

  test('holds no token', async () => {
    const { accessToken, refreshToken } = await startSession()

    await post(accessToken, LOGOUT_ALL_PATH)

    const stored = JSON.stringify(db.auditEvents)

    expect(stored).not.toContain(accessToken)
    expect(stored).not.toContain(refreshToken)
  })
})
