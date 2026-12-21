import type { INestApplication } from '@nestjs/common'
import type request from 'supertest'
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
import { addProjectGuest, addStatuses } from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function errorOf(response: request.Response) {
  return errorResponseSchema.parse(response.body).error
}

function seed(isEnabled = true) {
  const sprintProject = seedSprintProject(isEnabled)

  const [todo, doing, done] = addStatuses(sprintProject.project.id, [
    'unstarted',
    'started',
    'done',
  ])

  return {
    ...sprintProject,
    todoId: todo?.id ?? '',
    doingId: doing?.id ?? '',
    doneId: done?.id ?? '',
  }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/sprints/:id/start', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s start a planned sprint',
    async (role) => {
      const { users, project } = seed()

      const sprint = addSprint(project)

      const response = await api
        .as(users[role].id)
        .post(API_ROUTES.workspace().project().sprintStart(sprint.id))

      expect(response.status).toBe(200)
      expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
        id: sprint.id,
        state: 'active',
      })
      expect(db.sprints[0]?.state).toBe('active')
    },
  )

  test('fixes the points of its top-level tasks and leaves later ones out', async () => {
    const { users, project, todoId } = seed()

    const sprint = addSprint(project)

    const parent = addTask(project, todoId, users[OWNER].id, {
      sprintId: sprint.id,
      points: 5,
    })

    addTask(project, todoId, users[OWNER].id, { sprintId: sprint.id, points: 8 })
    addTask(project, todoId, users[OWNER].id, {
      sprintId: sprint.id,
      parentId: parent.id,
    })
    addTask(project, todoId, users[OWNER].id, { points: 13 })

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintStart(sprint.id))

    expect(sprintResponseSchema.parse(response.body).sprint.startPoints).toBe(13)

    const later = addTask(project, todoId, users[OWNER].id, {
      sprintId: sprint.id,
      points: 3,
    })

    expect(later.points).toBe(3)
    expect(db.sprints[0]?.startPoints).toBe(13)
  })

  test('is 0 points for a sprint without tasks', async () => {
    const { users, project } = seed()

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintStart(sprint.id))

    expect(sprintResponseSchema.parse(response.body).sprint.startPoints).toBe(0)
  })

  test('sets the start date to today when it has none, and keeps one it has', async () => {
    const { users, project } = seed()

    const dated = addSprint(project, { startDate: new Date('2026-12-20') })
    const undated = addSprint(project)

    const first = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintStart(dated.id))

    expect(sprintResponseSchema.parse(first.body).sprint.startDate).toBe(
      '2026-12-20',
    )

    await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintComplete(dated.id), {})

    const second = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintStart(undated.id))

    const today = new Date().toISOString().slice(0, 10)

    expect(sprintResponseSchema.parse(second.body).sprint.startDate).toBe(today)
  })

  test('refuses a second active sprint, 409 SPRINT_ALREADY_ACTIVE', async () => {
    const { users, project } = seed()

    addSprint(project, { state: 'active' })

    const planned = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintStart(planned.id))

    expect(response.status).toBe(409)
    expect(errorOf(response).code).toBe('SPRINT_ALREADY_ACTIVE')
    expect(db.sprints[1]?.state).toBe('planned')
  })

  test.each(['active', 'completed'] as const)(
    'refuses a %s sprint, 409 SPRINT_STATE',
    async (state) => {
      const { users, project } = seed()

      const sprint = addSprint(project, { state })

      const response = await api
        .as(users[OWNER].id)
        .post(API_ROUTES.workspace().project().sprintStart(sprint.id))

      expect(response.status).toBe(409)
      expect(errorOf(response).code).toBe('SPRINT_STATE')
    },
  )

  test('refuses while sprints are switched off, 409 SPRINTS_DISABLED', async () => {
    const { users, project } = seed(false)

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintStart(sprint.id))

    expect(errorOf(response).code).toBe('SPRINTS_DISABLED')
  })

  test('answers 404 for an unknown sprint and 403 to a guest', async () => {
    const { users, project } = seed()

    addProjectGuest(project, users[GUEST].id)

    const sprint = addSprint(project)

    expect(
      (
        await api
          .as(users[OWNER].id)
          .post(API_ROUTES.workspace().project().sprintStart(UNKNOWN_ID))
      ).status,
    ).toBe(404)
    expect(
      (
        await api
          .as(users[GUEST].id)
          .post(API_ROUTES.workspace().project().sprintStart(sprint.id))
      ).status,
    ).toBe(403)
  })
})

