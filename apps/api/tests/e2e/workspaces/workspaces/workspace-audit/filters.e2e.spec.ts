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
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import {
  db,
  fakePrisma,
  resetFakePrisma,
  type StoredAuditEvent,
} from '@tests/support/fake-prisma'
import { isCountQuery, sentSqls, toIdRows } from '@tests/support/fakes/audit-log'
import { sendAs } from '@tests/support/http/bearer'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER } = WORKSPACE_ROLE

const AUDIT_PATH = '/api/v1/workspaces/team/audit'

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function seed() {
  const team = seedTeam(TEAM_SLUG)

  teamId = team.teamId

  return team.users
}

function getAudit(userId: string, query: string) {
  return sendAs(server, jwtService, 'get', userId, `${AUDIT_PATH}${query}`)
}

function addEvent(workspaceId: string | null = teamId) {
  const event: StoredAuditEvent = {
    id: crypto.randomUUID(),
    type: AUDIT_EVENT_TYPE.PROJECT_CREATED,
    actorId: crypto.randomUUID(),
    targetId: null,
    workspaceId,
    reason: null,
    details: null,
    createdAt: new Date('2026-11-15T09:00:00.000Z'),
  }

  db.auditEvents.push(event)

  return event
}

function answerWith(ids: string[], total: number) {
  fakePrisma.$queryRaw.mockImplementation((query) => {
    if (isCountQuery(query)) return Promise.resolve([{ total }])

    return Promise.resolve(toIdRows(ids))
  })
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/audit with filters', () => {
  test('sends every filter to both queries, the page and the count, behind the scope of the workspace', async () => {
    const users = seed()

    const query = `?type=project_deleted,project_archived&actorId=${users[MEMBER].id}&searchTerm=MIA&from=2026-11-01&to=2026-11-30&page=2&pageSize=5`

    const response = await getAudit(users[OWNER].id, query)

    const [ids, count] = sentSqls()

    const conditions = [
      teamId,
      ['project_deleted', 'project_archived'],
      users[MEMBER].id,
      new Date('2026-11-01T00:00:00.000Z'),
      new Date('2026-12-01T00:00:00.000Z'),
      [users[MEMBER].id],
      [users[MEMBER].id],
      '%MIA%',
    ]

    expect(response.status).toBe(200)
    expect(ids?.values).toEqual([...conditions, 5, 5])
    expect(count?.values).toEqual(conditions)
  })

  test('answers the events the page query names and the total of the count query', async () => {
    const users = seed()

    const found = addEvent()

    addEvent()
    answerWith([found.id], 7)

    const response = await getAudit(
      users[OWNER].id,
      '?searchTerm=text&page=3&pageSize=1',
    )

    const { events, total, page, pageSize } = auditEventsResponseSchema.parse(
      response.body,
    )

    expect(events.map(({ id }) => id)).toEqual([found.id])
    expect({ total, page, pageSize }).toEqual({ total: 7, page: 3, pageSize: 1 })
  })

  test('never answers an event of another workspace or of none, whatever the query names', async () => {
    const users = seed()

    const other = seedTeam('other')

    const foreign = addEvent(other.teamId)

    const account = addEvent(null)

    answerWith([foreign.id, account.id], 2)

    const response = await getAudit(users[OWNER].id, '?searchTerm=text')

    expect(response.body.events).toEqual([])
  })

  test('answers an empty list with a zero total when nothing is found', async () => {
    const users = seed()

    const response = await getAudit(users[OWNER].id, '?searchTerm=zzz')

    expect(response.body).toEqual({ events: [], total: 0, page: 1, pageSize: 20 })
  })

  test.each([
    ['searchTerm=', 'searchTerm'],
    ['searchTerm=%20%20', 'searchTerm'],
    [`searchTerm=${'a'.repeat(101)}`, 'searchTerm'],
    ['type=', 'type'],
    ['type=login', 'type.0'],
    ['type=project_deleted,login', 'type.1'],
    ['actorId=ada', 'actorId'],
    ['from=yesterday', 'from'],
    ['to=2026-02-30', 'to'],
    ['from=2026-11-02&to=2026-11-01', 'to'],
  ])('answers 400 for %s and names the field', async (query, field) => {
    const users = seed()

    const response = await getAudit(users[OWNER].id, `?${query}`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })

  test('answers 404 to a member who adds filters, and 401 without a token', async () => {
    const users = seed()

    const member = await getAudit(users[MEMBER].id, '?type=project_created')

    const anonymous = await request(server).get(`${AUDIT_PATH}?searchTerm=a`)

    expect(member.status).toBe(404)
    expect(anonymous.status).toBe(401)
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })
})
