import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { statusesResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest, addStatus } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const STATUSES_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB/statuses`

let app: INestApplication
let jwtService: JwtService
let server: App

function seedProject() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY)

  return { teamId, projectId: project.id, project, users }
}

function list(userId: string, path = STATUSES_PATH) {
  return sendAs(server, jwtService, 'get', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/statuses', () => {
  test.each([OWNER, ADMIN, MEMBER])('lists the statuses for a %s', async (role) => {
    const { projectId, users } = seedProject()

    addStatus(projectId, 'a', { name: 'Backlog', category: 'backlog' })

    const response = await list(users[role].id)

    const { statuses } = statusesResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(statuses.map(({ name }) => name)).toEqual(['Backlog'])
  })

  test('answers every field of a status and no rank', async () => {
    const { projectId, users } = seedProject()

    const status = addStatus(projectId, 'a', {
      name: 'Review',
      color: 'purple',
      category: 'started',
    })

    const response = await list(users[OWNER].id)

    expect(response.body).toEqual({
      statuses: [
        { id: status.id, name: 'Review', color: 'purple', category: 'started' },
      ],
    })
  })

  test('lists the statuses in the order of their ranks as plain strings', async () => {
    const { projectId, users } = seedProject()

    addStatus(projectId, 'a', { name: 'lower case' })
    addStatus(projectId, 'V', { name: 'middle' })
    addStatus(projectId, 'B', { name: 'upper case' })
    addStatus(projectId, '5', { name: 'digit' })

    const response = await list(users[OWNER].id)

    const names = statusesResponseSchema
      .parse(response.body)
      .statuses.map(({ name }) => name)

    expect(names).toEqual(['digit', 'upper case', 'middle', 'lower case'])
  })

  test('breaks a tie of two equal ranks by the id', async () => {
    const { projectId, users } = seedProject()

    const second = addStatus(projectId, 'a', {
      id: '0195d6c0-0000-7000-8000-000000000002',
    })

    const first = addStatus(projectId, 'a', {
      id: '0195d6c0-0000-7000-8000-000000000001',
    })

    const response = await list(users[OWNER].id)

    const ids = statusesResponseSchema
      .parse(response.body)
      .statuses.map(({ id }) => id)

    expect(ids).toEqual([first.id, second.id])
  })

  test('lists the statuses of an archived project', async () => {
    const { teamId, users } = seedProject()

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addStatus(archived.id, 'a', { name: 'Old column' })

    const response = await list(
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/OLD/statuses`,
    )

    expect(response.status).toBe(200)
    expect(statusesResponseSchema.parse(response.body).statuses).toHaveLength(1)
  })

  test('lists only the statuses of this project', async () => {
    const { projectId, teamId, users } = seedProject()

    addStatus(projectId, 'a', { name: 'Mine' })
    addStatus(addProject(teamId, 'OTH').id, 'a', { name: 'Other' })

    const response = await list(users[OWNER].id)

    const names = statusesResponseSchema
      .parse(response.body)
      .statuses.map(({ name }) => name)

    expect(names).toEqual(['Mine'])
  })

  test('is a 404 for a guest who was not added to the project', async () => {
    const { projectId, users } = seedProject()

    addStatus(projectId, 'a')

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('lists the statuses for a guest added to the project', async () => {
    const { projectId, project, users } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    addStatus(projectId, 'a', { name: 'Backlog' })

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(200)
    expect(
      statusesResponseSchema.parse(response.body).statuses.map(({ name }) => name),
    ).toEqual(['Backlog'])
  })

  test('is a 404 for someone outside the workspace', async () => {
    seedProject()

    const stranger = addUser('Stan')

    const response = await list(stranger.id)

    expect(response.status).toBe(404)
  })

  test('is a 404 for a project key that does not exist', async () => {
    const { users } = seedProject()

    const response = await list(
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/NOPE/statuses`,
    )

    expect(response.status).toBe(404)
  })

  test('is a 404 for the key of a project in another workspace', async () => {
    const { users } = seedProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, 'FOR')

    const response = await list(
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/FOR/statuses`,
    )

    expect(response.status).toBe(404)
  })

  test('is a 400 for a malformed key', async () => {
    const { users } = seedProject()

    const response = await list(
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/web/statuses`,
    )

    expect(response.status).toBe(400)
  })

  test('is a 401 without a token', async () => {
    seedProject()

    const response = await request(server).get(STATUSES_PATH)

    expect(response.status).toBe(401)
  })
})
