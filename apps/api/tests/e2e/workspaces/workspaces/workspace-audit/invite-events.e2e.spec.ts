import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  createInviteResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addUser } from '@tests/support/seed/users'
import { roleOf, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const INVITES_PATH = `/api/v1/workspaces/${TEAM_SLUG}/invites`

const UNKNOWN_TOKEN = 'a'.repeat(43)

let app: INestApplication
let jwtService: JwtService
let server: App

function send(
  method: 'post' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

async function createInvite(
  userId: string,
  role: WorkspaceRole = MEMBER,
  maxUses: number | null = 1,
) {
  const response = await send('post', userId, INVITES_PATH, { role, maxUses })

  return createInviteResponseSchema.parse(response.body)
}

function acceptAs(userId: string, token: string) {
  return send('post', userId, `/api/v1/invites/${token}/accept`)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the audit event of creating an invite', () => {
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

    const stored = JSON.stringify(db.auditEvents)

    expect(stored).not.toContain(token)
    expect(stored).not.toContain(db.invites[0]?.tokenHash)
  })

  test('is not written for a role the caller cannot give or a member caller', async () => {
    const { users: team } = seedTeam()

    const tooHigh = await send('post', team[ADMIN].id, INVITES_PATH, { role: ADMIN })

    const forbidden = await send('post', team[MEMBER].id, INVITES_PATH, {
      role: GUEST,
    })

    expect([tooHigh.status, forbidden.status]).toEqual([403, 403])
    expect(db.auditEvents).toEqual([])
  })

  test('leaves no invite when the event cannot be written', async () => {
    const { users: team } = seedTeam()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: MEMBER,
    })

    expect(response.status).toBe(500)
    expect(db.invites).toEqual([])
  })
})

describe('the audit event of revoking an invite', () => {
  test('is written with the revoker, the id and the role of the invite', async () => {
    const { teamId, users: team } = seedTeam()

    const { invite } = await createInvite(team[OWNER].id, GUEST)

    const response = await send(
      'delete',
      team[ADMIN].id,
      `${INVITES_PATH}/${invite.id}`,
    )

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

    await send('delete', team[OWNER].id, `${INVITES_PATH}/${spent.id}`)

    const events = db.auditEvents.length

    const forbidden = await send(
      'delete',
      team[ADMIN].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    const again = await send('delete', team[OWNER].id, `${INVITES_PATH}/${spent.id}`)

    const unknown = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${crypto.randomUUID()}`,
    )

    expect([forbidden.status, again.status, unknown.status]).toEqual([403, 404, 404])
    expect(db.auditEvents).toHaveLength(events)
  })

  test('keeps the link active when the event cannot be written', async () => {
    const { users: team } = seedTeam()

    const { invite } = await createInvite(team[OWNER].id)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(500)
    expect(db.invites[0]?.revokedAt).toBeNull()
  })
})

describe('the audit event of using an invite', () => {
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

    const stored = JSON.stringify(db.auditEvents)

    expect(stored).not.toContain(token)
    expect(stored).not.toContain(db.invites[0]?.tokenHash)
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
