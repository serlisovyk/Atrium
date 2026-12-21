import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seed() {
  const sprintProject = seedSprintProject()

  const [status] = addStatuses(sprintProject.project.id, ['unstarted'])

  return { ...sprintProject, statusId: status?.id ?? '' }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/sprints/:id', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s delete a planned sprint',
    async (role) => {
      const { users, project } = seed()

      const sprint = addSprint(project)

      const response = await api
        .as(users[role].id)
        .delete(API_ROUTES.workspace().project().sprints(sprint.id))

      expect(response.status).toBe(204)
      expect(db.sprints).toHaveLength(0)
    },
  )

  test('puts the tasks of the sprint, subtasks included, back in the backlog', async () => {
    const { users, project, statusId } = seed()

    const sprint = addSprint(project)

    const task = addTask(project, statusId, users[OWNER].id, {
      sprintId: sprint.id,
    })
    const subtask = addTask(project, statusId, users[OWNER].id, {
      sprintId: sprint.id,
      parentId: task.id,
    })
    const elsewhere = addTask(project, statusId, users[OWNER].id)

    await api
      .as(users[MEMBER].id)
      .delete(API_ROUTES.workspace().project().sprints(sprint.id))

    expect(db.tasks.map(({ sprintId }) => sprintId)).toEqual([null, null, null])
    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'sprint_changed',
        actorId: users[MEMBER].id,
        before: { sprintId: sprint.id },
        after: { sprintId: null },
      },
    ])
    expect(taskEventsOf(subtask.id)).toHaveLength(1)
    expect(taskEventsOf(elsewhere.id)).toEqual([])
  })

  test('keeps the tasks of the other sprints', async () => {
    const { users, project, statusId } = seed()

    const doomed = addSprint(project)
    const kept = addSprint(project)

    const task = addTask(project, statusId, users[OWNER].id, { sprintId: kept.id })

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().sprints(doomed.id))

    expect(db.tasks.find(({ id }) => id === task.id)?.sprintId).toBe(kept.id)
  })

  test.each(['active', 'completed'] as const)(
    'answers 409 SPRINT_STATE for a %s sprint',
    async (state) => {
      const { users, project } = seed()

      const sprint = addSprint(project, { state })

      const response = await api
        .as(users[OWNER].id)
        .delete(API_ROUTES.workspace().project().sprints(sprint.id))

      expect(response.status).toBe(409)
      expect(errorCodeOf(response)).toBe('SPRINT_STATE')
      expect(db.sprints).toHaveLength(1)
    },
  )

  test('does not let a guest delete a sprint', async () => {
    const { users, project } = seed()

    addProjectGuest(project, users[GUEST].id)

    const sprint = addSprint(project)

    const response = await api
      .as(users[GUEST].id)
      .delete(API_ROUTES.workspace().project().sprints(sprint.id))

    expect(response.status).toBe(403)
    expect(db.sprints).toHaveLength(1)
  })

  test('answers 409 SPRINTS_DISABLED while the project has sprints off', async () => {
    const { users, project } = seed()

    project.sprintsEnabled = false

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().sprints(sprint.id))

    expect(errorCodeOf(response)).toBe('SPRINTS_DISABLED')
  })

  test('answers 409 PROJECT_ARCHIVED in an archived project', async () => {
    const { users, project } = seed()

    project.archivedAt = new Date()

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().sprints(sprint.id))

    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 401 without a token', async () => {
    const { project } = seed()

    const sprint = addSprint(project)

    const response = await api.anonymous.delete(
      API_ROUTES.workspace().project().sprints(sprint.id),
    )

    expect(response.status).toBe(401)
  })

  test('answers 404 for an unknown sprint and for a sprint of another project', async () => {
    const { teamId, users } = seed()

    const other = addProject(teamId, 'OTH', { sprintsEnabled: true })

    const foreignSprint = addSprint(other)

    const unknown = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().sprints(UNKNOWN_ID))
    const foreign = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().sprints(foreignSprint.id))

    expect(unknown.status).toBe(404)
    expect(foreign.status).toBe(404)
    expect(db.sprints).toHaveLength(1)
  })

  test('answers 404 to a user of another workspace', async () => {
    const { project } = seed()

    const sprint = addSprint(project)

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const response = await api
      .as(stranger.id)
      .delete(API_ROUTES.workspace().project().sprints(sprint.id))

    expect(response.status).toBe(404)
    expect(db.sprints).toHaveLength(1)
  })
})
