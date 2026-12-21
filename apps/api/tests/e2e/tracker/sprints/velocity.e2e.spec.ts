import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  SPRINT_VELOCITY_MAX,
  velocityResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/sprints/velocity', () => {
  test('answers an empty list for a project without a completed sprint', async () => {
    const { users, project } = seedSprintProject()

    addSprint(project)
    addSprint(project, { state: 'active', startPoints: 5 })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintVelocity)

    expect(response.status).toBe(200)
    expect(velocityResponseSchema.parse(response.body)).toEqual({ sprints: [] })
  })

  test('answers the points of two completed sprints by number', async () => {
    const { users, project } = seedSprintProject()

    const second = addSprint(project, {
      number: 2,
      name: 'Sprint 2',
      state: 'completed',
      startPoints: 21,
      completedPoints: 18,
    })

    const first = addSprint(project, {
      number: 1,
      name: 'Sprint 1',
      state: 'completed',
      startPoints: 13,
      completedPoints: 8,
    })

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().sprintVelocity)

    expect(velocityResponseSchema.parse(response.body).sprints).toEqual([
      {
        id: first.id,
        number: 1,
        name: 'Sprint 1',
        startPoints: 13,
        completedPoints: 8,
      },
      {
        id: second.id,
        number: 2,
        name: 'Sprint 2',
        startPoints: 21,
        completedPoints: 18,
      },
    ])
  })

  test('answers the last ten completed sprints', async () => {
    const { users, project } = seedSprintProject()

    for (let number = 1; number <= SPRINT_VELOCITY_MAX + 2; number++) {
      addSprint(project, {
        number,
        state: 'completed',
        startPoints: 5,
        completedPoints: 3,
      })
    }

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintVelocity)

    const { sprints } = velocityResponseSchema.parse(response.body)

    expect(sprints.map(({ number }) => number)).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ])
  })

  test('leaves out the sprints of another project', async () => {
    const { teamId, users, project } = seedSprintProject()

    const other = addProject(teamId, 'OTH', { sprintsEnabled: true })

    addSprint(project, { state: 'completed', startPoints: 3, completedPoints: 3 })
    addSprint(other, { state: 'completed', startPoints: 8, completedPoints: 8 })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintVelocity)

    expect(velocityResponseSchema.parse(response.body).sprints).toHaveLength(1)
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'lets the %s read, a guest of the project included',
    async (role) => {
      const { users, project } = seedSprintProject()

      addProjectGuest(project, users[GUEST].id)
      addSprint(project, { state: 'completed', startPoints: 3, completedPoints: 3 })

      const response = await api
        .as(users[role].id)
        .get(API_ROUTES.workspace().project().sprintVelocity)

      expect(response.status).toBe(200)
      expect(velocityResponseSchema.parse(response.body).sprints).toHaveLength(1)
    },
  )

  test('reads an archived project and one with sprints off', async () => {
    const { users, project } = seedSprintProject(false)

    project.archivedAt = new Date()
    addSprint(project, { state: 'completed', startPoints: 3, completedPoints: 3 })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintVelocity)

    expect(response.status).toBe(200)
  })

  test('answers 401 without a token', async () => {
    seedSprintProject()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().sprintVelocity,
    )

    expect(response.status).toBe(401)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users } = seedSprintProject()

    const response = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().project().sprintVelocity)

    expect(response.status).toBe(404)
  })

  test('answers 404 to a user of another workspace and for an unknown project', async () => {
    const { users } = seedSprintProject()

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const foreign = await api
      .as(stranger.id)
      .get(API_ROUTES.workspace().project().sprintVelocity)
    const unknown = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project('NOPE').sprintVelocity)

    expect(foreign.status).toBe(404)
    expect(unknown.status).toBe(404)
  })

  test('answers 400 for a malformed key', async () => {
    const { users } = seedSprintProject()

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project('web').sprintVelocity)

    expect(response.status).toBe(400)
  })
})
