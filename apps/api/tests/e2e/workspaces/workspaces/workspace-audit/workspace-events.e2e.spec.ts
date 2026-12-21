import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

const NAME = 'Our Team'

let app: INestApplication
let api: ApiClient

function typesOf() {
  return db.auditEvents.map(({ type }) => type)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces, the audit event', () => {
  test('is written with the creator as actor and the name and slug as details', async () => {
    const ada = addUser('Ada')

    const response = await api.as(ada.id).post(API_ROUTES.workspaces, {
      name: 'Team',
      slug: 'our-team',
    })

    expect(response.status).toBe(201)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.WORKSPACE_CREATED,
        actorId: ada.id,
        targetId: null,
        workspaceId: response.body.workspace.id,
        reason: null,
        details: { name: 'Team', slug: 'our-team' },
        createdAt: expect.any(Date),
      },
    ])
  })

  test('holds the slug built from the name', async () => {
    const ada = addUser('Ada')

    await api.as(ada.id).post(API_ROUTES.workspaces, { name: 'My Team' })

    expect(db.auditEvents[0]?.details).toEqual({ name: 'My Team', slug: 'my-team' })
  })

  test('is written once when a built slug had to be retried', async () => {
    const ada = addUser('Ada')

    await api.as(ada.id).post(API_ROUTES.workspaces, { name: 'My Team' })
    await api.as(ada.id).post(API_ROUTES.workspaces, { name: 'My Team' })

    expect(db.auditEvents).toMatchObject([
      { details: { slug: 'my-team' } },
      { details: { slug: 'my-team-2' } },
    ])
  })

  test('is not written for a slug that is taken or a body that is invalid', async () => {
    const ada = addUser('Ada')

    seedTeam(TEAM_SLUG, NAME)

    const taken = await api.as(ada.id).post(API_ROUTES.workspaces, {
      name: 'Other',
      slug: TEAM_SLUG,
    })

    const invalid = await api.as(ada.id).post(API_ROUTES.workspaces, { name: '' })

    expect(taken.status).toBe(409)
    expect(invalid.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('leaves no workspace when the event cannot be written', async () => {
    const ada = addUser('Ada')

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(ada.id)
      .post(API_ROUTES.workspaces, { name: 'Team' })

    expect(response.status).toBe(500)
    expect(db.workspaces).toEqual([])
    expect(db.memberships).toEqual([])
  })
})

describe('PATCH /api/v1/workspaces/:slug, the audit events', () => {
  test('writes workspace_renamed with the old and the new name', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[ADMIN].id)
      .patch(API_ROUTES.workspace().root, {
        name: 'New Name',
      })

    expect(response.status).toBe(200)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.WORKSPACE_RENAMED,
        actorId: team[ADMIN].id,
        targetId: null,
        workspaceId: teamId,
        reason: null,
        details: { from: NAME, to: 'New Name' },
        createdAt: expect.any(Date),
      },
    ])
  })

  test('writes workspace_slug_changed with the old and the new slug', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().root, { slug: 'new-slug' })

    expect(db.auditEvents).toMatchObject([
      {
        type: AUDIT_EVENT_TYPE.WORKSPACE_SLUG_CHANGED,
        actorId: team[OWNER].id,
        workspaceId: teamId,
        details: { from: TEAM_SLUG, to: 'new-slug' },
      },
    ])
  })

  test('writes both events for a name and a slug changed together', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    await api.as(team[OWNER].id).patch(API_ROUTES.workspace().root, {
      name: 'New Name',
      slug: 'new-slug',
    })

    expect(typesOf().toSorted()).toEqual([
      AUDIT_EVENT_TYPE.WORKSPACE_RENAMED,
      AUDIT_EVENT_TYPE.WORKSPACE_SLUG_CHANGED,
    ])
  })

  test('writes nothing for a name and a slug that stay as they are', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().root, {
        name: NAME,
        slug: TEAM_SLUG,
      })

    expect(response.status).toBe(200)
    expect(db.auditEvents).toEqual([])
  })

  test('writes nothing for a slug that is taken, a member or an empty body', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    seedTeam('other')

    const taken = await api.as(team[OWNER].id).patch(API_ROUTES.workspace().root, {
      slug: 'other',
    })

    const forbidden = await api
      .as(team[MEMBER].id)
      .patch(API_ROUTES.workspace().root, {
        name: 'Mine',
      })

    const empty = await api.as(team[OWNER].id).patch(API_ROUTES.workspace().root, {})

    expect([taken.status, forbidden.status, empty.status]).toEqual([409, 403, 400])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the old name when the event cannot be written', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().root, {
        name: 'New Name',
      })

    expect(response.status).toBe(500)
    expect(db.workspaces[0]?.name).toBe(NAME)
  })
})

describe('DELETE /api/v1/workspaces/:slug, the audit event', () => {
  test('is written with the name and the slug and keeps the earlier events', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    await api
      .as(team[OWNER].id)
      .patch(API_ROUTES.workspace().root, { name: 'Renamed' })

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().root, {
        name: 'Renamed',
      })

    expect(response.status).toBe(204)
    expect(db.workspaces).toEqual([])
    expect(db.auditEvents).toMatchObject([
      { type: AUDIT_EVENT_TYPE.WORKSPACE_RENAMED },
      {
        type: AUDIT_EVENT_TYPE.WORKSPACE_DELETED,
        actorId: team[OWNER].id,
        targetId: null,
        workspaceId: teamId,
        details: { name: 'Renamed', slug: TEAM_SLUG },
      },
    ])
  })

  test('is not written for a wrong name or a role that cannot delete', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const mismatch = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().root, {
        name: 'Wrong',
      })

    const forbidden = await api
      .as(team[ADMIN].id)
      .delete(API_ROUTES.workspace().root, {
        name: NAME,
      })

    expect([mismatch.status, forbidden.status]).toEqual([400, 403])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the workspace when the event cannot be written', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().root, {
        name: NAME,
      })

    expect(response.status).toBe(500)
    expect(db.workspaces).toHaveLength(1)
  })
})

describe('POST /api/v1/workspaces/:slug/transfer, the audit event', () => {
  test('is written with the old owner as actor and the new owner as target', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: team[MEMBER].id,
      })

    expect(response.status).toBe(200)
    expect(db.auditEvents).toEqual([
      {
        id: expect.any(String),
        type: AUDIT_EVENT_TYPE.OWNERSHIP_TRANSFERRED,
        actorId: team[OWNER].id,
        targetId: team[MEMBER].id,
        workspaceId: teamId,
        reason: null,
        details: null,
        createdAt: expect.any(Date),
      },
    ])
  })

  test('is not written for the owner themselves, a stranger or an admin caller', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const stranger = addUser('Sam')

    const self = await api.as(team[OWNER].id).post(API_ROUTES.workspace().transfer, {
      userId: team[OWNER].id,
    })

    const outsider = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: stranger.id,
      })

    const forbidden = await api
      .as(team[ADMIN].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: team[MEMBER].id,
      })

    expect([self.status, outsider.status, forbidden.status]).toEqual([400, 404, 403])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the owner when the event cannot be written', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: team[MEMBER].id,
      })

    const owners = db.memberships.filter(({ role }) => role === OWNER)

    expect(response.status).toBe(500)
    expect(owners.map(({ userId }) => userId)).toEqual([team[OWNER].id])
  })
})
