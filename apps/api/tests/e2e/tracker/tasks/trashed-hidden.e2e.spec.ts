import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  myTasksResponseSchema,
  projectAnalyticsResponseSchema,
  taskDetailResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { readTimeReport } from '@tests/support/http/time-report'
import { addTask, addTaskLink, seedTaskProject } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'

const { OWNER } = WORKSPACE_ROLE

const TRASHED = { deletedAt: new Date('2026-12-15T10:00:00.000Z') }

let app: INestApplication
let api: ApiClient

function seedTrashed() {
  const taskProject = seedTaskProject()

  const [backlog = '', , , done = ''] = taskProject.statuses.map(({ id }) => id)

  const ownerId = taskProject.users[OWNER].id

  const liveTask = addTask(taskProject.project, backlog, ownerId)

  const trashed = addTask(taskProject.project, backlog, ownerId, TRASHED)

  return { ...taskProject, ownerId, backlog, done, liveTask, trashed }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('a task in the trash', () => {
  test.each([
    ['opened', 'get', '', undefined],
    ['changed', 'patch', '', { title: 'Another' }],
    ['deleted again', 'delete', '', undefined],
    ['commented', 'get', '/comments', undefined],
    ['listed for time', 'get', '/time-entries', undefined],
    ['timed', 'post', '/timer', { date: '2026-12-15' }],
    ['read in its feed', 'get', '/feed', undefined],
  ] as const)('is not found when %s', async (_name, method, suffix, body) => {
    const { ownerId, trashed } = seedTrashed()

    const path = `${API_ROUTES.workspace().project().tasks()}/${trashed.number}${suffix}`

    const response = await api.as(ownerId)[method](path, body)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('is not found when moved', async () => {
    const { ownerId, trashed, backlog } = seedTrashed()

    const path = API_ROUTES.workspace().project().task(trashed.number).move

    const response = await api.as(ownerId).post(path, { statusId: backlog })

    expect(response.status).toBe(404)
  })

  test('is not found when a comment or a time entry is added', async () => {
    const { ownerId, trashed } = seedTrashed()

    const comment = await api
      .as(ownerId)
      .post(API_ROUTES.workspace().project().task(trashed.number).comments(), {
        body: 'A comment',
      })

    const entry = await api
      .as(ownerId)
      .post(API_ROUTES.workspace().project().task(trashed.number).timeEntries(), {
        date: '2026-12-15',
        minutes: 5,
      })

    expect(comment.status).toBe(404)
    expect(entry.status).toBe(404)
  })

  test('is not in the list, and the total does not count it', async () => {
    const { ownerId, liveTask } = seedTrashed()

    const response = await api
      .as(ownerId)
      .get(API_ROUTES.workspace().project().tasks())

    const { tasks, total } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ id }) => id)).toEqual([liveTask.id])
    expect(total).toBe(1)
  })

  test('is not found by the search of its title either', async () => {
    const { ownerId, trashed } = seedTrashed()

    const response = await api
      .as(ownerId)
      .get(`${API_ROUTES.workspace().project().tasks()}?search=Task`)

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ number }) => number)).not.toContain(trashed.number)
  })

  test('is not on the board', async () => {
    const { ownerId, liveTask } = seedTrashed()

    const response = await api
      .as(ownerId)
      .get(API_ROUTES.workspace().project().board)

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.map(({ id }) => id)).toEqual([liveTask.id])
  })

  test('is not among the tasks assigned to someone', async () => {
    const { ownerId, liveTask, trashed } = seedTrashed()

    liveTask.assigneeId = ownerId
    trashed.assigneeId = ownerId

    const response = await api.as(ownerId).get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map(({ task }) => task.id)).toEqual([liveTask.id])
  })

  test('is not counted in the progress of its parent, and its time is not summed in', async () => {
    const { ownerId, project, backlog, done, liveTask, trashed } = seedTrashed()

    const doneSubtask = addTask(project, done, ownerId, { parentId: liveTask.id })

    addTask(project, backlog, ownerId, { parentId: liveTask.id, ...TRASHED })

    addTimeEntry(liveTask.id, ownerId, { minutes: 10 })
    addTimeEntry(doneSubtask.id, ownerId, { minutes: 20 })
    addTimeEntry(trashed.id, ownerId, { minutes: 40 })

    const response = await api
      .as(ownerId)
      .get(API_ROUTES.workspace().project().tasks(liveTask.number))

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.subtaskProgress).toEqual({ done: 1, total: 1 })
    expect(task.spentWithSubtasksMinutes).toBe(30)
  })

  test('cannot be a parent', async () => {
    const { ownerId, trashed } = seedTrashed()

    const response = await api
      .as(ownerId)
      .post(API_ROUTES.workspace().project().tasks(), {
        title: 'A subtask',
        parentId: trashed.id,
      })

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe('INVALID_PARENT')
  })

  test('is not counted in the analytics of the project', async () => {
    const { ownerId } = seedTrashed()

    const response = await api
      .as(ownerId)
      .get(API_ROUTES.workspace().project().analytics)

    const { analytics } = projectAnalyticsResponseSchema.parse(response.body)

    expect(analytics.tasks.total).toBe(1)
  })

  test('has its time left out of the time report of the project', async () => {
    const { ownerId, liveTask, trashed } = seedTrashed()

    addTimeEntry(liveTask.id, ownerId, { minutes: 15, date: new Date('2026-12-10') })
    addTimeEntry(trashed.id, ownerId, { minutes: 45, date: new Date('2026-12-10') })

    const response = await api
      .as(ownerId)
      .get(
        `${API_ROUTES.workspace().project().timeReport}?from=2026-12-01&to=2026-12-31`,
      )

    const report = readTimeReport(response)

    expect(report.spentMinutes).toBe(15)
    expect(report.tasks.map(({ number }) => number)).toEqual([liveTask.number])
  })

  test('has its links hidden from the other task, and does not block it', async () => {
    const { ownerId, liveTask, trashed } = seedTrashed()

    addTaskLink(trashed.id, liveTask.id, 'blocks', ownerId)

    const response = await api
      .as(ownerId)
      .get(API_ROUTES.workspace().project().tasks(liveTask.number))

    const { task, links } = taskDetailResponseSchema.parse(response.body)

    expect(links.blockedBy).toEqual([])
    expect(task.isBlocked).toBe(false)
  })

  test('cannot be the target of a new link', async () => {
    const { ownerId, liveTask, trashed } = seedTrashed()

    const response = await api
      .as(ownerId)
      .post(API_ROUTES.workspace().project().task(liveTask.number).links(), {
        type: 'relates',
        taskKey: `WEB-${trashed.number}`,
      })

    expect(response.status).toBe(404)
  })
})
