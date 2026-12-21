import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  createInviteResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'
import { roleOf, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const UNKNOWN_TOKEN = 'a'.repeat(43)

let app: INestApplication
let api: ApiClient

async function createInvite(
  userId: string,
  role: WorkspaceRole = MEMBER,
  maxUses: number | null = 1,
) {
  const response = await api
    .as(userId)
    .post(API_ROUTES.workspace().invites(), { role, maxUses })

  return createInviteResponseSchema.parse(response.body)
}

function acceptAs(userId: string, token: string) {
  return api.as(userId).post(API_ROUTES.invites.accept(token))
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/invites, the audit event', () => {
  test('is written with the creator, the id and the role of the invite', async () => {
    const { teamId, users: team } = seedTeam()

    const { invite } = await createInvite(team[ADMIN].id, GUEST)

    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.INVITE_CREATED,
        actorId: team[ADMIN].id,
        targetId: null,
        workspaceId: teamId,
        reason: null,
        details: { inviteId: invite.id, role: GUEST },
        createdAt: expect.any(Date),
      },
    ])
  })

  test('holds neither the token nor its hash', async () => {
    const { users: team } = seedTeam()

    const { token } = await createInvite(team[OWNER].id)

    const serializedAuditEvents = JSON.stringify(db.auditEvents)

    expect(serializedAuditEvents).not.toContain(token)
    expect(serializedAuditEvents).not.toContain(db.invites[0]?.tokenHash)
  })

  test('is not written for a role the caller cannot give or a member caller', async () => {
    const { users: team } = seedTeam()

    const tooHigh = await api
      .as(team[ADMIN].id)
      .post(API_ROUTES.workspace().invites(), { role: ADMIN })

    const forbidden = await api
      .as(team[MEMBER].id)
      .post(API_ROUTES.workspace().invites(), {
        role: GUEST,
      })

    expect([tooHigh.status, forbidden.status]).toEqual([403, 403])
    expect(db.auditEvents).toEqual([])
  })

  test('leaves no invite when the event cannot be written', async () => {
    const { users: team } = seedTeam()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().invites(), {
        role: MEMBER,
      })

    expect(response.status).toBe(500)
    expect(db.invites).toEqual([])
  })
})

describe('DELETE /api/v1/workspaces/:slug/invites/:id, the audit event', () => {
  test('is written with the revoker, the id and the role of the invite', async () => {
    const { teamId, users: team } = seedTeam()

    const { invite } = await createInvite(team[OWNER].id, GUEST)

    const response = await api
      .as(team[ADMIN].id)
      .delete(API_ROUTES.workspace().invites(invite.id))

    expect(response.status).toBe(204)
    expect(db.auditEvents.at(-1)).toEqual({
      id: expect.any(String),
      type: AUDIT_EVENT_TYPE.INVITE_REVOKED,
      actorId: team[ADMIN].id,
      targetId: null,
      workspaceId: teamId,
      reason: null,
      details: { inviteId: invite.id, role: GUEST },
      createdAt: expect.any(Date),
    })
  })

  test('is not written for a link that is revoked, unknown or above the caller', async () => {
    const { users: team } = seedTeam()

    const { invite } = await createInvite(team[OWNER].id, ADMIN)

    const { invite: spent } = await createInvite(team[OWNER].id)

    await api.as(team[OWNER].id).delete(API_ROUTES.workspace().invites(spent.id))

    const events = db.auditEvents.length

    const forbidden = await api
      .as(team[ADMIN].id)
      .delete(API_ROUTES.workspace().invites(invite.id))

    const again = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().invites(spent.id))

    const unknown = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().invites(crypto.randomUUID()))

    expect([forbidden.status, again.status, unknown.status]).toEqual([403, 404, 404])
    expect(db.auditEvents).toHaveLength(events)
  })

  test('keeps the link active when the event cannot be written', async () => {
    const { users: team } = seedTeam()

    const { invite } = await createInvite(team[OWNER].id)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().invites(invite.id))

    expect(response.status).toBe(500)
    expect(db.invites[0]?.revokedAt).toBeNull()
  })
})

describe('POST /api/v1/invites/:token/accept, the audit event', () => {
  test('is written with the new member as actor and the id and role of the invite', async () => {
    const { teamId, users: team } = seedTeam()

    const sam = addUser('Sam')

    const { invite, token } = await createInvite(team[OWNER].id, GUEST)

    const response = await acceptAs(sam.id, token)

    expect(response.status).toBe(200)
    expect(db.auditEvents.at(-1)).toEqual({
      id: expect.any(String),
      type: AUDIT_EVENT_TYPE.INVITE_USED,
      actorId: sam.id,
      targetId: null,
      workspaceId: teamId,
      reason: null,
      details: { inviteId: invite.id, role: GUEST },
      createdAt: expect.any(Date),
    })
  })

  test('holds neither the token nor its hash', async () => {
    const { users: team } = seedTeam()

    const { token } = await createInvite(team[OWNER].id)

    await acceptAs(addUser('Sam').id, token)

    const serializedAuditEvents = JSON.stringify(db.auditEvents)

    expect(serializedAuditEvents).not.toContain(token)
    expect(serializedAuditEvents).not.toContain(db.invites[0]?.tokenHash)
  })

  test('is not written again for a member who opens the link', async () => {
    const { users: team } = seedTeam()

    const { token } = await createInvite(team[OWNER].id, MEMBER, null)

    const sam = addUser('Sam')

    await acceptAs(sam.id, token)
    await acceptAs(sam.id, token)
    await acceptAs(team[GUEST].id, token)

    const used = db.auditEvents.filter(
      ({ type }) => type === AUDIT_EVENT_TYPE.INVITE_USED,
    )

    expect(used.map(({ actorId }) => actorId)).toEqual([sam.id])
  })

  test('is not written for an unknown link or one that is spent', async () => {
    const { users: team } = seedTeam()

    const { token } = await createInvite(team[OWNER].id)

    await acceptAs(addUser('Sam').id, token)

    const spent = await acceptAs(addUser('Tom').id, token)

    const unknown = await acceptAs(addUser('Una').id, UNKNOWN_TOKEN)

    const used = db.auditEvents.filter(
      ({ type }) => type === AUDIT_EVENT_TYPE.INVITE_USED,
    )

    expect([spent.status, unknown.status]).toEqual([404, 404])
    expect(used).toHaveLength(1)
  })

  test('does not join the person when the event cannot be written', async () => {
    const { teamId, users: team } = seedTeam()

    const sam = addUser('Sam')

    const { token } = await createInvite(team[OWNER].id)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await acceptAs(sam.id, token)

    expect(response.status).toBe(500)
    expect(roleOf(sam.id, teamId)).toBeUndefined()
    expect(db.invites[0]?.usedCount).toBe(0)
  })
})
