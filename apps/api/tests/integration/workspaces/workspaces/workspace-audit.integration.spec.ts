import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  createInviteResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Session, Team } from '@tests/support/integration/types'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@workspace-audit-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

async function listTypes(session: Session, team: Pick<Team, 'slug'>) {
  const response = await api.as(session).get(API_ROUTES.workspace(team.slug).audit)

  const { events } = auditEventsResponseSchema.parse(response.body)

  return events.map(({ type }) => type)
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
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

    const workspace = API_ROUTES.workspace(renamed.slug)

    await api.as(team.owner).patch(API_ROUTES.workspace(team.slug).root, {
      name: 'Renamed',
      slug: renamed.slug,
    })

    const link = await api.as(team.owner).post(workspace.invites(), {
      role: MEMBER,
      maxUses: 1,
    })

    const { invite, token } = createInviteResponseSchema.parse(link.body)

    await api.as(sam).post(API_ROUTES.invites.accept(token))
    await api.as(admin).patch(workspace.members(member.id), { role: GUEST })
    await api.as(admin).delete(workspace.members(member.id))
    await api.as(sam).delete(workspace.members('me'))
    await api.as(team.owner).post(workspace.transfer, { userId: admin.id })

    const response = await api
      .as(admin)
      .get(`${API_ROUTES.workspace(renamed.slug).audit}?pageSize=100`)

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

    const asMember = await api.as(member).get(API_ROUTES.workspace(team.slug).audit)

    const asStranger = await api
      .as(stranger)
      .get(API_ROUTES.workspace(team.slug).audit)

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
    expect(
      (await api.as(first.owner).get(API_ROUTES.workspace(second.slug).audit))
        .status,
    ).toBe(404)
  })

  test('pages the events and counts all of them', async () => {
    const team = await createTeam('Paged')

    await api.as(team.owner).patch(API_ROUTES.workspace(team.slug).root, {
      name: 'Paged again',
    })

    const response = await api
      .as(team.owner)
      .get(`${API_ROUTES.workspace(team.slug).audit}?page=2&pageSize=1`)

    const { events, total } = auditEventsResponseSchema.parse(response.body)

    expect(total).toBe(2)
    expect(events.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
    ])
  })

  test('keeps the events of a deleted workspace and shows them nowhere', async () => {
    const team = await createTeam('Gone')

    await api.as(team.owner).delete(API_ROUTES.workspace(team.slug).root, {
      name: 'Gone',
    })

    const storedAuditEvents = await prisma.db.auditEvent.findMany({
      where: { workspaceId: team.id },
      orderBy: { id: 'asc' },
    })

    const read = await api.as(team.owner).get(API_ROUTES.workspace(team.slug).audit)

    expect(storedAuditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
      AUDIT_EVENT_TYPE.WORKSPACE_DELETED,
    ])
    expect(storedAuditEvents[1]?.details).toEqual({ name: 'Gone', slug: team.slug })
    expect(read.status).toBe(404)
  })
})
