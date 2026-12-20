import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE, passwordResetLinkResponseSchema } from '@atrium/shared'
import { hashToken } from '@shared/utils'
import {
  createTestApp as buildApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { SESSION_ID } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const UNKNOWN_ID = '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'

const NEW_PASSWORD = 'battery staple correct'

let app: INestApplication
let jwtService: JwtService
let server: App

async function createApp(adminEmails: string[]) {
  const testApp = await buildApp({ config: { 'auth.adminEmails': adminEmails } })

  jwtService = testApp.jwtService
  server = testApp.server

  return testApp.app
}

async function makeLink(userId: string, id = ADA_ID) {
  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return request(server)
    .post(`/api/v1/admin/users/${id}/reset-link`)
    .set('Authorization', `Bearer ${token}`)
}

async function makeToken() {
  const response = await makeLink(ADMIN_ID)

  return passwordResetLinkResponseSchema.parse(response.body).token
}

function resetWith(token: string) {
  return request(server)
    .post(`/api/v1/password-reset/${token}`)
    .send({ password: NEW_PASSWORD })
}

beforeEach(async () => {
  resetFakePrisma()
  resetFakeRateLimits()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  app = await createApp([ADMIN_EMAIL])
})

afterEach(() => app.close())

describe('the audit event of a reset link', () => {
  test('is written with the admin as actor and the owner as target', async () => {
    const response = await makeLink(ADMIN_ID)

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

    const stored = JSON.stringify(db.auditEvents)

    expect(stored).not.toContain(token)
    expect(stored).not.toContain(hashToken(token))
  })

  test('is written once for every link made', async () => {
    await makeLink(ADMIN_ID)
    await makeLink(ADMIN_ID)

    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
      AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
    ])
  })

  test('is not written for an unknown account', async () => {
    const response = await makeLink(ADMIN_ID, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a caller who is not the admin', async () => {
    const response = await makeLink(ADA_ID)

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('leaves no link behind when the event cannot be written', async () => {
    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await makeLink(ADMIN_ID)

    expect(response.status).toBe(500)
    expect(db.passwordResetLinks).toEqual([])
    expect(db.auditEvents).toEqual([])
  })
})

describe('the audit event of a password reset by a link', () => {
  test('is written with the owner of the link as actor and target', async () => {
    const token = await makeToken()

    const response = await resetWith(token)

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

    await resetWith(token)

    const second = await resetWith(token)

    const types = db.auditEvents.map(({ type }) => type)

    expect(second.status).toBe(404)
    expect(
      types.filter((type) => type === AUDIT_EVENT_TYPE.PASSWORD_RESET),
    ).toHaveLength(1)
  })

  test('is not written for an unknown link', async () => {
    const response = await resetWith('no-such-link')

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a password that fails its schema', async () => {
    const token = await makeToken()

    const response = await request(server)
      .post(`/api/v1/password-reset/${token}`)
      .send({ password: 'short' })

    expect(response.status).toBe(400)
    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
    ])
  })

  test('keeps the link usable when the event cannot be written', async () => {
    const token = await makeToken()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const failed = await resetWith(token)

    const retried = await resetWith(token)

    expect(failed.status).toBe(500)
    expect(retried.status).toBe(204)
  })

  test('holds no password, hash or token', async () => {
    const token = await makeToken()

    await resetWith(token)

    const stored = JSON.stringify(db.auditEvents)

    const passwordHash = db.users.find(({ id }) => id === ADA_ID)?.passwordHash ?? ''

    expect(stored).not.toContain(NEW_PASSWORD)
    expect(stored).not.toContain(passwordHash)
    expect(stored).not.toContain(token)
    expect(stored).not.toContain(hashToken(token))
  })
})
