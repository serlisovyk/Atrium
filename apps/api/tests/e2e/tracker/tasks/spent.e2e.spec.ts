import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  myTasksResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'

const { OWNER, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seedParentWithSubtask() {
  const taskProject = seedTaskProject()

  const statusId = taskProject.statuses[0]?.id ?? ''

  const memberId = taskProject.users[MEMBER].id

  const parent = addTask(taskProject.project, statusId, memberId, {
    assigneeId: memberId,
  })

  const subtask = addTask(taskProject.project, statusId, memberId, {
    parentId: parent.id,
  })

  const lonely = addTask(taskProject.project, statusId, memberId)

  addTimeEntry(parent.id, memberId, { minutes: 90 })
  addTimeEntry(subtask.id, memberId, { minutes: 30 })
  addTimeEntry(subtask.id, taskProject.users[OWNER].id, { minutes: 15 })

  return { ...taskProject, parent, subtask, lonely }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks/:number, the spent time', () => {
  test('is zero for a task without entries', async () => {
    const { users, lonely } = seedParentWithSubtask()

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().tasks(lonely.number))

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      spentMinutes: 0,
      spentWithSubtasksMinutes: 0,
    })
  })

  test('is the own entries, and with the subtasks of the parent, when a task opens', async () => {
    const { users, parent, subtask } = seedParentWithSubtask()

    const opened = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().tasks(parent.number))

    expect(taskResponseSchema.parse(opened.body).task).toMatchObject({
      spentMinutes: 90,
      spentWithSubtasksMinutes: 135,
    })

    const openedSubtask = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().tasks(subtask.number))

    expect(taskResponseSchema.parse(openedSubtask.body).task).toMatchObject({
      spentMinutes: 45,
      spentWithSubtasksMinutes: 45,
    })
  })

  test('counts a parent whose subtasks have entries but which has none', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: parent.id,
    })

    addTimeEntry(subtask.id, users[OWNER].id, { minutes: 20 })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(parent.number))

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      spentMinutes: 0,
      spentWithSubtasksMinutes: 20,
    })
  })

  test('is in the list', async () => {
    const { users, parent, lonely } = seedParentWithSubtask()

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().tasks())

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(
      tasks.map(({ id, spentMinutes, spentWithSubtasksMinutes }) => ({
        id,
        spentMinutes,
        spentWithSubtasksMinutes,
      })),
    ).toEqual(
      expect.arrayContaining([
        { id: parent.id, spentMinutes: 90, spentWithSubtasksMinutes: 135 },
        { id: lonely.id, spentMinutes: 0, spentWithSubtasksMinutes: 0 },
      ]),
    )
  })

  test('is on the board', async () => {
    const { users, parent } = seedParentWithSubtask()

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().board)

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.find(({ id }) => id === parent.id)).toMatchObject({
      spentMinutes: 90,
      spentWithSubtasksMinutes: 135,
    })
  })

  test('is in my tasks', async () => {
    const { users, parent } = seedParentWithSubtask()

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map((item) => item.task)).toEqual([
      expect.objectContaining({
        id: parent.id,
        spentMinutes: 90,
        spentWithSubtasksMinutes: 135,
      }),
    ])
  })

  test('sums only the entries of the task and its subtasks, not of another task', async () => {
    const { users, parent, lonely } = seedParentWithSubtask()

    addTimeEntry(lonely.id, users[OWNER].id, { minutes: 600 })

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().project().tasks(parent.number))

    expect(
      taskResponseSchema.parse(response.body).task.spentWithSubtasksMinutes,
    ).toBe(135)
  })
})
