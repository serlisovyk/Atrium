import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { membersResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { ROLE_ORDER, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addUser } from '@tests/support/seed/users'
import { join, seedTeam as seedTeamOf } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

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
  method: 'get' | 'patch' | 'delete',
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

describe('GET /api/v1/workspaces/:slug/members', () => {
  test.each(ROLE_ORDER)('lists the members for a %s', async (role) => {
    const team = seedTeam()

    const response = await send('get', team[role].id, MEMBERS_PATH)

    const { members } = membersResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(members.map((member) => member.role)).toEqual(ROLE_ORDER)
  })

  test('answers the public fields of every member and nothing else', async () => {
    const team = seedTeam()

    const response = await send('get', team[GUEST].id, MEMBERS_PATH)

    expect(response.body.members[0]).toEqual({
      userId: team[OWNER].id,
      name: 'Owen',
      email: 'owen@example.com',
      role: OWNER,
      joinedAt: new Date(1000).toISOString(),
    })
  })

  test('sorts by role, then by the joining date', async () => {
    const team = seedTeam()
    const early = addUser('Early')
    const late = addUser('Late')
    join(late.id, teamId, MEMBER)
    join(early.id, teamId, MEMBER)

    const response = await send('get', team[OWNER].id, MEMBERS_PATH)

    const names = membersResponseSchema
      .parse(response.body)
      .members.map(({ name }) => name)

    expect(names).toEqual(['Owen', 'Alice', 'Mia', 'Late', 'Early', 'Gus'])
  })

  test('answers 404 to a non-member, as to a missing workspace', async () => {
    seedTeam()
    const stranger = addUser('Stranger')

    const foreign = await send('get', stranger.id, MEMBERS_PATH)
    const missing = await send(
      'get',
      stranger.id,
      '/api/v1/workspaces/nothing/members',
    )

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(MEMBERS_PATH)

    expect(response.status).toBe(401)
  })
})
