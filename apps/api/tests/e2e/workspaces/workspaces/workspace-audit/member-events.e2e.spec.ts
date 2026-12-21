import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'
import { roleOf, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/members/:userId, the audit event', () => {
  test('is written with the actor, the member and the old and new role', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().members(team[MEMBER].id), {
        role: ADMIN,
      })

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
    const { users: team } = seedTeam()

    const stranger = addUser('Sam')

    const forbidden = await api
      .as(team[ADMIN].id)
      .patch(API_ROUTES.workspace().members(team[OWNER].id), {
        role: MEMBER,
      })

    const unknown = await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().members(stranger.id), {
        role: GUEST,
      })

    const toOwner = await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().members(team[MEMBER].id), {
        role: OWNER,
      })

    expect([forbidden.status, unknown.status, toOwner.status]).toEqual([
      403, 404, 400,
    ])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the old role when the event cannot be written', async () => {
    const { teamId, users: team } = seedTeam()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().members(team[MEMBER].id), {
        role: ADMIN,
      })

    expect(response.status).toBe(500)
    expect(roleOf(team[MEMBER].id, teamId)).toBe(MEMBER)
  })
})

describe('DELETE /api/v1/workspaces/:slug/members/:userId, the audit event', () => {
  test('is written with the actor and the removed member', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[ADMIN].id)
      .delete(API_ROUTES.workspace().members(team[GUEST].id))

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
    const { users: team } = seedTeam()

    const stranger = addUser('Sam')

    const forbidden = await api
      .as(team[MEMBER].id)
      .delete(API_ROUTES.workspace().members(team[GUEST].id))

    const unknown = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members(stranger.id))

    expect([forbidden.status, unknown.status]).toEqual([403, 404])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the member when the event cannot be written', async () => {
    const { teamId, users: team } = seedTeam()

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(team[ADMIN].id)
      .delete(API_ROUTES.workspace().members(team[GUEST].id))

    expect(response.status).toBe(500)
    expect(roleOf(team[GUEST].id, teamId)).toBe(GUEST)
  })
})

describe('DELETE /api/v1/workspaces/:slug/members/me, the audit event', () => {
  test('is written with the member as actor and target', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[MEMBER].id)
      .delete(API_ROUTES.workspace().members('me'))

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
    const { users: team } = seedTeam()

    await api
      .as(team[GUEST].id)
      .delete(API_ROUTES.workspace().members(team[GUEST].id))

    expect(db.auditEvents.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.MEMBER_LEFT,
    ])
  })

  test('is not written for the owner, who cannot leave', async () => {
    const { users: team } = seedTeam()

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members('me'))

    expect(response.status).toBe(409)
    expect(db.auditEvents).toEqual([])
  })
})
