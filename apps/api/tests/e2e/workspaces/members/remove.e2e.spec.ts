import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'
import { join, roleOf, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/members/:userId', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets the owner remove a %s', async (target) => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members(team[target].id))

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(roleOf(team[target].id, teamId)).toBeUndefined()
  })

  test.each([MEMBER, GUEST])('lets an admin remove a %s', async (target) => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[ADMIN].id)
      .delete(API_ROUTES.workspace().members(team[target].id))

    expect(response.status).toBe(204)
    expect(roleOf(team[target].id, teamId)).toBeUndefined()
  })

  test('answers 403 FORBIDDEN to an admin who removes the owner or another admin', async () => {
    const { teamId, users: team } = seedTeam()
    const other = addUser('Other')
    join(other.id, teamId, ADMIN)

    for (const target of [team[OWNER].id, other.id]) {
      const response = await api
        .as(team[ADMIN].id)
        .delete(API_ROUTES.workspace().members(target))

      expect(response.status).toBe(403)
      expect(errorCodeOf(response)).toBe('FORBIDDEN')
    }

    expect(roleOf(team[OWNER].id, teamId)).toBe(OWNER)
    expect(roleOf(other.id, teamId)).toBe(ADMIN)
  })

  test.each([MEMBER, GUEST])(
    'answers 403 FORBIDDEN to a %s who removes another member',
    async (role) => {
      const { teamId, users: team } = seedTeam()
      const other = addUser('Other')
      join(other.id, teamId, GUEST)

      const response = await api
        .as(team[role].id)
        .delete(API_ROUTES.workspace().members(other.id))

      expect(response.status).toBe(403)
      expect(roleOf(other.id, teamId)).toBe(GUEST)
    },
  )

  test('answers 400 to a user id that is not a uuid', async () => {
    const { users: team } = seedTeam()

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members('nope'))

    expect(response.status).toBe(400)
  })

  test('answers 404 for a user who is not in the workspace', async () => {
    const { users: team } = seedTeam()
    const outsider = addUser('Outsider')

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members(outsider.id))

    expect(response.status).toBe(404)
  })

  test('answers 404 when the member is removed between the check and the write', async () => {
    const { teamId, users: team } = seedTeam()
    fakePrisma.membership.deleteMany.mockImplementationOnce(() => {
      db.memberships.splice(
        db.memberships.findIndex(({ userId }) => userId === team[GUEST].id),
        1,
      )

      return Promise.resolve({ count: 0 })
    })

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members(team[GUEST].id))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(roleOf(team[GUEST].id, teamId)).toBeUndefined()
  })

  test('answers 404 and keeps the member when the role changes between the check and the write', async () => {
    const { teamId, users: team } = seedTeam()
    fakePrisma.membership.deleteMany.mockImplementationOnce(() => {
      const membership = db.memberships.find(
        ({ userId }) => userId === team[GUEST].id,
      )

      if (membership) membership.role = ADMIN

      return Promise.resolve({ count: 0 })
    })

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members(team[GUEST].id))

    expect(response.status).toBe(404)
    expect(roleOf(team[GUEST].id, teamId)).toBe(ADMIN)
  })

  test('answers 404 to a stranger of the workspace and removes nobody', async () => {
    const { users: team } = seedTeam()
    const stranger = addUser('Stranger')

    const response = await api
      .as(stranger.id)
      .delete(API_ROUTES.workspace().members(team[GUEST].id))

    expect(response.status).toBe(404)
    expect(db.memberships).toHaveLength(4)
  })

  test('answers 409 OWNER_CANNOT_LEAVE to the owner who removes themselves by id', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members(team[OWNER].id))

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('OWNER_CANNOT_LEAVE')
    expect(roleOf(team[OWNER].id, teamId)).toBe(OWNER)
  })

  test.each([ADMIN, MEMBER, GUEST])(
    'lets a %s leave by their own id',
    async (role) => {
      const { teamId, users: team } = seedTeam()

      const response = await api
        .as(team[role].id)
        .delete(API_ROUTES.workspace().members(team[role].id))

      expect(response.status).toBe(204)
      expect(roleOf(team[role].id, teamId)).toBeUndefined()
    },
  )
})
