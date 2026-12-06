import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  authResponseSchema,
  errorResponseSchema,
  passwordResetLinkResponseSchema,
  type AuditEventType,
} from '@atrium/shared'
import {
  db,
  resetFakePrisma,
  type StoredAuditEvent,
} from '../../support/fake-prisma'
import { REGISTRATION, registerUser, SESSION_ID } from '../../support/requests'
import { addUser } from '../../support/seed'
import { createTestApp, throttlerStorage } from '../../support/test-app'

const AUDIT_PATH = '/api/v1/admin/audit'

const ADMIN_EMAIL = 'admin@example.com'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const MISSING_ID = '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'

const WORKSPACE_ID = '9d3b8e0a-2f6c-4b1d-8a7e-4c5d6e7f8091'

const ACCOUNT_EVENT_TYPES: AuditEventType[] = [
  AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
  AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE,
  AUDIT_EVENT_TYPE.RESET_LINK_CREATED,
  AUDIT_EVENT_TYPE.PASSWORD_RESET,
  AUDIT_EVENT_TYPE.ACCOUNT_BANNED,
  AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED,
]

const NEW_PASSWORD = 'battery staple correct'

const RESET_PASSWORD = 'another long password'

let app: INestApplication
let jwtService: JwtService
let server: App

async function createApp(adminEmail: string | null) {
  const testApp = await createTestApp({ config: { 'auth.adminEmail': adminEmail } })

  jwtService = testApp.jwtService
  server = testApp.server

  return testApp.app
}

async function bearer(userId: string) {
  return `Bearer ${await jwtService.signAsync({ sub: userId, sid: SESSION_ID })}`
}

async function getAudit(userId: string | null = ADMIN_ID, query = '') {
  const call = request(server).get(`${AUDIT_PATH}${query}`)

  if (!userId) return call

  return call.set('Authorization', await bearer(userId))
}

async function postAs(userId: string, path: string, body?: object) {
  return request(server)
    .post(path)
    .set('Authorization', await bearer(userId))
    .send(body)
}

function addEvent(changes: Partial<StoredAuditEvent> = {}) {
  db.auditEvents.push({
    id: crypto.randomUUID(),
    type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED,
    actorId: ADA_ID,
    targetId: ADA_ID,
    workspaceId: null,
    reason: null,
    details: null,
    createdAt: new Date('2026-12-06T09:00:00.000Z'),
    ...changes,
  })
}

beforeEach(async () => {
  resetFakePrisma()
  throttlerStorage.onApplicationShutdown()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
  app = await createApp(ADMIN_EMAIL)
})

afterEach(() => app.close())

