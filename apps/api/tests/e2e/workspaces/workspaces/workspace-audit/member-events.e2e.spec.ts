import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addUser } from '@tests/support/seed/users'
import { roleOf, seedTeam as seedTeamOf } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MEMBERS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/members`

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function seedTeam() {
  const { teamId: id, users } = seedTeamOf(TEAM_SLUG)

  teamId = id

  return users
}

function send(
  method: 'patch' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the audit event of changing a role', () => {
  test('is written with the actor, the member and the old and new role', async () => {
    const team = seedTeam()

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      {
        role: ADMIN,
      },
    )

    expect(response.status).toBe(200)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
        actorId: team[OWNER].id,
        targetId: team[MEMBER].id,
        workspaceId: teamId,
        reason: null,
        details: { from: MEMBER, to: ADMIN },
        createdAt: expect.any(Date),
      },
    ])
  })

  test('is not written when the matrix forbids it, the member is unknown or the role is owner', async () => {
    const team = seedTeam()

    const stranger = addUser('Sam')

    const forbidden = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[OWNER].id}`,
      {
        role: MEMBER,
      },
    )

    const unknown = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${stranger.id}`,
      {
        role: GUEST,
      },
    )

    const toOwner = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      {
        role: OWNER,
      },
    )

    expect([forbidden.status, unknown.status, toOwner.status]).toEqual([
      403, 404, 400,
    ])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the old role when the event cannot be written', async () => {
    const team = seedTeam()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      {
        role: ADMIN,
      },
    )

    expect(response.status).toBe(500)
    expect(roleOf(team[MEMBER].id, teamId)).toBe(MEMBER)
  })
})

describe('the audit event of removing a member', () => {
  test('is written with the actor and the removed member', async () => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[GUEST].id}`,
    )

    expect(response.status).toBe(204)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.MEMBER_REMOVED,
        actorId: team[ADMIN].id,
        targetId: team[GUEST].id,
        workspaceId: teamId,
        reason: null,
        details: null,
        createdAt: expect.any(Date),
      },
    ])
  })

  test('is not written when the matrix forbids it or the member is unknown', async () => {
    const team = seedTeam()

    const stranger = addUser('Sam')

    const forbidden = await send(
      'delete',
      team[MEMBER].id,
      `${MEMBERS_PATH}/${team[GUEST].id}`,
    )

    const unknown = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${stranger.id}`,
    )

    expect([forbidden.status, unknown.status]).toEqual([403, 404])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the member when the event cannot be written', async () => {
    const team = seedTeam()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send(
      'delete',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[GUEST].id}`,
    )

    expect(response.status).toBe(500)
    expect(roleOf(team[GUEST].id, teamId)).toBe(GUEST)
  })
})

describe('the audit event of leaving', () => {
  test('is written with the member as actor and target', async () => {
    const team = seedTeam()

    const response = await send('delete', team[MEMBER].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(204)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.MEMBER_LEFT,
        actorId: team[MEMBER].id,
        targetId: team[MEMBER].id,
        workspaceId: teamId,
        reason: null,
        details: null,
        createdAt: expect.any(Date),
      },
    ])
  })

  test('is written for a removal of the caller by their own id', async () => {
    const team = seedTeam()

    await send('delete', team[GUEST].id, `${MEMBERS_PATH}/${team[GUEST].id}`)

    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.MEMBER_LEFT,
    ])
  })

  test('is not written for the owner, who cannot leave', async () => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(409)
    expect(db.auditEvents).toEqual([])
  })
})
