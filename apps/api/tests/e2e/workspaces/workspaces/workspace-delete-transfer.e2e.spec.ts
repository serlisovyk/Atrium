import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  WORKSPACE_ROLE,
  workspaceResponseSchema,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { ROLE_ORDER, TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const NAME = 'Our Team'

let app: INestApplication
let api: ApiClient

function rolesOf() {
  return Object.fromEntries(db.memberships.map(({ userId, role }) => [userId, role]))
}

function countOwners() {
  return db.memberships.filter(({ role }) => role === OWNER).length
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug', () => {
  test('deletes the workspace for the owner who confirms its name', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().root, {
        name: NAME,
      })

    expect(response.status).toBe(204)
    expect(response.body).toEqual({})
    expect(db.workspaces.length).toBe(0)
    expect(db.memberships).toHaveLength(0)
  })

  test.each([ADMIN, MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[role].id)
      .delete(API_ROUTES.workspace().root, {
        name: NAME,
      })

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(fakePrisma.workspace.delete).not.toHaveBeenCalled()
  })

  test.each([
    ['a wrong name', { name: 'Other' }, 'INVALID'],
    ['a name in another case', { name: 'our team' }, 'INVALID'],
    ['an empty name', { name: '' }, 'REQUIRED'],
    ['no name', {}, 'REQUIRED'],
  ])('answers 400 to %s and deletes nothing', async (_label, body, code) => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().root, body)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { name: code },
    })
    expect(db.workspaces.length).toBe(1)
    expect(fakePrisma.workspace.delete).not.toHaveBeenCalled()
  })

  test('answers 404 to a non-member, as to a missing workspace', async () => {
    seedTeam(TEAM_SLUG, NAME)
    const stranger = addUser('Other')

    const foreign = await api
      .as(stranger.id)
      .delete(API_ROUTES.workspace().root, { name: NAME })
    const missing = await api
      .as(stranger.id)
      .delete(API_ROUTES.workspace('nothing').root, {
        name: NAME,
      })

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
    expect(db.workspaces.length).toBe(1)
  })

  test('answers 404 to every former member afterwards', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    await api.as(team[OWNER].id).delete(API_ROUTES.workspace().root, { name: NAME })

    for (const role of ROLE_ORDER) {
      const response = await api
        .as(team[role].id)
        .delete(API_ROUTES.workspace().root, {
          name: NAME,
        })

      expect(response.status).toBe(404)
    }
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.delete(API_ROUTES.workspace().root, {
      name: NAME,
    })

    expect(response.status).toBe(401)
  })
})

describe('POST /api/v1/workspaces/:slug/transfer', () => {
  test.each([ADMIN, MEMBER, GUEST])(
    'makes a %s the owner and the former owner an admin',
    async (role) => {
      const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

      const response = await api
        .as(team[OWNER].id)
        .post(API_ROUTES.workspace().transfer, {
          userId: team[role].id,
        })

      const { workspace } = workspaceResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(workspace).toMatchObject({ id: teamId, slug: TEAM_SLUG, role: ADMIN })
      expect(rolesOf()[team[role].id]).toBe(OWNER)
      expect(rolesOf()[team[OWNER].id]).toBe(ADMIN)
      expect(countOwners()).toBe(1)
    },
  )

  test('deletes the project guest rows of a guest who becomes the owner', async () => {
    const { teamId, users: team } = seedTeam(TEAM_SLUG, NAME)

    addProjectGuest(addProject(teamId, PROJECT_KEY), team[GUEST].id)

    await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, { userId: team[GUEST].id })

    expect(db.projectGuests).toHaveLength(0)
  })

  test.each([ADMIN, MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[role].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: team[role].id === team[MEMBER].id ? team[GUEST].id : team[MEMBER].id,
      })

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(rolesOf()[team[OWNER].id]).toBe(OWNER)
  })

  test('answers 404 when the user is not a member and changes nothing', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)
    const stranger = addUser('Other')

    const response = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: stranger.id,
      })

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(rolesOf()[team[OWNER].id]).toBe(OWNER)
    expect(countOwners()).toBe(1)
  })

  test('answers 404 for a member of another workspace', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)
    const other = addUser('Other')
    join(other.id, randomUUID(), MEMBER)

    const response = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: other.id,
      })

    expect(response.status).toBe(404)
    expect(rolesOf()[other.id]).toBe(MEMBER)
    expect(countOwners()).toBe(1)
  })

  test('rolls back the promotion when the caller is no longer the owner', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)
    const [ownership] = db.memberships
    fakePrisma.membership.updateMany.mockImplementationOnce(({ data }) => {
      if (ownership) ownership.role = ADMIN

      const target = db.memberships.find(({ userId }) => userId === team[MEMBER].id)

      const role = Object.values(WORKSPACE_ROLE).find(
        (candidate) => candidate === data?.role,
      )

      if (target && role) target.role = role

      return Promise.resolve({ count: 1 })
    })

    const response = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: team[MEMBER].id,
      })

    expect(response.status).toBe(403)
    expect(rolesOf()[team[MEMBER].id]).toBe(MEMBER)
  })

  test.each([
    ['the id of the caller', (ownerId: string) => ({ userId: ownerId })],
    ['a malformed id', () => ({ userId: 'me' })],
    ['no id', () => ({})],
  ])('answers 400 to %s and changes nothing', async (_label, toBody) => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, toBody(team[OWNER].id))

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(countOwners()).toBe(1)
    expect(rolesOf()[team[OWNER].id]).toBe(OWNER)
  })

  test('answers 404 to a non-member, as to a missing workspace', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)
    const stranger = addUser('Other')

    const foreign = await api.as(stranger.id).post(API_ROUTES.workspace().transfer, {
      userId: team[MEMBER].id,
    })
    const missing = await api
      .as(stranger.id)
      .post(API_ROUTES.workspace('nothing').transfer, {
        userId: team[MEMBER].id,
      })

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
    expect(countOwners()).toBe(1)
  })

  test('lets the former owner do nothing more than an admin', async () => {
    const { users: team } = seedTeam(TEAM_SLUG, NAME)

    await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, { userId: team[MEMBER].id })

    const again = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().transfer, {
        userId: team[OWNER].id,
      })
    const deletion = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().root, {
        name: NAME,
      })

    expect([again.status, deletion.status]).toEqual([403, 403])
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.post(API_ROUTES.workspace().transfer, {
      userId: randomUUID(),
    })

    expect(response.status).toBe(401)
  })
})
