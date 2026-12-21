import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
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

describe('DELETE /api/v1/workspaces/:slug/members/me', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets a %s leave', async (role) => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[role].id)
      .delete(API_ROUTES.workspace().members('me'))

    expect(response.status).toBe(204)
    expect(roleOf(team[role].id, teamId)).toBeUndefined()
    expect(db.memberships).toHaveLength(3)
  })

  test('answers 409 OWNER_CANNOT_LEAVE to the owner, who stays the owner', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().members('me'))

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('OWNER_CANNOT_LEAVE')
    expect(roleOf(team[OWNER].id, teamId)).toBe(OWNER)
    expect(db.memberships).toHaveLength(4)
  })

  test('is matched before :userId, not rejected as a malformed id', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await api
      .as(team[GUEST].id)
      .delete(API_ROUTES.workspace().members('me'))

    expect(response.status).toBe(204)
    expect(fakePrisma.membership.deleteMany).toHaveBeenCalledWith({
      where: { userId: team[GUEST].id, workspaceId: teamId, role: GUEST },
    })
  })

  test('answers 404 to a non-member and 401 without a token', async () => {
    seedTeam()
    const stranger = addUser('Stranger')

    const foreign = await api
      .as(stranger.id)
      .delete(API_ROUTES.workspace().members('me'))
    const anonymous = await api.anonymous.delete(
      API_ROUTES.workspace().members('me'),
    )

    expect(foreign.status).toBe(404)
    expect(anonymous.status).toBe(401)
  })
})
