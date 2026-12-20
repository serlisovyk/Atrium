import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  authResponseSchema,
  type AuditEventType,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PASSWORD } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Session, Team } from '@tests/support/integration/types'
import { REGISTER_PATH, WORKSPACES_PATH } from '@tests/support/paths/auth'

vi.hoisted(() => {
  vi.stubEnv('ADMIN_EMAILS', 'admin@audit-search-integration.test')
})

const EMAIL_DOMAIN = '@audit-search-integration.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

const ADMIN_AUDIT_PATH = '/api/v1/admin/audit'

const { PROJECT_DELETED, PROJECT_CREATED, PASSWORD_CHANGED } = AUDIT_EVENT_TYPE

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

async function registerAdmin(): Promise<Session> {
  const response = await request(server)
    .post(REGISTER_PATH)
    .send({ email: ADMIN_EMAIL, name: 'Admin', password: PASSWORD })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { id: user.id, token: accessToken }
}

function getLog(session: Session, path: string, query: string) {
  return request(server)
    .get(`${path}${query}`)
    .set('Authorization', `Bearer ${session.token}`)
}

async function findDetails(session: Session, path: string, query: string) {
  const response = await getLog(session, path, query)

  const { events, total } = auditEventsResponseSchema.parse(response.body)

  const marks = events.map(({ details }) => details?.mark)

  return { marks, total, status: response.status }
}

function workspaceLog(team: Pick<Team, 'slug'>) {
  return `${WORKSPACES_PATH}/${team.slug}/audit`
}

interface EventChanges {
  type?: AuditEventType
  targetId?: string
  at?: string
}

