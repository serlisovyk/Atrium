import type { INestApplication } from '@nestjs/common'
import type request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  burndownResponseSchema,
  SPRINT_BURNDOWN_DAYS_MAX,
  WORKSPACE_ROLE,
  type StatusCategory,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addTask, addTaskEvent } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const COMPLETED_AT = new Date('2026-12-04T17:00:00.000Z')

let app: INestApplication
let api: ApiClient

function lineOf(response: request.Response) {
  return burndownResponseSchema
    .parse(response.body)
    .burndown.days.map(({ remaining }) => remaining)
}

function seed() {
  const sprintProject = seedSprintProject()

  const [todo, done] = addStatuses(sprintProject.project.id, ['started', 'done'])

  return { ...sprintProject, todoId: todo?.id ?? '', doneId: done?.id ?? '' }
}

function seedCompletedSprint() {
  const sprintProject = seed()

  const { users, project, todoId, doneId } = sprintProject

  const owner = users[OWNER].id

  const sprint = addSprint(project, {
    name: 'Sprint 1',
    state: 'completed',
    startDate: new Date('2026-12-01'),
    endDate: new Date('2026-12-04'),
    startPoints: 13,
    completedPoints: 8,
    updatedAt: COMPLETED_AT,
  })

  const five = addTask(project, doneId, owner, {
    sprintId: sprint.id,
    points: 5,
  })

  const three = addTask(project, doneId, owner, {
    sprintId: sprint.id,
    points: 3,
  })

  const open = addTask(project, todoId, owner, { points: 5 })

  const status = (
    taskId: string,
    at: string,
    from: StatusCategory,
    to: StatusCategory,
  ) =>
    addTaskEvent(
      taskId,
      owner,
      {
        type: 'status_changed',
        before: { statusId: todoId, category: from },
        after: { statusId: doneId, category: to },
      },
      new Date(at),
    )

  status(five.id, '2026-12-02T10:00:00.000Z', 'started', 'done')
  status(three.id, '2026-12-03T10:00:00.000Z', 'started', 'done')

  addTaskEvent(
    open.id,
    owner,
    {
      type: 'sprint_changed',
      before: { sprintId: sprint.id },
      after: { sprintId: null },
    },
    new Date('2026-12-04T16:59:59.800Z'),
  )

  return { ...sprintProject, sprint }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/sprints/:id/burndown', () => {
  test('answers the burndown of a completed sprint that matches its history', async () => {
    const { users, sprint } = seedCompletedSprint()

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintBurndown(sprint.id))

    expect(response.status).toBe(200)
    expect(burndownResponseSchema.parse(response.body)).toEqual({
      burndown: {
        sprintId: sprint.id,
        startPoints: 13,
        days: [
          { date: '2026-12-01', scope: 13, remaining: 13, ideal: 9.75 },
          { date: '2026-12-02', scope: 13, remaining: 8, ideal: 6.5 },
          { date: '2026-12-03', scope: 13, remaining: 5, ideal: 3.25 },
          { date: '2026-12-04', scope: 13, remaining: 5, ideal: 0 },
        ],
      },
    })
  })

  test('ends on the completion day of the time zone of the client', async () => {
    const { users, sprint } = seedCompletedSprint()

    const utc = await api
      .as(users[OWNER].id)
      .get(
        `${API_ROUTES.workspace().project().sprintBurndown(sprint.id)}?timeZone=UTC`,
      )

    const apia = await api
      .as(users[OWNER].id)
      .get(
        `${API_ROUTES.workspace().project().sprintBurndown(sprint.id)}?timeZone=Pacific/Apia`,
      )

    expect(lineOf(utc)).toEqual([13, 8, 5, 5])
    expect(lineOf(apia)).toEqual([13, 8, 5, 5, 5])
  })

  test('reads an active sprint up to today', async () => {
    const { users, project, todoId } = seed()

    const today = new Date().toISOString().slice(0, 10)

    const sprint = addSprint(project, {
      state: 'active',
      startDate: new Date(today),
      endDate: new Date(Date.parse(today) + 3 * 86_400_000),
      startPoints: 3,
    })

    addTask(project, todoId, users[OWNER].id, { sprintId: sprint.id, points: 3 })

    const response = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().project().sprintBurndown(sprint.id))

    expect(response.status).toBe(404)

    const owner = await api
      .as(users[OWNER].id)
      .get(
        `${API_ROUTES.workspace().project().sprintBurndown(sprint.id)}?timeZone=UTC`,
      )

    expect(lineOf(owner)).toEqual([3, null, null, null])
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'lets the %s read, a guest of the project included',
    async (role) => {
      const { users, project, sprint } = seedCompletedSprint()

      addProjectGuest(project, users[GUEST].id)

      const response = await api
        .as(users[role].id)
        .get(API_ROUTES.workspace().project().sprintBurndown(sprint.id))

      expect(response.status).toBe(200)
    },
  )

  test('caps the days of a sprint with a far end date', async () => {
    const { users, project } = seed()

    const sprint = addSprint(project, {
      state: 'completed',
      startDate: new Date('2020-01-01'),
      endDate: new Date('2030-01-01'),
      startPoints: 0,
      completedPoints: 0,
      updatedAt: COMPLETED_AT,
    })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintBurndown(sprint.id))

    const { days } = burndownResponseSchema.parse(response.body).burndown

    expect(days).toHaveLength(SPRINT_BURNDOWN_DAYS_MAX)
  })

  test('answers 409 SPRINT_STATE for a planned sprint', async () => {
    const { users, project } = seed()

    const sprint = addSprint(project)

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintBurndown(sprint.id))

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('SPRINT_STATE')
  })

  test('answers 404 for an unknown sprint and for one of another project', async () => {
    const { teamId, users } = seed()

    const other = addProject(teamId, 'OTH', { sprintsEnabled: true })

    const foreign = addSprint(other, { state: 'completed' })

    const unknown = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintBurndown(UNKNOWN_ID))
    const elsewhere = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintBurndown(foreign.id))

    expect(unknown.status).toBe(404)
    expect(elsewhere.status).toBe(404)
  })

  test('answers 404 to a user of another workspace and to an unlisted guest', async () => {
    const { users, sprint } = seedCompletedSprint()

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const foreign = await api
      .as(stranger.id)
      .get(API_ROUTES.workspace().project().sprintBurndown(sprint.id))
    const guest = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().project().sprintBurndown(sprint.id))

    expect(foreign.status).toBe(404)
    expect(guest.status).toBe(404)
  })

  test('answers 400 for an unknown time zone, a malformed id and a malformed key', async () => {
    const { users, sprint } = seedCompletedSprint()

    const zone = await api
      .as(users[OWNER].id)
      .get(
        `${API_ROUTES.workspace().project().sprintBurndown(sprint.id)}?timeZone=Mars/Base`,
      )
    const offset = await api
      .as(users[OWNER].id)
      .get(
        `${API_ROUTES.workspace().project().sprintBurndown(sprint.id)}?timeZone=%2B02:00`,
      )
    const id = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().sprintBurndown('nope'))
    const key = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project('web').sprintBurndown(sprint.id))

    expect(zone.status).toBe(400)
    expect(offset.status).toBe(400)
    expect(id.status).toBe(400)
    expect(key.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { sprint } = seedCompletedSprint()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().sprintBurndown(sprint.id),
    )

    expect(response.status).toBe(401)
  })
})