describe('POST /api/v1/workspaces/:slug/projects/:key/sprints/:id/complete', () => {
  function seedActive() {
    const sprintProject = seed()

    const sprint = addSprint(sprintProject.project, {
      state: 'active',
      startPoints: 13,
    })

    const { project, users, todoId, doingId, doneId } = sprintProject

    const finished = addTask(project, doneId, users[OWNER].id, {
      sprintId: sprint.id,
      points: 5,
    })
    const open = addTask(project, doingId, users[OWNER].id, {
      sprintId: sprint.id,
      points: 8,
    })
    const subtask = addTask(project, todoId, users[OWNER].id, {
      sprintId: sprint.id,
      parentId: open.id,
    })

    return { ...sprintProject, sprint, finished, open, subtask }
  }

  test('fixes the points of the done tasks and completes the sprint', async () => {
    const { users, sprint } = seedActive()

    const response = await api
      .as(users[MEMBER].id)
      .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {})

    expect(response.status).toBe(200)
    expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
      state: 'completed',
      startPoints: 13,
      completedPoints: 5,
    })
  })

  test('puts the open tasks, subtasks included, back in the backlog, with events', async () => {
    const { users, sprint, finished, open, subtask } = seedActive()

    await api
      .as(users[MEMBER].id)
      .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {})

    const sprintOf = (id: string) =>
      db.tasks.find((task) => task.id === id)?.sprintId

    expect(sprintOf(open.id)).toBeNull()
    expect(sprintOf(subtask.id)).toBeNull()
    expect(sprintOf(finished.id)).toBe(sprint.id)
    expect(taskEventsOf(open.id)).toEqual([
      {
        type: 'sprint_changed',
        actorId: users[MEMBER].id,
        before: { sprintId: sprint.id },
        after: { sprintId: null },
      },
    ])
    expect(taskEventsOf(finished.id)).toEqual([])
  })

  test('moves the open tasks to a planned sprint when moveTo names one', async () => {
    const { users, project, sprint, open, subtask, finished } = seedActive()

    const next = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {
        moveTo: next.id,
      })

    expect(response.status).toBe(200)

    const sprintOf = (id: string) =>
      db.tasks.find((task) => task.id === id)?.sprintId

    expect(sprintOf(open.id)).toBe(next.id)
    expect(sprintOf(subtask.id)).toBe(next.id)
    expect(sprintOf(finished.id)).toBe(sprint.id)
    expect(taskEventsOf(open.id)[0]).toMatchObject({
      before: { sprintId: sprint.id },
      after: { sprintId: next.id },
    })
  })

  test.each(['active-self', 'completed', 'missing', 'foreign'])(
    'refuses %s as moveTo, 400 and nothing changes',
    async (kind) => {
      const { users, project, sprint, open } = seedActive()

      const other = seed()

      const targets = {
        'active-self': sprint.id,
        completed: addSprint(project, { state: 'completed' }).id,
        missing: UNKNOWN_ID,
        foreign: addSprint(other.project).id,
      }

      const response = await api
        .as(users[OWNER].id)
        .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {
          moveTo: targets[kind as keyof typeof targets],
        })

      expect(response.status).toBe(400)
      expect(errorOf(response).details).toEqual({ moveTo: 'INVALID' })
      expect(db.sprints.find(({ id }) => id === sprint.id)?.state).toBe('active')
      expect(db.tasks.find(({ id }) => id === open.id)?.sprintId).toBe(sprint.id)
    },
  )

  test.each(['planned', 'completed'] as const)(
    'refuses a %s sprint, 409 SPRINT_STATE',
    async (state) => {
      const { users, project } = seed()

      const sprint = addSprint(project, { state })

      const response = await api
        .as(users[OWNER].id)
        .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {})

      expect(response.status).toBe(409)
      expect(errorOf(response).code).toBe('SPRINT_STATE')
    },
  )

  test('answers 404 for an unknown sprint, 403 to a guest and 400 for a bad body', async () => {
    const { users, project } = seed()

    addProjectGuest(project, users[GUEST].id)

    const sprint = addSprint(project, { state: 'active' })

    expect(
      (
        await api
          .as(users[OWNER].id)
          .post(API_ROUTES.workspace().project().sprintComplete(UNKNOWN_ID), {})
      ).status,
    ).toBe(404)
    expect(
      (
        await api
          .as(users[GUEST].id)
          .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {})
      ).status,
    ).toBe(403)
    expect(
      (
        await api
          .as(users[OWNER].id)
          .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {
            moveTo: 'x',
          })
      ).status,
    ).toBe(400)
  })
})
