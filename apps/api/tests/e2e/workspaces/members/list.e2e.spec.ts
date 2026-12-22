import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { membersResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { ROLE_ORDER } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'
import { join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/members', () => {
  test.each(ROLE_ORDER)('lists the members for a %s', async (role) => {
    const { users: team } = seedTeam()

    const response = await api
      .as(team[role].id)
      .get(API_ROUTES.workspace().members())

    const { members } = membersResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(members.map((member) => member.role)).toEqual(ROLE_ORDER)
  })

  test('answers the public fields of every member and nothing else', async () => {
    const { users: team } = seedTeam()

    const response = await api
      .as(team[GUEST].id)
      .get(API_ROUTES.workspace().members())

    expect(response.body.members[0]).toEqual({
      userId: team[OWNER].id,
      name: 'Owen',
      email: 'owen@example.com',
      avatarUrl: null,
      role: OWNER,
      joinedAt: new Date(1000).toISOString(),
    })
  })

  test('sorts by role, then by the joining date', async () => {
    const { teamId, users: team } = seedTeam()
    const early = addUser('Early')
    const late = addUser('Late')
    join(late.id, teamId, MEMBER)
    join(early.id, teamId, MEMBER)

    const response = await api
      .as(team[OWNER].id)
      .get(API_ROUTES.workspace().members())

    const names = membersResponseSchema
      .parse(response.body)
      .members.map(({ name }) => name)

    expect(names).toEqual(['Owen', 'Alice', 'Mia', 'Late', 'Early', 'Gus'])
  })

  test('answers 404 to a non-member, as to a missing workspace', async () => {
    seedTeam()
    const stranger = addUser('Stranger')

    const foreign = await api.as(stranger.id).get(API_ROUTES.workspace().members())
    const missing = await api
      .as(stranger.id)
      .get(API_ROUTES.workspace('nothing').members())

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.get(API_ROUTES.workspace().members())

    expect(response.status).toBe(401)
  })
})
