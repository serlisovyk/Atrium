import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  errorResponseSchema,
  myTasksResponseSchema,
  projectAnalyticsResponseSchema,
  taskDetailResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { readTimeReport } from '@tests/support/http/time-report'
import {
  commentsPath,
  linksPath,
  tasksPath,
  timeEntriesPath,
} from '@tests/support/paths/tasks'
import { periodReportPath } from '@tests/support/paths/time-report'
import { addTask, addTaskLink, seedTaskProject } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'

const { OWNER } = WORKSPACE_ROLE

const TRASHED = { deletedAt: new Date('2026-12-15T10:00:00.000Z') }

let app: INestApplication
let jwtService: JwtService
let server: App

function call(
  userId: string,
  method: 'get' | 'post' | 'patch' | 'delete',
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

function seedTrashed() {
  const seeded = seedTaskProject()

  const [backlog = '', , , done = ''] = seeded.statuses.map(({ id }) => id)

  const ownerId = seeded.users[OWNER].id

  const live = addTask(seeded.project, backlog, ownerId)

  const trashed = addTask(seeded.project, backlog, ownerId, TRASHED)

  return { ...seeded, ownerId, backlog, done, live, trashed }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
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

    const path = tasksPath(PROJECT_KEY, TEAM_SLUG, `/${trashed.number}${suffix}`)

    const response = await call(ownerId, method, path, body)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
  })

  test('is not found when moved', async () => {
    const { ownerId, trashed, backlog } = seedTrashed()

    const path = tasksPath(PROJECT_KEY, TEAM_SLUG, `/${trashed.number}/move`)

    const response = await call(ownerId, 'post', path, { statusId: backlog })

    expect(response.status).toBe(404)
  })

  test('is not found when a comment or a time entry is added', async () => {
    const { ownerId, trashed } = seedTrashed()

    const comment = await call(ownerId, 'post', commentsPath(trashed.number), {
      body: 'A comment',
    })

    const entry = await call(ownerId, 'post', timeEntriesPath(trashed.number), {
      date: '2026-12-15',
      minutes: 5,
    })

    expect(comment.status).toBe(404)
    expect(entry.status).toBe(404)
  })

  test('is not in the list, and the total does not count it', async () => {
    const { ownerId, live } = seedTrashed()

    const response = await call(ownerId, 'get', tasksPath())

    const { tasks, total } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ id }) => id)).toEqual([live.id])
    expect(total).toBe(1)
  })

  test('is not found by the search of its title either', async () => {
    const { ownerId, trashed } = seedTrashed()

    const response = await call(
      ownerId,
      'get',
      tasksPath(PROJECT_KEY, TEAM_SLUG, '?search=Task'),
    )

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ number }) => number)).not.toContain(trashed.number)
  })

  test('is not on the board', async () => {
    const { ownerId, live } = seedTrashed()

    const response = await call(
      ownerId,
      'get',
      '/api/v1/workspaces/team/projects/WEB/board',
    )

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.map(({ id }) => id)).toEqual([live.id])
  })

  test('is not among the tasks assigned to someone', async () => {
    const { ownerId, live, trashed } = seedTrashed()

    live.assigneeId = ownerId
    trashed.assigneeId = ownerId

    const response = await call(ownerId, 'get', '/api/v1/workspaces/team/my-tasks')

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map(({ task }) => task.id)).toEqual([live.id])
  })

  test('is not counted in the progress of its parent, and its time is not summed in', async () => {
    const { ownerId, project, backlog, done, live, trashed } = seedTrashed()

    const doneSubtask = addTask(project, done, ownerId, { parentId: live.id })

    addTask(project, backlog, ownerId, { parentId: live.id, ...TRASHED })

    addTimeEntry(live.id, ownerId, { minutes: 10 })
    addTimeEntry(doneSubtask.id, ownerId, { minutes: 20 })
    addTimeEntry(trashed.id, ownerId, { minutes: 40 })

    const response = await call(
      ownerId,
      'get',
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${live.number}`),
    )

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.subtaskProgress).toEqual({ done: 1, total: 1 })
    expect(task.spentWithSubtasksMinutes).toBe(30)
  })

  test('cannot be a parent', async () => {
    const { ownerId, trashed } = seedTrashed()

    const response = await call(ownerId, 'post', tasksPath(), {
      title: 'A subtask',
      parentId: trashed.id,
    })

    expect(response.status).toBe(422)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'INVALID_PARENT',
    )
  })

  test('is not counted in the analytics of the project', async () => {
    const { ownerId } = seedTrashed()

    const response = await call(
      ownerId,
      'get',
      '/api/v1/workspaces/team/projects/WEB/analytics',
    )

    const { analytics } = projectAnalyticsResponseSchema.parse(response.body)

    expect(analytics.tasks.total).toBe(1)
  })

  test('has its time left out of the time report of the project', async () => {
    const { ownerId, live, trashed } = seedTrashed()

    addTimeEntry(live.id, ownerId, { minutes: 15, date: new Date('2026-12-10') })
    addTimeEntry(trashed.id, ownerId, { minutes: 45, date: new Date('2026-12-10') })

    const response = await call(
      ownerId,
      'get',
      periodReportPath('?from=2026-12-01&to=2026-12-31'),
    )

    const report = readTimeReport(response)

    expect(report.spentMinutes).toBe(15)
    expect(report.tasks.map(({ number }) => number)).toEqual([live.number])
  })

  test('has its links hidden from the other task, and does not block it', async () => {
    const { ownerId, live, trashed } = seedTrashed()

    addTaskLink(trashed.id, live.id, 'blocks', ownerId)

    const response = await call(
      ownerId,
      'get',
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${live.number}`),
    )

    const { task, links } = taskDetailResponseSchema.parse(response.body)

    expect(links.blockedBy).toEqual([])
    expect(task.isBlocked).toBe(false)
  })

  test('cannot be the target of a new link', async () => {
    const { ownerId, live, trashed } = seedTrashed()

    const response = await call(ownerId, 'post', linksPath(live.number), {
      type: 'relates',
      taskKey: `WEB-${trashed.number}`,
    })

    expect(response.status).toBe(404)
  })
})
