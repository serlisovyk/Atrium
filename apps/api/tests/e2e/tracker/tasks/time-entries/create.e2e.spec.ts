import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  timeEntryResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const BODY = { date: '2026-12-11', minutes: 90, note: 'Review' }

let app: INestApplication
let api: ApiClient

function log(
  userId: string,
  body: object = BODY,
  path = API_ROUTES.workspace().project().task().timeEntries(),
) {
  return api.as(userId).post(path, body)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets a %s log time on any task of the project',
    async (role) => {
      const { users, task } = seedCommentedTask()

      const response = await log(users[role].id)

      expect(response.status).toBe(201)
      expect(timeEntryResponseSchema.parse(response.body).entry).toMatchObject({
        taskId: task.id,
        author: { id: users[role].id },
        date: '2026-12-11',
        minutes: 90,
        note: 'Review',
      })
      expect(db.timeEntries).toHaveLength(1)
    },
  )

  test('names the author and keeps the day as the client sent it', async () => {
    const { users } = seedCommentedTask()

    const response = await log(users[MEMBER].id, {
      date: '2026-12-31',
      minutes: 1,
    })

    const { entry } = timeEntryResponseSchema.parse(response.body)

    expect(entry.author).toEqual({
      id: users[MEMBER].id,
      name: 'Mia',
      avatarUrl: null,
    })
    expect(entry.date).toBe('2026-12-31')
    expect(entry.note).toBe('')
  })

  test('lets a guest log time on the task they are the assignee of', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    task.assigneeId = users[GUEST].id

    const response = await log(users[GUEST].id)

    expect(response.status).toBe(201)
    expect(db.timeEntries[0]?.authorId).toBe(users[GUEST].id)
  })

  test('answers 403 to a guest on a task of someone else', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    task.assigneeId = users[MEMBER].id

    const response = await log(users[GUEST].id)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.timeEntries).toHaveLength(0)
  })

  test('answers 404 to a guest who was not added to the project, even as the assignee', async () => {
    const { users, task } = seedCommentedTask()

    task.assigneeId = users[GUEST].id

    const response = await log(users[GUEST].id)

    expect(response.status).toBe(404)
    expect(db.timeEntries).toHaveLength(0)
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    seedCommentedTask()

    const stranger = addUser('Eve')

    const response = await log(stranger.id)

    expect(response.status).toBe(404)
    expect(db.timeEntries).toHaveLength(0)
  })

  test('takes time on a subtask and on a task in a completed sprint', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const sprint = addSprint(project, { state: 'completed' })

    task.sprintId = sprint.id

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: task.id,
    })

    const inSprint = await log(users[MEMBER].id)
    const inSubtask = await log(
      users[MEMBER].id,
      BODY,
      API_ROUTES.workspace().project().task(subtask.number).timeEntries(),
    )

    expect([inSprint.status, inSubtask.status]).toEqual([201, 201])
  })

  test('shows the sum in the task: 90 minutes on the task and 30 on its subtask make 2 hours', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: task.id,
    })

    await log(users[MEMBER].id)
    await log(
      users[MEMBER].id,
      { date: '2026-12-11', minutes: 30 },
      API_ROUTES.workspace().project().task(subtask.number).timeEntries(),
    )

    const opened = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().tasks(task.number))

    expect(taskResponseSchema.parse(opened.body).task).toMatchObject({
      spentMinutes: 90,
      spentWithSubtasksMinutes: 120,
    })
  })

  test('does not take the author or the task from the body', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await log(users[MEMBER].id, {
      ...BODY,
      authorId: users[OWNER].id,
      taskId: other.id,
    })

    expect(response.status).toBe(201)
    expect(db.timeEntries[0]).toMatchObject({
      authorId: users[MEMBER].id,
      taskId: task.id,
    })
  })

  test.each([
    ['the day is missing', { minutes: 5 }, 'date'],
    ['the day is not a calendar day', { date: '2026-02-30', minutes: 5 }, 'date'],
    ['the day has a time', { date: '2026-12-11T10:00:00Z', minutes: 5 }, 'date'],
    ['the minutes are missing', { date: '2026-12-11' }, 'minutes'],
    ['the minutes are zero', { date: '2026-12-11', minutes: 0 }, 'minutes'],
    ['the minutes are negative', { date: '2026-12-11', minutes: -5 }, 'minutes'],
    ['the minutes are fractional', { date: '2026-12-11', minutes: 1.5 }, 'minutes'],
    ['the minutes are over a day', { date: '2026-12-11', minutes: 1441 }, 'minutes'],
    [
      'the note is over 500 characters',
      { date: '2026-12-11', minutes: 5, note: 'a'.repeat(501) },
      'note',
    ],
  ])('answers 400 when %s', async (_name, body, field) => {
    const { users } = seedCommentedTask()

    const response = await log(users[MEMBER].id, body)

    expect(response.status).toBe(400)

    const { error } = errorResponseSchema.parse(response.body)

    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
    expect(db.timeEntries).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    seedCommentedTask()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().task().timeEntries(),
      BODY,
    )

    expect(response.status).toBe(401)
  })

  test('answers 404 for a task that does not exist and for a malformed number', async () => {
    const { users } = seedCommentedTask()

    const missing = await log(
      users[OWNER].id,
      BODY,
      API_ROUTES.workspace().project().task(99).timeEntries(),
    )
    const malformed = await log(
      users[OWNER].id,
      BODY,
      API_ROUTES.workspace().project().task(0).timeEntries(),
    )

    expect(missing.status).toBe(404)
    expect(malformed.status).toBe(400)
  })

  test('answers 404 for a project of another workspace', async () => {
    const { users } = seedCommentedTask()

    const response = await log(
      users[OWNER].id,
      BODY,
      API_ROUTES.workspace('other').project().task(1).timeEntries(),
    )

    expect(response.status).toBe(404)
    expect(db.timeEntries).toHaveLength(0)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { users, project } = seedCommentedTask()

    project.archivedAt = new Date()

    const response = await log(users[OWNER].id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.timeEntries).toHaveLength(0)
  })
})
