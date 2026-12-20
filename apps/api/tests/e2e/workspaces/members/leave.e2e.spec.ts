import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addUser } from '@tests/support/seed/users'
import {
  roleOf as roleIn,
  seedTeam as seedTeamOf,
} from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MEMBERS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/members`

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function roleOf(userId: string, workspaceId = teamId) {
  return roleIn(userId, workspaceId)
}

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

describe('DELETE /api/v1/workspaces/:slug/members/me', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets a %s leave', async (role) => {
    const team = seedTeam()

    const response = await send('delete', team[role].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(204)
    expect(roleOf(team[role].id)).toBeUndefined()
    expect(db.memberships).toHaveLength(3)
  })

  test('answers 409 OWNER_CANNOT_LEAVE to the owner, who stays the owner', async () => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, `${MEMBERS_PATH}/me`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('OWNER_CANNOT_LEAVE')
    expect(roleOf(team[OWNER].id)).toBe(OWNER)
    expect(db.memberships).toHaveLength(4)
  })

  test('is matched before :userId, not rejected as a malformed id', async () => {
    const team = seedTeam()

    const response = await send('delete', team[GUEST].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(204)
    expect(fakePrisma.membership.deleteMany).toHaveBeenCalledWith({
      where: { userId: team[GUEST].id, workspaceId: teamId, role: GUEST },
    })
  })

  test('answers 404 to a non-member and 401 without a token', async () => {
    seedTeam()
    const stranger = addUser('Stranger')

    const foreign = await send('delete', stranger.id, `${MEMBERS_PATH}/me`)
    const anonymous = await request(server).delete(`${MEMBERS_PATH}/me`)

    expect(foreign.status).toBe(404)
    expect(anonymous.status).toBe(401)
  })
})
