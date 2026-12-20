import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  memberResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { ROLE_ORDER, TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, roleOf, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MEMBERS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/members`

const PROJECTS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects`

let app: INestApplication
let jwtService: JwtService
let server: App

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

describe('PATCH /api/v1/workspaces/:slug/members/:userId', () => {
  test('lets the owner give every role to a member', async () => {
    const { teamId, users: team } = seedTeam()

    for (const role of [ADMIN, GUEST, MEMBER]) {
      const response = await send(
        'patch',
        team[OWNER].id,
        `${MEMBERS_PATH}/${team[MEMBER].id}`,
        { role },
      )

      const { member } = memberResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(member).toMatchObject({ userId: team[MEMBER].id, role })
      expect(roleOf(team[MEMBER].id, teamId)).toBe(role)
    }
  })

  test.each([ADMIN, MEMBER])(
    'deletes the project guest rows of a guest who becomes a %s',
    async (role) => {
      const { teamId, users: team } = seedTeam()
      const other = addUser('Greta')

      join(other.id, teamId, GUEST)

      const project = addProject(teamId, PROJECT_KEY)

      addProjectGuest(project, team[GUEST].id)
      addProjectGuest(project, other.id)

      const response = await send(
        'patch',
        team[OWNER].id,
        `${MEMBERS_PATH}/${team[GUEST].id}`,
        { role },
      )

      expect(response.status).toBe(200)
      expect(db.projectGuests).toHaveLength(1)
      expect(db.projectGuests[0]?.membershipId).toBe(
        db.memberships.find(({ userId }) => userId === other.id)?.id,
      )
    },
  )

  test('starts a member made a guest with no projects', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    await send('patch', team[OWNER].id, `${MEMBERS_PATH}/${team[MEMBER].id}`, {
      role: GUEST,
    })

    const response = await send('get', team[MEMBER].id, PROJECTS_PATH)

    expect(db.projectGuests).toHaveLength(0)
    expect(response.body).toEqual({ projects: [] })
  })

  test('keeps the project guest rows when a guest stays a guest', async () => {
    const { teamId, users: team } = seedTeam()

    addProjectGuest(addProject(teamId, PROJECT_KEY), team[GUEST].id)

    await send('patch', team[ADMIN].id, `${MEMBERS_PATH}/${team[GUEST].id}`, {
      role: GUEST,
    })

    expect(db.projectGuests).toHaveLength(1)
  })

  test('lets the owner change an admin', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[ADMIN].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(200)
    expect(roleOf(team[ADMIN].id, teamId)).toBe(GUEST)
  })

  test.each([MEMBER, GUEST])('lets an admin make a %s a guest', async (target) => {
    const { teamId, users: team } = seedTeam()

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[target].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(200)
    expect(roleOf(team[target].id, teamId)).toBe(GUEST)
  })

  test('answers 403 FORBIDDEN to an admin who changes the owner', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[OWNER].id}`,
      { role: MEMBER },
    )

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(roleOf(team[OWNER].id, teamId)).toBe(OWNER)
  })

  test('answers 403 FORBIDDEN to an admin who changes another admin', async () => {
    const { teamId, users: team } = seedTeam()
    const other = addUser('Other')
    join(other.id, teamId, ADMIN)

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${other.id}`,
      { role: MEMBER },
    )

    expect(response.status).toBe(403)
    expect(roleOf(other.id, teamId)).toBe(ADMIN)
  })

  test('answers 403 FORBIDDEN to an admin who makes a member an admin', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      { role: ADMIN },
    )

    expect(response.status).toBe(403)
    expect(roleOf(team[MEMBER].id, teamId)).toBe(MEMBER)
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'answers 403 FORBIDDEN to a %s who changes themselves',
    async (role) => {
      const { teamId, users: team } = seedTeam()

      const response = await send(
        'patch',
        team[role].id,
        `${MEMBERS_PATH}/${team[role].id}`,
        { role: role === GUEST ? MEMBER : GUEST },
      )

      expect(response.status).toBe(403)
      expect(roleOf(team[role].id, teamId)).toBe(role)
    },
  )

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (role) => {
    const { teamId, users: team } = seedTeam()
    const other = addUser('Other')
    join(other.id, teamId, GUEST)

    const response = await send(
      'patch',
      team[role].id,
      `${MEMBERS_PATH}/${other.id}`,
      { role: MEMBER },
    )

    expect(response.status).toBe(403)
    expect(roleOf(other.id, teamId)).toBe(GUEST)
  })

  test.each([OWNER, ADMIN])(
    'answers 400 to the role owner from an %s',
    async (actor) => {
      const { teamId, users: team } = seedTeam()

      const response = await send(
        'patch',
        team[actor].id,
        `${MEMBERS_PATH}/${team[MEMBER].id}`,
        { role: OWNER },
      )

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(400)
      expect(error.code).toBe('VALIDATION_FAILED')
      expect(error.details).toEqual({ role: 'INVALID' })
      expect(roleOf(team[MEMBER].id, teamId)).toBe(MEMBER)
    },
  )

  test.each([
    ['an empty body', {}],
    ['an unknown role', { role: 'boss' }],
  ])('answers 400 to %s', async (_label, body) => {
    const { users: team } = seedTeam()

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      body,
    )

    expect(response.status).toBe(400)
  })

  test('answers 400 to a user id that is not a uuid', async () => {
    const { users: team } = seedTeam()

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/not-a-uuid`,
      { role: MEMBER },
    )

    expect(response.status).toBe(400)
  })

  test('answers 404 for a user who is not in the workspace, whoever asks', async () => {
    const { users: team } = seedTeam()
    const outsider = addUser('Outsider')

    for (const role of ROLE_ORDER) {
      const response = await send(
        'patch',
        team[role].id,
        `${MEMBERS_PATH}/${outsider.id}`,
        { role: MEMBER },
      )

      expect(response.status).toBe(404)
    }
  })

  test('answers 404 for a member of another workspace', async () => {
    const { users: team } = seedTeam()
    const foreignMember = addUser('Foreign')
    const foreign = addWorkspace('other')
    join(foreignMember.id, foreign.id, MEMBER)

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${foreignMember.id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(404)
    expect(roleOf(foreignMember.id, foreign.id)).toBe(MEMBER)
  })

  test('answers 404 to a stranger of the workspace, never 403', async () => {
    const { teamId, users: team } = seedTeam()
    const stranger = addUser('Stranger')

    const response = await send(
      'patch',
      stranger.id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(404)
    expect(roleOf(team[MEMBER].id, teamId)).toBe(MEMBER)
  })

  test('writes only while the target still has the role that was read', async () => {
    const { teamId, users: team } = seedTeam()

    fakePrisma.membership.findUnique.mockImplementationOnce(() => {
      const target = db.memberships.find(({ userId }) => userId === team[MEMBER].id)

      if (!target) return Promise.resolve(null)

      const row = {
        ...target,
        user: db.users.find(({ id }) => id === target.userId),
      }

      // The target is promoted between the read and the write.
      target.role = ADMIN

      return Promise.resolve(row)
    })

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(404)
    expect(roleOf(team[MEMBER].id, teamId)).toBe(ADMIN)
  })
})
