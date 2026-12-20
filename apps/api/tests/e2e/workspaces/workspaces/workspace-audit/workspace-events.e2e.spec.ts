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
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

const NAME = 'Our Team'

const WORKSPACES_PATH = '/api/v1/workspaces'

const WORKSPACE_PATH = `${WORKSPACES_PATH}/${TEAM_SLUG}`

const TRANSFER_PATH = `${WORKSPACE_PATH}/transfer`

let app: INestApplication
let jwtService: JwtService
let server: App

function send(
  method: 'post' | 'patch' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

function typesOf() {
  return db.auditEvents.map(({ type }) => type)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the audit event of creating a workspace', () => {
  test('is written with the creator as actor and the name and slug as details', async () => {
    const ada = addUser('Ada')

    const response = await send('post', ada.id, WORKSPACES_PATH, {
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

    await send('post', ada.id, WORKSPACES_PATH, { name: 'My Team' })

    expect(db.auditEvents[0]?.details).toEqual({ name: 'My Team', slug: 'my-team' })
  })

  test('is written once when a built slug had to be retried', async () => {
    const ada = addUser('Ada')

    await send('post', ada.id, WORKSPACES_PATH, { name: 'My Team' })
    await send('post', ada.id, WORKSPACES_PATH, { name: 'My Team' })

    expect(db.auditEvents.map(({ details }) => details?.slug)).toEqual([
      'my-team',
      'my-team-2',
    ])
  })

  test('is not written for a slug that is taken or a body that is invalid', async () => {
    const ada = addUser('Ada')

    seedTeam(TEAM_SLUG, NAME)

    const taken = await send('post', ada.id, WORKSPACES_PATH, {
      name: 'Other',
      slug: TEAM_SLUG,
    })

    const invalid = await send('post', ada.id, WORKSPACES_PATH, { name: '' })

    expect(taken.status).toBe(409)
    expect(invalid.status).toBe(400)
    expect(db.auditEvents).toEqual([])
  })

  test('leaves no workspace when the event cannot be written', async () => {
    const ada = addUser('Ada')

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send('post', ada.id, WORKSPACES_PATH, { name: 'Team' })

    expect(response.status).toBe(500)
    expect(db.workspaces).toEqual([])
    expect(db.memberships).toEqual([])
  })
})

describe('the audit events of changing a workspace', () => {
  test('writes workspace_renamed with the old and the new name', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await send('patch', team[ADMIN].id, WORKSPACE_PATH, {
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

    await send('patch', team[OWNER].id, WORKSPACE_PATH, { slug: 'new-slug' })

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

    await send('patch', team[OWNER].id, WORKSPACE_PATH, {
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

    const response = await send('patch', team[OWNER].id, WORKSPACE_PATH, {
      name: NAME,
      slug: TEAM_SLUG,
    })

    expect(response.status).toBe(200)
    expect(db.auditEvents).toEqual([])
  })

  test('writes nothing for a slug that is taken, a member or an empty body', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    seedTeam('other')

    const taken = await send('patch', team[OWNER].id, WORKSPACE_PATH, {
      slug: 'other',
    })

    const forbidden = await send('patch', team[MEMBER].id, WORKSPACE_PATH, {
      name: 'Mine',
    })

    const empty = await send('patch', team[OWNER].id, WORKSPACE_PATH, {})

    expect([taken.status, forbidden.status, empty.status]).toEqual([409, 403, 400])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the old name when the event cannot be written', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send('patch', team[OWNER].id, WORKSPACE_PATH, {
      name: 'New Name',
    })

    expect(response.status).toBe(500)
    expect(db.workspaces[0]?.name).toBe(NAME)
  })
})

describe('the audit event of deleting a workspace', () => {
  test('is written with the name and the slug and keeps the earlier events', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    await send('patch', team[OWNER].id, WORKSPACE_PATH, { name: 'Renamed' })

    const response = await send('delete', team[OWNER].id, WORKSPACE_PATH, {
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

    const mismatch = await send('delete', team[OWNER].id, WORKSPACE_PATH, {
      name: 'Wrong',
    })

    const forbidden = await send('delete', team[ADMIN].id, WORKSPACE_PATH, {
      name: NAME,
    })

    expect([mismatch.status, forbidden.status]).toEqual([400, 403])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the workspace when the event cannot be written', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send('delete', team[OWNER].id, WORKSPACE_PATH, {
      name: NAME,
    })

    expect(response.status).toBe(500)
    expect(db.workspaces).toHaveLength(1)
  })
})

describe('the audit event of transferring ownership', () => {
  test('is written with the old owner as actor and the new owner as target', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await send('post', team[OWNER].id, TRANSFER_PATH, {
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

    const self = await send('post', team[OWNER].id, TRANSFER_PATH, {
      userId: team[OWNER].id,
    })

    const outsider = await send('post', team[OWNER].id, TRANSFER_PATH, {
      userId: stranger.id,
    })

    const forbidden = await send('post', team[ADMIN].id, TRANSFER_PATH, {
      userId: team[MEMBER].id,
    })

    expect([self.status, outsider.status, forbidden.status]).toEqual([400, 404, 403])
    expect(db.auditEvents).toEqual([])
  })

  test('keeps the owner when the event cannot be written', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    fakePrisma.auditEvent.create.mockRejectedValueOnce(new Error('connection lost'))

    const response = await send('post', team[OWNER].id, TRANSFER_PATH, {
      userId: team[MEMBER].id,
    })

    const owners = db.memberships.filter(({ role }) => role === OWNER)

    expect(response.status).toBe(500)
    expect(owners.map(({ userId }) => userId)).toEqual([team[OWNER].id])
  })
})