describe('GET /api/v1/admin/audit', () => {
  test('answers a page of events with the accounts, the reason and the total', async () => {
    addEvent({
      type: AUDIT_EVENT_TYPE.ACCOUNT_BANNED,
      actorId: ADMIN_ID,
      reason: 'Spam',
    })

    const response = await getAudit()

    expect(response.status).toBe(200)
    expect(auditEventsResponseSchema.parse(response.body)).toEqual({
      events: [
        {
          id: expect.any(String),
          type: 'account_banned',
          actor: { id: ADMIN_ID, email: 'admin@example.com', name: 'Admin' },
          target: { id: ADA_ID, email: 'ada@example.com', name: 'Ada' },
          reason: 'Spam',
          details: null,
          createdAt: '2026-12-06T09:00:00.000Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    })
  })

  test('answers the newest events first and orders equal times by id, newest id first', async () => {
    const events = [
      { id: '0195d6c0-0000-7000-8000-000000000001', time: '09:00' },
      { id: '0195d6c0-0000-7000-8000-000000000002', time: '11:00' },
      { id: '0195d6c0-0000-7000-8000-000000000003', time: '10:00' },
      { id: '0195d6c0-0000-7000-8000-000000000004', time: '10:00' },
    ]

    for (const { id, time } of events) {
      addEvent({ id, createdAt: new Date(`2026-12-06T${time}:00.000Z`) })
    }

    const response = await getAudit()

    const { events: listed } = auditEventsResponseSchema.parse(response.body)

    expect(listed.map(({ id }) => id)).toEqual([
      '0195d6c0-0000-7000-8000-000000000002',
      '0195d6c0-0000-7000-8000-000000000004',
      '0195d6c0-0000-7000-8000-000000000003',
      '0195d6c0-0000-7000-8000-000000000001',
    ])
  })

  test('pages the events and counts all of them', async () => {
    for (let minute = 0; minute < 5; minute += 1) {
      addEvent({ createdAt: new Date(Date.UTC(2026, 11, 6, 9, minute)) })
    }

    const response = await getAudit(ADMIN_ID, '?page=2&pageSize=2')

    const { events, total, page, pageSize } = auditEventsResponseSchema.parse(
      response.body,
    )

    expect(events.map(({ createdAt }) => createdAt)).toEqual([
      '2026-12-06T09:02:00.000Z',
      '2026-12-06T09:01:00.000Z',
    ])
    expect({ total, page, pageSize }).toEqual({ total: 5, page: 2, pageSize: 2 })
  })

  test('answers an empty list with the real total for a page past the end', async () => {
    addEvent()

    const response = await getAudit(ADMIN_ID, '?page=9')

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ events: [], total: 1, page: 9 })
  })

  test('answers an empty list when there is no event', async () => {
    const response = await getAudit()

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ events: [], total: 0, page: 1, pageSize: 20 })
  })

  test('leaves out the events of a workspace and does not count them', async () => {
    addEvent()
    addEvent({ workspaceId: WORKSPACE_ID })

    const response = await getAudit()

    expect(response.body.events).toHaveLength(1)
    expect(response.body.total).toBe(1)
  })

  test('answers the details of an event and a null target when it has none', async () => {
    addEvent({
      type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
      targetId: null,
      details: { from: 'member', to: 'admin' },
    })

    const response = await getAudit()

    expect(response.body.events[0]).toMatchObject({
      type: 'member_role_changed',
      target: null,
      details: { from: 'member', to: 'admin' },
    })
  })

  test('answers null for an actor or a target that is not an account any more', async () => {
    addEvent({ actorId: MISSING_ID, targetId: MISSING_ID })

    const response = await getAudit()

    expect(response.body.events[0]).toMatchObject({ actor: null, target: null })
  })

  test.each([
    ['page=0', 'page'],
    ['page=10001', 'page'],
    ['page=abc', 'page'],
    ['pageSize=0', 'pageSize'],
    ['pageSize=101', 'pageSize'],
  ])('answers 400 for %s and names the field', async (query, field) => {
    const response = await getAudit(ADMIN_ID, `?${query}`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
  })

  test('answers 404 to an account that is not the admin', async () => {
    addEvent()

    const response = await getAudit(ADA_ID)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('NOT_FOUND')
    expect(response.text).not.toContain('password_changed')
  })

  test('answers 401 without a token', async () => {
    const response = await getAudit(null)

    expect(response.status).toBe(401)
  })
})

describe('GET /api/v1/admin/audit without an admin', () => {
  test('answers 404 to everyone', async () => {
    await app.close()
    app = await createApp(null)

    const response = await getAudit(ADMIN_ID)

    expect(response.status).toBe(404)
  })
})

describe('the audit log of the actions that write events', () => {
  test('shows the admin every account event with no secret in it', async () => {
    const registration = await registerUser(server, {
      ...REGISTRATION,
      email: 'grace@example.com',
    })

    const { accessToken, user } = authResponseSchema.parse(registration.body)

    await request(server)
      .post('/api/v1/account/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: REGISTRATION.password, newPassword: NEW_PASSWORD })
    await request(server)
      .post('/api/v1/account/logout-all')
      .set('Authorization', `Bearer ${accessToken}`)

    const link = await postAs(ADMIN_ID, `/api/v1/admin/users/${user.id}/reset-link`)

    const { token } = passwordResetLinkResponseSchema.parse(link.body)

    await request(server)
      .post(`/api/v1/password-reset/${token}`)
      .send({ password: RESET_PASSWORD })
    await postAs(ADMIN_ID, `/api/v1/admin/users/${user.id}/ban`, { reason: 'Spam' })
    await postAs(ADMIN_ID, `/api/v1/admin/users/${user.id}/unban`)

    const response = await getAudit()

    const { events } = auditEventsResponseSchema.parse(response.body)

    const types: AuditEventType[] = events.map(({ type }) => type)

    const passwordHash =
      db.users.find(({ id }) => id === user.id)?.passwordHash ?? ''

    expect(types.toSorted()).toEqual(ACCOUNT_EVENT_TYPES.toSorted())

    const secrets = [
      REGISTRATION.password,
      NEW_PASSWORD,
      RESET_PASSWORD,
      accessToken,
      token,
      passwordHash,
    ]

    for (const secret of secrets) expect(response.text).not.toContain(secret)
  })
})

describe('the OpenAPI document of the audit log', () => {
  test('describes the route with its bearer scheme and answers', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, security, tags } = response.body.paths[AUDIT_PATH].get

    expect(Object.keys(responses)).toEqual(['200', '400', '401', '404'])
    expect(security).toEqual([{ bearer: [] }])
    expect(tags).toEqual(['Admin'])
  })
})
