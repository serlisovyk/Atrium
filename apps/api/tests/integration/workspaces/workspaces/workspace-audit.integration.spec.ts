import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  createInviteResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@workspace-audit-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => server,
    () => prisma,
    EMAIL_DOMAIN,
  )

function auditPath(team: Pick<Team, 'slug'>, query = '') {
  return `${WORKSPACES_PATH}/${team.slug}/audit${query}`
}

function sendAs(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  return request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

async function listTypes(session: Session, team: Pick<Team, 'slug'>) {
  const response = await sendAs('get', session, auditPath(team))

  const { events } = auditEventsResponseSchema.parse(response.body)

  return events.map(({ type }) => type)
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

describe('the workspace audit log on PostgreSQL', () => {
  test('shows the owner every event of a workspace, newest first', async () => {
    const team = await createTeam('Audit')

    const sam = await registerUser()

    const admin = await addMember(team, ADMIN)

    const member = await addMember(team, MEMBER)

    const renamed = { slug: `${team.slug}-2` }

    const path = `${WORKSPACES_PATH}/${renamed.slug}`

    await sendAs('patch', team.owner, `${WORKSPACES_PATH}/${team.slug}`, {
      name: 'Renamed',
      slug: renamed.slug,
    })

    const link = await sendAs('post', team.owner, `${path}/invites`, {
      role: MEMBER,
      maxUses: 1,
    })

    const { invite, token } = createInviteResponseSchema.parse(link.body)

    await sendAs('post', sam, `/api/v1/invites/${token}/accept`)
    await sendAs('patch', admin, `${path}/members/${member.id}`, { role: GUEST })
    await sendAs('delete', admin, `${path}/members/${member.id}`)
    await sendAs('delete', sam, `${path}/members/me`)
    await sendAs('post', team.owner, `${path}/transfer`, { userId: admin.id })

    const response = await sendAs('get', admin, auditPath(renamed, '?pageSize=100'))

    const { events, total } = auditEventsResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(total).toBe(9)
    expect(events.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.OWNERSHIP_TRANSFERRED,
      AUDIT_EVENT_TYPE.MEMBER_LEFT,
      AUDIT_EVENT_TYPE.MEMBER_REMOVED,
      AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
      AUDIT_EVENT_TYPE.INVITE_USED,
      AUDIT_EVENT_TYPE.INVITE_CREATED,
      AUDIT_EVENT_TYPE.WORKSPACE_SLUG_CHANGED,
      AUDIT_EVENT_TYPE.WORKSPACE_RENAMED,
      AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
    ])
    expect(events[0]?.target).toMatchObject({ id: admin.id })
    expect(events[4]?.details).toEqual({ inviteId: invite.id, role: MEMBER })
    expect(events[3]?.details).toEqual({ from: MEMBER, to: GUEST })
    expect(JSON.stringify(response.body)).not.toContain(token)
  })

  test('hides the log from a member and a stranger with the same 404', async () => {
    const team = await createTeam('Hidden')

    const member = await addMember(team, MEMBER)

    const stranger = await registerUser()

    const asMember = await sendAs('get', member, auditPath(team))

    const asStranger = await sendAs('get', stranger, auditPath(team))

    expect(asMember.status).toBe(404)
    expect(asStranger.status).toBe(404)
    expect(asStranger.body).toEqual(asMember.body)
  })

  test('lists only the events of its own workspace', async () => {
    const first = await createTeam('First')

    const second = await createTeam('Second')

    expect(await listTypes(first.owner, first)).toEqual([
      AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
    ])
    expect(await listTypes(second.owner, second)).toEqual([
      AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
    ])
    expect((await sendAs('get', first.owner, auditPath(second))).status).toBe(404)
  })

  test('pages the events and counts all of them', async () => {
    const team = await createTeam('Paged')

    await sendAs('patch', team.owner, `${WORKSPACES_PATH}/${team.slug}`, {
      name: 'Paged again',
    })

    const response = await sendAs(
      'get',
      team.owner,
      auditPath(team, '?page=2&pageSize=1'),
    )

    const { events, total } = auditEventsResponseSchema.parse(response.body)

    expect(total).toBe(2)
    expect(events.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
    ])
  })

  test('keeps the events of a deleted workspace and shows them nowhere', async () => {
    const team = await createTeam('Gone')

    await sendAs('delete', team.owner, `${WORKSPACES_PATH}/${team.slug}`, {
      name: 'Gone',
    })

    const stored = await prisma.db.auditEvent.findMany({
      where: { workspaceId: team.id },
      orderBy: { id: 'asc' },
    })

    const read = await sendAs('get', team.owner, auditPath(team))

    expect(stored.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
      AUDIT_EVENT_TYPE.WORKSPACE_DELETED,
    ])
    expect(stored[1]?.details).toEqual({ name: 'Gone', slug: team.slug })
    expect(read.status).toBe(404)
  })
})
