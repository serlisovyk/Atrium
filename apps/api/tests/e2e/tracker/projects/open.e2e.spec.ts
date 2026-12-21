import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { projectResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function open(userId: string, path = API_ROUTES.workspace().project().root) {
  return api.as(userId).get(path)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key', () => {
  test.each([OWNER, ADMIN, MEMBER])('opens a project for a %s', async (role) => {
    const { teamId, users: team } = seedTeam()

    const storedProject = addProject(teamId, PROJECT_KEY, {
      name: 'Website',
      description: 'The public site',
    })

    const response = await open(team[role].id)

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(project).toMatchObject({
      id: storedProject.id,
      name: 'Website',
      key: PROJECT_KEY,
      description: 'The public site',
      archivedAt: null,
    })
  })

  test('opens an archived project', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, {
      archivedAt: new Date('2026-12-08T10:00:00.000Z'),
    })

    const response = await open(team[MEMBER].id)

    expect(projectResponseSchema.parse(response.body).project.archivedAt).toBe(
      '2026-12-08T10:00:00.000Z',
    )
  })

  test('answers 404 to a guest, who is in no project yet', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await open(team[GUEST].id)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('opens to a guest the projects they were added to, an archived one too, and no other', async () => {
    const { teamId, users: team } = seedTeam()

    addProjectGuest(addProject(teamId, PROJECT_KEY), team[GUEST].id)
    addProjectGuest(
      addProject(teamId, 'OLD', { archivedAt: new Date() }),
      team[GUEST].id,
    )
    addProject(teamId, 'API')

    const added = await open(team[GUEST].id)

    const archiveResponse = await open(
      team[GUEST].id,
      API_ROUTES.workspace().project('OLD').root,
    )

    const other = await open(
      team[GUEST].id,
      API_ROUTES.workspace().project('API').root,
    )

    expect(added.status).toBe(200)
    expect(archiveResponse.status).toBe(200)
    expect(other.status).toBe(404)
  })

  test('answers 404 to a guest who was added to another project only', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)
    addProjectGuest(addProject(teamId, 'API'), team[GUEST].id)

    const response = await open(team[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 for a key no project has', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, 'API')

    const response = await open(team[OWNER].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to the owner of another workspace that has the key', async () => {
    const { teamId } = seedTeam()

    const { id: otherId } = addWorkspace('other')
    const outsider = addUser('Olga')

    join(outsider.id, otherId, OWNER)
    addProject(teamId, PROJECT_KEY)

    const response = await open(outsider.id)

    expect(response.status).toBe(404)
  })

  test('does not open the project of another workspace through this slug', async () => {
    const { users: team } = seedTeam()
    const { id: otherId } = addWorkspace('other')

    addProject(otherId, PROJECT_KEY)

    const response = await open(team[OWNER].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace, the same as for a missing project', async () => {
    const { teamId } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await open(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('Project WEB')
  })

  test.each(['web', 'W', 'WEBSITE', 'W1B'])(
    'answers 400 VALIDATION_FAILED for the key %s',
    async (key) => {
      const { users: team } = seedTeam()

      const response = await open(
        team[OWNER].id,
        API_ROUTES.workspace().project(key).root,
      )

      expect(response.status).toBe(400)
      expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    },
  )

  test('answers 401 without a token', async () => {
    seedTeam()

    const response = await api.anonymous.get(API_ROUTES.workspace().project().root)

    expect(response.status).toBe(401)
  })
})
