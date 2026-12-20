import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  projectResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import {
  addWorkspace,
  join,
  seedTeam as seedTeamOf,
} from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const WEB_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB`

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function seedTeam() {
  const { teamId: id, users } = seedTeamOf(TEAM_SLUG)

  teamId = id

  return users
}

function open(userId: string, path = WEB_PATH) {
  return sendAs(server, jwtService, 'get', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key', () => {
  test.each([OWNER, ADMIN, MEMBER])('opens a project for a %s', async (role) => {
    const team = seedTeam()

    const stored = addProject(teamId, PROJECT_KEY, {
      name: 'Website',
      description: 'The public site',
    })

    const response = await open(team[role].id)

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(project).toMatchObject({
      id: stored.id,
      name: 'Website',
      key: PROJECT_KEY,
      description: 'The public site',
      archivedAt: null,
    })
  })

  test('opens an archived project', async () => {
    const team = seedTeam()

    addProject(teamId, PROJECT_KEY, {
      archivedAt: new Date('2026-12-08T10:00:00.000Z'),
    })

    const response = await open(team[MEMBER].id)

    expect(projectResponseSchema.parse(response.body).project.archivedAt).toBe(
      '2026-12-08T10:00:00.000Z',
    )
  })

  test('answers 404 to a guest, who is in no project yet', async () => {
    const team = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await open(team[GUEST].id)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
  })

  test('opens to a guest the projects they were added to, an archived one too, and no other', async () => {
    const team = seedTeam()

    addProjectGuest(addProject(teamId, PROJECT_KEY), team[GUEST].id)
    addProjectGuest(
      addProject(teamId, 'OLD', { archivedAt: new Date() }),
      team[GUEST].id,
    )
    addProject(teamId, 'API')

    const added = await open(team[GUEST].id)

    const archived = await open(
      team[GUEST].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/OLD`,
    )

    const other = await open(
      team[GUEST].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/API`,
    )

    expect(added.status).toBe(200)
    expect(archived.status).toBe(200)
    expect(other.status).toBe(404)
  })

  test('answers 404 to a guest who was added to another project only', async () => {
    const team = seedTeam()

    addProject(teamId, PROJECT_KEY)
    addProjectGuest(addProject(teamId, 'API'), team[GUEST].id)

    const response = await open(team[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 for a key no project has', async () => {
    const team = seedTeam()

    addProject(teamId, 'API')

    const response = await open(team[OWNER].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to the owner of another workspace that has the key', async () => {
    seedTeam()

    const { id: otherId } = addWorkspace('other')
    const outsider = addUser('Olga')

    join(outsider.id, otherId, OWNER)
    addProject(teamId, PROJECT_KEY)

    const response = await open(outsider.id)

    expect(response.status).toBe(404)
  })

  test('does not open the project of another workspace through this slug', async () => {
    const team = seedTeam()
    const { id: otherId } = addWorkspace('other')

    addProject(otherId, PROJECT_KEY)

    const response = await open(team[OWNER].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace, the same as for a missing project', async () => {
    seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await open(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('Project WEB')
  })

  test.each(['web', 'W', 'WEBSITE', 'W1B'])(
    'answers 400 VALIDATION_FAILED for the key %s',
    async (key) => {
      const team = seedTeam()

      const response = await open(
        team[OWNER].id,
        `/api/v1/workspaces/${TEAM_SLUG}/projects/${key}`,
      )

      expect(response.status).toBe(400)
      expect(errorResponseSchema.parse(response.body).error.code).toBe(
        'VALIDATION_FAILED',
      )
    },
  )

  test('answers 401 without a token', async () => {
    seedTeam()

    const response = await request(server).get(WEB_PATH)

    expect(response.status).toBe(401)
  })
})
