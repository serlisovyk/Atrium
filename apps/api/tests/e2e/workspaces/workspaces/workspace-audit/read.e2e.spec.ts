import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  errorResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import {
  db,
  resetFakePrisma,
  type StoredAuditEvent,
} from '../../../../support/fake-prisma'
import { sendAs } from '../../../../support/requests'
import { addUser, seedTeam } from '../../../../support/seed'
import { createTestApp } from '../../../../support/test-app'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const SLUG = 'team'

const AUDIT_PATH = `/api/v1/workspaces/${SLUG}/audit`

const MISSING_AUDIT_PATH = '/api/v1/workspaces/missing/audit'

const AUDIT_ROUTE = '/api/v1/workspaces/{slug}/audit'

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function seed() {
  const team = seedTeam(SLUG)

  teamId = team.teamId

  return team.users
}

function getAudit(userId: string, query = '', path = AUDIT_PATH) {
  return sendAs(server, jwtService, 'get', userId, `${path}${query}`)
}

function addEvent(changes: Partial<StoredAuditEvent> = {}) {
  db.auditEvents.push({
    id: crypto.randomUUID(),
    type: AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
    actorId: crypto.randomUUID(),
    targetId: null,
    workspaceId: teamId,
    reason: null,
    details: null,
    createdAt: new Date('2026-12-06T09:00:00.000Z'),
    ...changes,
  })
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/audit', () => {
  test.each([OWNER, ADMIN])('answers a page of events to the %s', async (role) => {
    const users = seed()

    addEvent({
      type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
      actorId: users[OWNER].id,
      targetId: users[MEMBER].id,
      details: { from: MEMBER, to: ADMIN },
    })

    const response = await getAudit(users[role].id)

    expect(response.status).toBe(200)
    expect(auditEventsResponseSchema.parse(response.body)).toEqual({
      events: [
        {
          id: expect.any(String),
          type: 'member_role_changed',
          actor: { id: users[OWNER].id, email: 'owen@example.com', name: 'Owen' },
          target: { id: users[MEMBER].id, email: 'mia@example.com', name: 'Mia' },
          reason: null,
          details: { from: MEMBER, to: ADMIN },
          createdAt: '2026-12-06T09:00:00.000Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    })
  })

  test.each([MEMBER, GUEST])('answers 404 to the %s', async (role) => {
    const users = seed()

    addEvent({ details: { name: 'Team', slug: SLUG } })

    const response = await getAudit(users[role].id)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(404)
    expect(error.code).toBe('NOT_FOUND')
    expect(response.text).not.toContain('workspace_created')
  })

  test('answers a stranger the same 404 as a member', async () => {
    const users = seed()

    const stranger = addUser('Sam')

    addEvent()

    const member = await getAudit(users[MEMBER].id)

    const outsider = await getAudit(stranger.id)

    expect(outsider.status).toBe(404)
    expect(outsider.body).toEqual(member.body)
  })

  test('answers 404 for a workspace that does not exist', async () => {
    const users = seed()

    const response = await getAudit(users[OWNER].id, '', MISSING_AUDIT_PATH)

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seed()

    const response = await request(server).get(AUDIT_PATH)

    expect(response.status).toBe(401)
  })

  test('lists only the events of this workspace', async () => {
    const users = seed()

    const other = seedTeam('other')

    addEvent()
    addEvent({ workspaceId: other.teamId })
    addEvent({ workspaceId: null, type: AUDIT_EVENT_TYPE.PASSWORD_CHANGED })

    const response = await getAudit(users[OWNER].id)

    expect(response.body.events).toHaveLength(1)
    expect(response.body.total).toBe(1)
  })

  test('does not let the owner of another workspace read this one', async () => {
    seed()

    const other = seedTeam('other')

    addEvent()

    const response = await getAudit(other.users[OWNER].id)

    expect(response.status).toBe(404)
  })

  test('answers the newest events first and orders equal times by id, newest id first', async () => {
    const users = seed()

    const events = [
      { id: '0195d6c0-0000-7000-8000-000000000001', time: '09:00' },
      { id: '0195d6c0-0000-7000-8000-000000000002', time: '11:00' },
      { id: '0195d6c0-0000-7000-8000-000000000003', time: '10:00' },
      { id: '0195d6c0-0000-7000-8000-000000000004', time: '10:00' },
    ]

    for (const { id, time } of events) {
      addEvent({ id, createdAt: new Date(`2026-12-06T${time}:00.000Z`) })
    }

    const response = await getAudit(users[OWNER].id)

    const { events: listed } = auditEventsResponseSchema.parse(response.body)

    expect(listed.map(({ id }) => id)).toEqual([
      '0195d6c0-0000-7000-8000-000000000002',
      '0195d6c0-0000-7000-8000-000000000004',
      '0195d6c0-0000-7000-8000-000000000003',
      '0195d6c0-0000-7000-8000-000000000001',
    ])
  })

  test('pages the events and counts all of them', async () => {
    const users = seed()

    for (let minute = 0; minute < 5; minute += 1) {
      addEvent({ createdAt: new Date(Date.UTC(2026, 11, 6, 9, minute)) })
    }

    const response = await getAudit(users[ADMIN].id, '?page=2&pageSize=2')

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
    const users = seed()

    addEvent()

    const response = await getAudit(users[OWNER].id, '?page=9')

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ events: [], total: 1, page: 9 })
  })

  test('answers an empty list when there is no event', async () => {
    const users = seed()

    const response = await getAudit(users[OWNER].id)

    expect(response.body).toEqual({ events: [], total: 0, page: 1, pageSize: 20 })
  })

  test('answers null for an actor that is not an account any more', async () => {
    const users = seed()

    addEvent()

    const response = await getAudit(users[OWNER].id)

    expect(response.body.events[0]).toMatchObject({ actor: null, target: null })
  })

  test.each([
    ['page=0', 'page'],
    ['page=10001', 'page'],
    ['page=abc', 'page'],
    ['pageSize=0', 'pageSize'],
    ['pageSize=101', 'pageSize'],
  ])('answers 400 for %s and names the field', async (query, field) => {
    const users = seed()

    const response = await getAudit(users[OWNER].id, `?${query}`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
  })
})

describe('the OpenAPI document of the workspace audit log', () => {
  test('describes the route with its bearer scheme and answers', async () => {
    const response = await request(server).get('/openapi.json')

    const { responses, security, tags } = response.body.paths[AUDIT_ROUTE].get

    expect(Object.keys(responses)).toEqual(['200', '400', '401', '404'])
    expect(security).toEqual([{ bearer: [] }])
    expect(tags).toEqual(['Workspaces'])
  })
})
