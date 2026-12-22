import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  errorResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { AuditEvent } from '@common/prisma/generated/client'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { serveAuditLog } from '@tests/support/fakes/audit-log'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function addEvent(workspaceId: string, changes: Partial<AuditEvent> = {}) {
  db.auditEvents.push({
    id: crypto.randomUUID(),
    type: AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
    actorId: crypto.randomUUID(),
    targetId: null,
    workspaceId,
    reason: null,
    details: null,
    createdAt: new Date('2026-12-06T09:00:00.000Z'),
    ...changes,
  })
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  serveAuditLog()
})

describe('GET /api/v1/workspaces/:slug/audit', () => {
  test.each([OWNER, ADMIN])('answers a page of events to the %s', async (role) => {
    const { teamId, users } = seedTeam()

    addEvent(teamId, {
      type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
      actorId: users[OWNER].id,
      targetId: users[MEMBER].id,
      details: { from: MEMBER, to: ADMIN },
    })

    const response = await api.as(users[role].id).get(API_ROUTES.workspace().audit)

    expect(response.status).toBe(200)
    expect(auditEventsResponseSchema.parse(response.body)).toEqual({
      events: [
        {
          id: expect.any(String),
          type: 'member_role_changed',
          actor: {
            id: users[OWNER].id,
            email: 'owen@example.com',
            name: 'Owen',
            avatarUrl: null,
          },
          target: {
            id: users[MEMBER].id,
            email: 'mia@example.com',
            name: 'Mia',
            avatarUrl: null,
          },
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
    const { teamId, users } = seedTeam()

    addEvent(teamId, { details: { name: 'Team', slug: TEAM_SLUG } })

    const response = await api.as(users[role].id).get(API_ROUTES.workspace().audit)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(404)
    expect(error.code).toBe('NOT_FOUND')
    expect(response.text).not.toContain('workspace_created')
  })

  test('answers a stranger the same 404 as a member', async () => {
    const { teamId, users } = seedTeam()

    const stranger = addUser('Sam')

    addEvent(teamId)

    const member = await api.as(users[MEMBER].id).get(API_ROUTES.workspace().audit)

    const outsider = await api.as(stranger.id).get(API_ROUTES.workspace().audit)

    expect(outsider.status).toBe(404)
    expect(outsider.body).toEqual(member.body)
  })

  test('answers 404 for a workspace that does not exist', async () => {
    const { users } = seedTeam()

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace('missing').audit)

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedTeam()

    const response = await api.anonymous.get(API_ROUTES.workspace().audit)

    expect(response.status).toBe(401)
  })

  test('does not let the owner of another workspace read this one', async () => {
    const { teamId } = seedTeam()

    const other = seedTeam('other')

    addEvent(teamId)

    const response = await api
      .as(other.users[OWNER].id)
      .get(API_ROUTES.workspace().audit)

    expect(response.status).toBe(404)
  })

  test('answers the newest events first and orders equal times by id, newest id first', async () => {
    const { teamId, users } = seedTeam()

    const events = [
      { id: '0195d6c0-0000-7000-8000-000000000001', time: '09:00' },
      { id: '0195d6c0-0000-7000-8000-000000000002', time: '11:00' },
      { id: '0195d6c0-0000-7000-8000-000000000003', time: '10:00' },
      { id: '0195d6c0-0000-7000-8000-000000000004', time: '10:00' },
    ]

    for (const { id, time } of events) {
      addEvent(teamId, { id, createdAt: new Date(`2026-12-06T${time}:00.000Z`) })
    }

    const response = await api.as(users[OWNER].id).get(API_ROUTES.workspace().audit)

    const { events: listed } = auditEventsResponseSchema.parse(response.body)

    expect(listed.map(({ id }) => id)).toEqual([
      '0195d6c0-0000-7000-8000-000000000002',
      '0195d6c0-0000-7000-8000-000000000004',
      '0195d6c0-0000-7000-8000-000000000003',
      UNKNOWN_ID,
    ])
  })

  test('pages the events and counts all of them', async () => {
    const { teamId, users } = seedTeam()

    for (let minute = 0; minute < 5; minute += 1) {
      addEvent(teamId, { createdAt: new Date(Date.UTC(2026, 11, 6, 9, minute)) })
    }

    const response = await api
      .as(users[ADMIN].id)
      .get(`${API_ROUTES.workspace().audit}?page=2&pageSize=2`)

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
    const { teamId, users } = seedTeam()

    addEvent(teamId)

    const response = await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().audit}?page=9`)

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ events: [], total: 1, page: 9 })
  })

  test('answers an empty list when there is no event', async () => {
    const { users } = seedTeam()

    const response = await api.as(users[OWNER].id).get(API_ROUTES.workspace().audit)

    expect(response.body).toEqual({ events: [], total: 0, page: 1, pageSize: 20 })
  })

  test('answers null for an actor that is not an account any more', async () => {
    const { teamId, users } = seedTeam()

    addEvent(teamId)

    const response = await api.as(users[OWNER].id).get(API_ROUTES.workspace().audit)

    expect(response.body.events[0]).toMatchObject({ actor: null, target: null })
  })

  test.each([
    ['page=0', 'page'],
    ['page=10001', 'page'],
    ['page=abc', 'page'],
    ['pageSize=0', 'pageSize'],
    ['pageSize=101', 'pageSize'],
  ])('answers 400 for %s and names the field', async (query, field) => {
    const { users } = seedTeam()

    const response = await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().audit}?${query}`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
  })
})

describe('the OpenAPI document of the workspace audit log', () => {
  test('describes the route with its bearer scheme and answers', async () => {
    const response = await api.anonymous.get('/openapi.json')

    const { responses, security, tags } =
      response.body.paths[API_ROUTES.workspace('{slug}').audit].get

    expect(Object.keys(responses)).toEqual(['200', '400', '401', '404'])
    expect(security).toEqual([{ bearer: [] }])
    expect(tags).toEqual(['Workspaces'])
  })
})
