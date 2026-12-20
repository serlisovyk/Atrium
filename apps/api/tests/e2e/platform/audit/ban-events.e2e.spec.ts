import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { SESSION_ID } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addUser } from '@tests/support/seed/users'

const USERS_PATH = '/api/v1/admin/users'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const UNKNOWN_ID = '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'

let app: INestApplication
let jwtService: JwtService
let server: App

async function createApp() {
  const testApp = await createTestApp({
    config: { 'auth.adminEmails': [ADMIN_EMAIL] },
  })

  jwtService = testApp.jwtService
  server = testApp.server

  return testApp.app
}

async function post(userId: string, path: string, body?: object) {
  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return request(server)
    .post(path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function banAs(userId: string, id: string, body: object = { reason: 'Spam' }) {
  return post(userId, `${USERS_PATH}/${id}/ban`, body)
}

function unbanAs(userId: string, id: string) {
  return post(userId, `${USERS_PATH}/${id}/unban`)
}

function adaRow() {
  return db.users.find(({ id }) => id === ADA_ID)
}

beforeEach(async () => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  app = await createApp()
})

afterEach(() => app.close())

describe('the audit event of a ban', () => {
  test('is written with the admin as actor, the account as target and the reason', async () => {
    const response = await banAs(ADMIN_ID, ADA_ID, { reason: '  Spam  ' })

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
    await banAs(ADMIN_ID, ADA_ID)
    await banAs(ADMIN_ID, ADA_ID, { reason: 'Another reason' })

    expect(db.auditEvents.map(({ reason }) => reason)).toEqual([
      'Spam',
      'Another reason',
    ])
  })

  test('is not written for the admin banning themself', async () => {
    const response = await banAs(ADMIN_ID, ADMIN_ID)

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for an unknown account', async () => {
    const response = await banAs(ADMIN_ID, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a blank reason', async () => {
    const response = await banAs(ADMIN_ID, ADA_ID, { reason: '   ' })

    expect(response.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a caller who is not the admin', async () => {
    const response = await banAs(ADA_ID, ADMIN_ID)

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

    const response = await banAs(ADMIN_ID, ADA_ID)

    expect(response.status).toBe(500)
    expect(adaRow()?.bannedAt).toBeNull()
    expect(db.refreshTokens).toHaveLength(1)
  })
})

describe('the audit event of an unban', () => {
  test('is written with the admin as actor and the account as target', async () => {
    await banAs(ADMIN_ID, ADA_ID)

    const response = await unbanAs(ADMIN_ID, ADA_ID)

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
    const response = await unbanAs(ADMIN_ID, ADA_ID)

    expect(response.status).toBe(200)
    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED,
    ])
  })

  test('is not written for an unknown account', async () => {
    const response = await unbanAs(ADMIN_ID, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('is not written for a caller who is not the admin', async () => {
    const response = await unbanAs(ADA_ID, ADA_ID)

    expect(response.status).toBe(404)
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the ban when the event cannot be written', async () => {
    await banAs(ADMIN_ID, ADA_ID)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await unbanAs(ADMIN_ID, ADA_ID)

    expect(response.status).toBe(500)
    expect(adaRow()?.bannedAt).toBeInstanceOf(Date)
  })
})
