import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { projectsResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { resetFakePrisma } from '../../../support/fake-prisma'
import { sendAs } from '../../../support/requests'
import {
  addProject,
  addProjectGuest,
  addUser,
  addWorkspace,
  join,
  seedTeam as seedTeamOf,
} from '../../../support/seed'
import { createTestApp } from '../../../support/test-app'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const SLUG = 'team'

const PROJECTS_PATH = `/api/v1/workspaces/${SLUG}/projects`

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function seedTeam() {
  const { teamId: id, users } = seedTeamOf(SLUG)

  teamId = id

  return users
}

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
    const team = seedTeam()

    addProject(teamId, 'WEB')
    addProject(teamId, 'API')

    const response = await list(team[role].id)

    expect(response.status).toBe(200)
    expect(keysOf(response.body)).toEqual(['WEB', 'API'])
  })

  test('lists active and archived projects together, oldest first', async () => {
    const team = seedTeam()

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

  test('answers an empty list when there are no projects', async () => {
    const team = seedTeam()

    const response = await list(team[OWNER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ projects: [] })
  })

  test('answers an empty list to a guest, who is in no project yet', async () => {
    const team = seedTeam()

    addProject(teamId, 'WEB')

    const response = await list(team[GUEST].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ projects: [] })
  })

  test('lists to a guest only the projects they were added to, archived ones too', async () => {
    const team = seedTeam()
    const other = addUser('Greta')

    join(other.id, teamId, GUEST)
    addProjectGuest(addProject(teamId, 'WEB'), team[GUEST].id)
    addProject(teamId, 'API')
    addProjectGuest(
      addProject(teamId, 'OLD', { archivedAt: new Date() }),
      team[GUEST].id,
    )
    addProjectGuest(addProject(teamId, 'OTH'), other.id)

    const response = await list(team[GUEST].id)

    expect(keysOf(response.body)).toEqual(['WEB', 'OLD'])
  })

  test('lists only the projects of this workspace', async () => {
    const team = seedTeam()
    const { id: otherId } = addWorkspace('other')

    addProject(teamId, 'WEB')
    addProject(otherId, 'OTH')

    const response = await list(team[OWNER].id)

    expect(keysOf(response.body)).toEqual(['WEB'])
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedTeam()

    addProject(teamId, 'WEB')

    const response = await list(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('WEB')
  })

  test('answers 404 for a workspace that does not exist', async () => {
    const team = seedTeam()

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
