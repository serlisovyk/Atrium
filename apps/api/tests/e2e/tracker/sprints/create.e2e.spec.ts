import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  sprintResponseSchema,
  SPRINT_STATE,
  SPRINTS_PER_PROJECT_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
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

describe('POST /api/v1/workspaces/:slug/projects/:key/sprints', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets the %s plan a sprint', async (role) => {
    const { users, project } = seedSprintProject()

    const response = await api
      .as(users[role].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    const { sprint } = sprintResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(sprint).toMatchObject({
      number: 1,
      name: 'Sprint 1',
      goal: '',
      startDate: null,
      endDate: null,
      state: 'planned',
      startPoints: null,
      completedPoints: null,
    })
    expect(db.sprints).toHaveLength(1)
    expect(db.sprints[0]?.projectId).toBe(project.id)
  })

  test('numbers the sprints of a project one after another', async () => {
    const { users } = seedSprintProject()

    const first = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})
    const second = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(sprintResponseSchema.parse(first.body).sprint.name).toBe('Sprint 1')
    expect(sprintResponseSchema.parse(second.body).sprint).toMatchObject({
      number: 2,
      name: 'Sprint 2',
    })
  })

  test('does not reuse the number of a deleted sprint', async () => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project)

    db.sprints.splice(db.sprints.indexOf(sprint), 1)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(sprintResponseSchema.parse(response.body).sprint.number).toBe(2)
  })

  test('takes the name, the goal and the dates', async () => {
    const { users } = seedSprintProject()

    const response = await api
      .as(users[MEMBER].id)
      .post(API_ROUTES.workspace().project().sprints(), {
        name: '  Launch  ',
        goal: '  Ship the footer  ',
        startDate: '2026-12-14',
        endDate: '2026-12-28',
      })

    expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
      name: 'Launch',
      goal: 'Ship the footer',
      startDate: '2026-12-14',
      endDate: '2026-12-28',
    })
  })

  test('drops the fields a client may not send', async () => {
    const { users } = seedSprintProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {
        state: 'active',
        number: 9,
        startPoints: 5,
      })

    expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
      state: 'planned',
      number: 1,
      startPoints: null,
    })
  })

  test.each([
    ['a blank name', { name: '   ' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }],
    ['a goal over 1000 characters', { goal: 'g'.repeat(1001) }],
    ['a date that is not a date', { startDate: 'soon' }],
  ])('answers 400 for %s', async (_label, body) => {
    const { users } = seedSprintProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(db.sprints).toHaveLength(0)
  })

  test('blames the end date when it is before the start', async () => {
    const { users } = seedSprintProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {
        startDate: '2026-12-15',
        endDate: '2026-12-14',
      })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      endDate: 'MISMATCH',
    })
  })

  test('does not let a guest of the workspace plan a sprint', async () => {
    const { users, project } = seedSprintProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[GUEST].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(response.status).toBe(403)
    expect(db.sprints).toHaveLength(0)
  })

  test('answers 409 SPRINTS_DISABLED while the project has sprints off', async () => {
    const { users } = seedSprintProject(false)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('SPRINTS_DISABLED')
    expect(db.sprints).toHaveLength(0)
  })

  test('answers 409 PROJECT_ARCHIVED in an archived project', async () => {
    const { users, project } = seedSprintProject()

    project.archivedAt = new Date()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 401 without a token', async () => {
    seedSprintProject()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().sprints(),
      {},
    )

    expect(response.status).toBe(401)
  })

  test('answers 404 to a user of another workspace', async () => {
    seedSprintProject()

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const response = await api
      .as(stranger.id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(response.status).toBe(404)
    expect(db.sprints).toHaveLength(0)
  })
})

describe('POST /api/v1/workspaces/:slug/projects/:key/sprints over the limit', () => {
  function fill(project: Parameters<typeof addSprint>[0], count: number) {
    Array.from({ length: count }, (_value, index) =>
      addSprint(project, {
        state: index % 2 === 0 ? SPRINT_STATE.COMPLETED : SPRINT_STATE.PLANNED,
      }),
    )
  }

  test('takes the last sprint under the limit', async () => {
    const { users, project } = seedSprintProject()

    fill(project, SPRINTS_PER_PROJECT_MAX - 1)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(response.status).toBe(201)
    expect(db.sprints).toHaveLength(SPRINTS_PER_PROJECT_MAX)
  })

  test('counts the completed sprints too and answers 409 SPRINTS_LIMIT', async () => {
    const { users, project } = seedSprintProject()

    fill(project, SPRINTS_PER_PROJECT_MAX)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('SPRINTS_LIMIT')
    expect(db.sprints).toHaveLength(SPRINTS_PER_PROJECT_MAX)
  })

  test('does not count the sprints of another project', async () => {
    const { teamId, users } = seedSprintProject()

    fill(addProject(teamId, 'OTH'), SPRINTS_PER_PROJECT_MAX)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprints(), {})

    expect(response.status).toBe(201)
  })
})