function addEvent(
  workspaceId: string | null,
  actorId: string,
  mark: string,
  changes: EventChanges = {},
) {
  const { type = PROJECT_CREATED, targetId, at } = changes

  return prisma.db.auditEvent.create({
    data: {
      type,
      actorId,
      targetId,
      workspaceId,
      details: { mark },
      ...(at && { createdAt: new Date(at) }),
    },
  })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

beforeEach(async () => {
  await resetRedisRateLimits()
  await deleteTestData()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the search of the workspace log on PostgreSQL', () => {
  test('finds an event by its details in any letter case, and not by the others', async () => {
    const team = await createTeam('Search')

    const needle = crypto.randomUUID().slice(0, 8)

    await addEvent(team.id, team.owner.id, `Quarterly-${needle}`)
    await addEvent(team.id, team.owner.id, 'something else')

    const found = await findDetails(
      team.owner,
      workspaceLog(team),
      `?searchTerm=QUARTERLY-${needle}`,
    )

    expect(found).toEqual({ marks: [`Quarterly-${needle}`], total: 1, status: 200 })
  })

  test('finds the events whose actor or target has the text in the name or the email', async () => {
    const team = await createTeam('People')

    const marta = await addMember(team, 'member')

    const needle = crypto.randomUUID().slice(0, 8)

    await prisma.db.user.update({
      where: { id: marta.id },
      data: { name: `Marta ${needle}` },
    })
    await addEvent(team.id, marta.id, 'as-actor')
    await addEvent(team.id, team.owner.id, 'as-target', { targetId: marta.id })
    await addEvent(team.id, team.owner.id, 'unrelated')

    const byName = await findDetails(
      team.owner,
      workspaceLog(team),
      `?searchTerm=marta ${needle}`,
    )

    const email = (
      await prisma.db.user.findUniqueOrThrow({ where: { id: marta.id } })
    ).email

    const byEmail = await findDetails(
      team.owner,
      workspaceLog(team),
      `?searchTerm=${encodeURIComponent(email.toUpperCase())}`,
    )

    expect(byName.marks.toSorted()).toEqual(['as-actor', 'as-target'])
    expect(byEmail.marks.toSorted()).toEqual(['as-actor', 'as-target'])
    expect(byEmail.total).toBe(2)
  })

  test.each([
    ['100% done', ['100% done']],
    ['a_c', ['a_c']],
  ])('takes %s as plain characters, never as a pattern', async (text, expected) => {
    const team = await createTeam('Escape')

    for (const mark of ['100% done', '100x done', 'a_c', 'abc']) {
      await addEvent(team.id, team.owner.id, mark)
    }

    const result = await findDetails(
      team.owner,
      workspaceLog(team),
      `?searchTerm=${encodeURIComponent(text)}`,
    )

    expect(result.marks).toEqual(expected)
  })

  test('takes a quote and SQL in the text as text', async () => {
    const team = await createTeam('Injection')

    await addEvent(team.id, team.owner.id, 'one')

    const text = encodeURIComponent(`'; DROP TABLE audit_events; --`)

    const found = await findDetails(
      team.owner,
      workspaceLog(team),
      `?searchTerm=${text}`,
    )

    const all = await findDetails(team.owner, workspaceLog(team), '')

    expect(found).toEqual({ marks: [], total: 0, status: 200 })
    expect(all.marks).toContain('one')
  })

  test('never finds the events of another workspace or of the accounts', async () => {
    const team = await createTeam('Mine')

    const other = await createTeam('Other')

    const needle = crypto.randomUUID().slice(0, 8)

    await addEvent(team.id, team.owner.id, `mine-${needle}`)
    await addEvent(other.id, other.owner.id, `foreign-${needle}`)
    await addEvent(other.id, team.owner.id, `foreign-actor-${needle}`)
    await addEvent(null, team.owner.id, `account-${needle}`)

    const byDetails = await findDetails(
      team.owner,
      workspaceLog(team),
      `?searchTerm=${needle}`,
    )

    const byActor = await findDetails(
      team.owner,
      workspaceLog(team),
      `?searchTerm=Ada&actorId=${team.owner.id}`,
    )

    const foreign = await getLog(
      team.owner,
      workspaceLog(other),
      `?searchTerm=${needle}`,
    )

    expect(byDetails.marks).toEqual([`mine-${needle}`])
    expect(byActor.marks).not.toContain(`foreign-actor-${needle}`)
    expect(byActor.marks).not.toContain(`account-${needle}`)
    expect(foreign.status).toBe(404)
  })
})

describe('the filters of the workspace log on PostgreSQL', () => {
  test('combines the type, the actor and the days and counts after the filter', async () => {
    const team = await createTeam('Filters')

    const member = await addMember(team, 'member')

    const at = (day: string) => `${day}T09:00:00.000Z`

    await addEvent(team.id, member.id, 'edge-start', {
      type: PROJECT_DELETED,
      at: '2026-11-01T00:00:00.000Z',
    })
    await addEvent(team.id, member.id, 'edge-end', {
      type: PROJECT_DELETED,
      at: '2026-11-30T23:59:59.999Z',
    })
    await addEvent(team.id, member.id, 'mid', {
      type: PROJECT_DELETED,
      at: at('2026-11-15'),
    })
    await addEvent(team.id, member.id, 'too-early', {
      type: PROJECT_DELETED,
      at: '2026-10-31T23:59:59.999Z',
    })
    await addEvent(team.id, member.id, 'too-late', {
      type: PROJECT_DELETED,
      at: '2026-12-01T00:00:00.000Z',
    })
    await addEvent(team.id, member.id, 'wrong-type', { at: at('2026-11-15') })
    await addEvent(team.id, team.owner.id, 'wrong-actor', {
      type: PROJECT_DELETED,
      at: at('2026-11-15'),
    })

    const query = `?type=project_deleted&actorId=${member.id}&from=2026-11-01&to=2026-11-30`

    const all = await findDetails(team.owner, workspaceLog(team), query)

    const second = await findDetails(
      team.owner,
      workspaceLog(team),
      `${query}&pageSize=2&page=2`,
    )

    expect(all.marks).toEqual(['edge-end', 'mid', 'edge-start'])
    expect(all.total).toBe(3)
    expect(second).toEqual({ marks: ['edge-start'], total: 3, status: 200 })
  })
  test('orders the found events newest first, equal times by id, and keeps the total past the end', async () => {
    const team = await createTeam('Order')

    const same = new Date('2026-11-15T09:00:00.000Z')

    const prefix = crypto.randomUUID().slice(0, 8)

    const ids = [
      `${prefix}-0000-7000-8000-000000000001`,
      `${prefix}-0000-7000-8000-000000000002`,
    ]

    for (const [index, id] of ids.entries()) {
      await prisma.db.auditEvent.create({
        data: {
          id,
          type: PROJECT_CREATED,
          actorId: team.owner.id,
          workspaceId: team.id,
          details: { mark: `tie-${index}` },
          createdAt: same,
        },
      })
    }

    await addEvent(team.id, team.owner.id, 'tie-newer', {
      at: '2026-11-16T09:00:00.000Z',
    })

    const all = await findDetails(team.owner, workspaceLog(team), '?searchTerm=tie-')

    const past = await findDetails(
      team.owner,
      workspaceLog(team),
      '?searchTerm=tie-&page=9',
    )

    expect(all.marks).toEqual(['tie-newer', 'tie-1', 'tie-0'])
    expect(past).toEqual({ marks: [], total: 3, status: 200 })
  })
})

describe('the search and the filters of the admin log on PostgreSQL', () => {
  test('finds the events of the accounts by their details, never those of a workspace', async () => {
    const admin = await registerAdmin()

    const team = await createTeam('Hidden')

    const needle = crypto.randomUUID().slice(0, 8)

    await addEvent(null, team.owner.id, `account-${needle}`, {
      type: PASSWORD_CHANGED,
    })
    await addEvent(team.id, team.owner.id, `workspace-${needle}`, {
      type: PASSWORD_CHANGED,
    })

    const byDetails = await findDetails(
      admin,
      ADMIN_AUDIT_PATH,
      `?searchTerm=${needle}`,
    )

    const byType = await findDetails(
      admin,
      ADMIN_AUDIT_PATH,
      `?type=password_changed&actorId=${team.owner.id}&searchTerm=${needle}`,
    )

    expect(byDetails).toEqual({
      marks: [`account-${needle}`],
      total: 1,
      status: 200,
    })
    expect(byType.marks).toEqual([`account-${needle}`])
  })

  test('answers 404 to an account that is not the admin, and 400 to a wrong filter', async () => {
    const admin = await registerAdmin()

    const team = await createTeam('Plain')

    const asOwner = await getLog(team.owner, ADMIN_AUDIT_PATH, '?searchTerm=a')

    const wrong = await getLog(
      admin,
      ADMIN_AUDIT_PATH,
      '?from=2026-11-02&to=2026-11-01',
    )

    expect(asOwner.status).toBe(404)
    expect(wrong.status).toBe(400)
    expect(wrong.body.error.details).toHaveProperty('to')
  })
})
