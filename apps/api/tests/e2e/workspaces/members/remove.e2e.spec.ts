import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addUser } from '@tests/support/seed/users'
import {
  join,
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

describe('DELETE /api/v1/workspaces/:slug/members/:userId', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets the owner remove a %s', async (target) => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[target].id}`,
    )

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(roleOf(team[target].id)).toBeUndefined()
  })

  test.each([MEMBER, GUEST])('lets an admin remove a %s', async (target) => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[target].id}`,
    )

    expect(response.status).toBe(204)
    expect(roleOf(team[target].id)).toBeUndefined()
  })

  test('answers 403 FORBIDDEN to an admin who removes the owner or another admin', async () => {
    const team = seedTeam()
    const other = addUser('Other')
    join(other.id, teamId, ADMIN)

    for (const target of [team[OWNER].id, other.id]) {
      const response = await send(
        'delete',
        team[ADMIN].id,
        `${MEMBERS_PATH}/${target}`,
      )

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    }

    expect(roleOf(team[OWNER].id)).toBe(OWNER)
    expect(roleOf(other.id)).toBe(ADMIN)
  })

  test.each([MEMBER, GUEST])(
    'answers 403 FORBIDDEN to a %s who removes another member',
    async (role) => {
      const team = seedTeam()
      const other = addUser('Other')
      join(other.id, teamId, GUEST)

      const response = await send(
        'delete',
        team[role].id,
        `${MEMBERS_PATH}/${other.id}`,
      )

      expect(response.status).toBe(403)
      expect(roleOf(other.id)).toBe(GUEST)
    },
  )

  test('answers 400 to a user id that is not a uuid', async () => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, `${MEMBERS_PATH}/nope`)

    expect(response.status).toBe(400)
  })

  test('answers 404 for a user who is not in the workspace', async () => {
    const team = seedTeam()
    const outsider = addUser('Outsider')

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${outsider.id}`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 when the member is removed between the check and the write', async () => {
    const team = seedTeam()
    fakePrisma.membership.deleteMany.mockImplementationOnce(() => {
      db.memberships.splice(
        db.memberships.findIndex(({ userId }) => userId === team[GUEST].id),
        1,
      )

      return Promise.resolve({ count: 0 })
    })

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[GUEST].id}`,
    )

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(roleOf(team[GUEST].id)).toBeUndefined()
  })

  test('answers 404 and keeps the member when the role changes between the check and the write', async () => {
    const team = seedTeam()
    fakePrisma.membership.deleteMany.mockImplementationOnce(() => {
      const membership = db.memberships.find(
        ({ userId }) => userId === team[GUEST].id,
      )

      if (membership) membership.role = ADMIN

      return Promise.resolve({ count: 0 })
    })

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[GUEST].id}`,
    )

    expect(response.status).toBe(404)
    expect(roleOf(team[GUEST].id)).toBe(ADMIN)
  })

  test('answers 404 to a stranger of the workspace and removes nobody', async () => {
    const team = seedTeam()
    const stranger = addUser('Stranger')

    const response = await send(
      'delete',
      stranger.id,
      `${MEMBERS_PATH}/${team[GUEST].id}`,
    )

    expect(response.status).toBe(404)
    expect(db.memberships).toHaveLength(4)
  })

  test('answers 409 OWNER_CANNOT_LEAVE to the owner who removes themselves by id', async () => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[OWNER].id}`,
    )

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'OWNER_CANNOT_LEAVE',
    )
    expect(roleOf(team[OWNER].id)).toBe(OWNER)
  })

  test.each([ADMIN, MEMBER, GUEST])(
    'lets a %s leave by their own id',
    async (role) => {
      const team = seedTeam()

      const response = await send(
        'delete',
        team[role].id,
        `${MEMBERS_PATH}/${team[role].id}`,
      )

      expect(response.status).toBe(204)
      expect(roleOf(team[role].id)).toBeUndefined()
    },
  )
})
