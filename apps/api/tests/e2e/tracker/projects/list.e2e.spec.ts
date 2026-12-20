import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { projectsResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addProject, addProjectGuest, addStatus } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const PROJECTS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects`

let app: INestApplication
let jwtService: JwtService
let server: App

function list(userId: string, path = PROJECTS_PATH) {
  return sendAs(server, jwtService, 'get', userId, path)
}

function keysOf(body: unknown) {
  return projectsResponseSchema.parse(body).projects.map(({ key }) => key)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects', () => {
  test.each([OWNER, ADMIN, MEMBER])('lists every project to a %s', async (role) => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)
    addProject(teamId, 'API')

    const response = await list(team[role].id)

    expect(response.status).toBe(200)
    expect(keysOf(response.body)).toEqual([PROJECT_KEY, 'API'])
  })

  test('lists active and archived projects together, oldest first', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, 'OLD', { archivedAt: new Date() })
    addProject(teamId, 'NEW')

    const response = await list(team[OWNER].id)

    const { projects } = projectsResponseSchema.parse(response.body)

    expect(
      projects.map(({ key, archivedAt }) => [key, archivedAt !== null]),
    ).toEqual([
      ['OLD', true],
      ['NEW', false],
    ])
  })

  test('counts the tasks of each project, the trashed ones left out', async () => {
    const { teamId, users: team } = seedTeam()
    const web = addProject(teamId, PROJECT_KEY)
    const api = addProject(teamId, 'API')

    addProject(teamId, 'EMP')

    const webStatus = addStatus(web.id, 'a')
    const apiStatus = addStatus(api.id, 'a')

    addTask(web, webStatus.id, team[OWNER].id)
    addTask(web, webStatus.id, team[OWNER].id)
    addTask(web, webStatus.id, team[OWNER].id, { deletedAt: new Date() })
    addTask(api, apiStatus.id, team[OWNER].id, { deletedAt: new Date() })

    const response = await list(team[OWNER].id)

    const { projects } = projectsResponseSchema.parse(response.body)

    expect(projects.map(({ key, taskCount }) => [key, taskCount])).toEqual([
      [PROJECT_KEY, 2],
      ['API', 0],
      ['EMP', 0],
    ])
  })

  test('does not count the tasks of a project of another workspace', async () => {
    const { teamId, users: team } = seedTeam()
    const { id: otherId } = addWorkspace('other')
    const mine = addProject(teamId, PROJECT_KEY)
    const theirs = addProject(otherId, 'OTH')

    const theirStatus = addStatus(theirs.id, 'a')

    addStatus(mine.id, 'a')
    addTask(theirs, theirStatus.id, team[OWNER].id)

    const response = await list(team[OWNER].id)

    const { projects } = projectsResponseSchema.parse(response.body)

    expect(projects.map(({ key, taskCount }) => [key, taskCount])).toEqual([
      [PROJECT_KEY, 0],
    ])
  })

  test('answers an empty list when there are no projects', async () => {
    const { users: team } = seedTeam()

    const response = await list(team[OWNER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ projects: [] })
  })

  test('answers an empty list to a guest, who is in no project yet', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await list(team[GUEST].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ projects: [] })
  })

  test('lists to a guest only the projects they were added to, archived ones too', async () => {
    const { teamId, users: team } = seedTeam()
    const other = addUser('Greta')

    join(other.id, teamId, GUEST)
    addProjectGuest(addProject(teamId, PROJECT_KEY), team[GUEST].id)
    addProject(teamId, 'API')
    addProjectGuest(
      addProject(teamId, 'OLD', { archivedAt: new Date() }),
      team[GUEST].id,
    )
    addProjectGuest(addProject(teamId, 'OTH'), other.id)

    const response = await list(team[GUEST].id)

    expect(keysOf(response.body)).toEqual([PROJECT_KEY, 'OLD'])
  })

  test('lists only the projects of this workspace', async () => {
    const { teamId, users: team } = seedTeam()
    const { id: otherId } = addWorkspace('other')

    addProject(teamId, PROJECT_KEY)
    addProject(otherId, 'OTH')

    const response = await list(team[OWNER].id)

    expect(keysOf(response.body)).toEqual([PROJECT_KEY])
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { teamId } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await list(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain(PROJECT_KEY)
  })

  test('answers 404 for a workspace that does not exist', async () => {
    const { users: team } = seedTeam()

    const response = await list(
      team[OWNER].id,
      '/api/v1/workspaces/nowhere/projects',
    )

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedTeam()

    const response = await request(server).get(PROJECTS_PATH)

    expect(response.status).toBe(401)
  })
})
