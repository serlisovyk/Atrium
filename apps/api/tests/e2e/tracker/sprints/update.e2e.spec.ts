import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  sprintResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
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

describe('PATCH /api/v1/workspaces/:slug/projects/:key/sprints/:id', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s change a planned sprint',
    async (role) => {
      const { users, project } = seedSprintProject()

      const sprint = addSprint(project)

      const response = await api
        .as(users[role].id)
        .patch(API_ROUTES.workspace().project().sprints(sprint.id), {
          name: '  Launch  ',
          goal: 'Ship it',
          startDate: '2026-12-14',
          endDate: '2026-12-28',
        })

      expect(response.status).toBe(200)
      expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
        id: sprint.id,
        name: 'Launch',
        goal: 'Ship it',
        startDate: '2026-12-14',
        endDate: '2026-12-28',
        state: 'planned',
      })
    },
  )

  test('changes only what the body names and clears a date with null', async () => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project, {
      name: 'Keep',
      goal: 'Goal',
      startDate: new Date('2026-12-14'),
      endDate: new Date('2026-12-28'),
    })

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints(sprint.id), { endDate: null })

    expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
      name: 'Keep',
      goal: 'Goal',
      startDate: '2026-12-14',
      endDate: null,
    })
  })

  test('checks a new date against the stored one', async () => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project, { startDate: new Date('2026-12-14') })

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints(sprint.id), {
        endDate: '2026-12-01',
      })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      endDate: 'MISMATCH',
    })
    expect(db.sprints[0]?.endDate).toBeNull()
  })

  test.each(['active', 'completed'] as const)(
    'answers 409 SPRINT_STATE for a %s sprint',
    async (state) => {
      const { users, project } = seedSprintProject()

      const sprint = addSprint(project, { state })

      const response = await api
        .as(users[OWNER].id)
        .patch(API_ROUTES.workspace().project().sprints(sprint.id), { name: 'New' })

      expect(response.status).toBe(409)
      expect(errorCodeOf(response)).toBe('SPRINT_STATE')
      expect(db.sprints[0]?.name).toBe(sprint.name)
    },
  )

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: ' ' }],
    ['a state', { state: 'active' }],
  ])('answers 400 for %s', async (_label, body) => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints(sprint.id), body)

    expect(response.status).toBe(400)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedSprintProject()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints('one'), { name: 'New' })

    expect(response.status).toBe(400)
  })

  test('does not let a guest change a sprint', async () => {
    const { users, project } = seedSprintProject()

    addProjectGuest(project, users[GUEST].id)

    const sprint = addSprint(project)

    const response = await api
      .as(users[GUEST].id)
      .patch(API_ROUTES.workspace().project().sprints(sprint.id), { name: 'New' })

    expect(response.status).toBe(403)
  })

  test('answers 409 SPRINTS_DISABLED while the project has sprints off', async () => {
    const { users, project } = seedSprintProject(false)

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints(sprint.id), { name: 'New' })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('SPRINTS_DISABLED')
  })

  test('answers 409 PROJECT_ARCHIVED in an archived project', async () => {
    const { users, project } = seedSprintProject()

    project.archivedAt = new Date()

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints(sprint.id), { name: 'New' })

    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 401 without a token', async () => {
    const { project } = seedSprintProject()

    const sprint = addSprint(project)

    const response = await api.anonymous.patch(
      API_ROUTES.workspace().project().sprints(sprint.id),
      { name: 'New' },
    )

    expect(response.status).toBe(401)
  })

  test('answers 404 for an unknown sprint and for a sprint of another project', async () => {
    const { teamId, users } = seedSprintProject()

    const other = addProject(teamId, 'OTH', { sprintsEnabled: true })

    const foreignSprint = addSprint(other)

    const unknown = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints(UNKNOWN_ID), { name: 'New' })
    const foreign = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().sprints(foreignSprint.id), {
        name: 'New',
      })

    expect(unknown.status).toBe(404)
    expect(foreign.status).toBe(404)
    expect(db.sprints[0]?.name).toBe(foreignSprint.name)
  })

  test('answers 404 to a user of another workspace', async () => {
    const { project } = seedSprintProject()

    const sprint = addSprint(project)

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const response = await api
      .as(stranger.id)
      .patch(API_ROUTES.workspace().project().sprints(sprint.id), { name: 'Taken' })

    expect(response.status).toBe(404)
    expect(db.sprints[0]?.name).toBe(sprint.name)
  })
})
