import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  myTasksResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'

const { OWNER, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function read(userId: string, path: string) {
  return sendAs(server, jwtService, 'get', userId, path)
}

function seedParentWithSubtask() {
  const seeded = seedTaskProject()

  const statusId = seeded.statuses[0]?.id ?? ''

  const memberId = seeded.users[MEMBER].id

  const parent = addTask(seeded.project, statusId, memberId, {
    assigneeId: memberId,
  })

  const subtask = addTask(seeded.project, statusId, memberId, {
    parentId: parent.id,
  })

  const lonely = addTask(seeded.project, statusId, memberId)

  addTimeEntry(parent.id, memberId, { minutes: 90 })
  addTimeEntry(subtask.id, memberId, { minutes: 30 })
  addTimeEntry(subtask.id, seeded.users[OWNER].id, { minutes: 15 })

  return { ...seeded, parent, subtask, lonely }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the spent time of a task', () => {
  test('is zero for a task without entries', async () => {
    const { users, lonely } = seedParentWithSubtask()

    const response = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${lonely.number}`),
    )

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      spentMinutes: 0,
      spentWithSubtasksMinutes: 0,
    })
  })

  test('is the own entries, and with the subtasks of the parent, when a task opens', async () => {
    const { users, parent, subtask } = seedParentWithSubtask()

    const opened = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${parent.number}`),
    )

    expect(taskResponseSchema.parse(opened.body).task).toMatchObject({
      spentMinutes: 90,
      spentWithSubtasksMinutes: 135,
    })

    const openedSubtask = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${subtask.number}`),
    )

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

    const response = await read(
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${parent.number}`),
    )

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      spentMinutes: 0,
      spentWithSubtasksMinutes: 20,
    })
  })

  test('is in the list', async () => {
    const { users, parent, lonely } = seedParentWithSubtask()

    const response = await read(users[MEMBER].id, tasksPath(PROJECT_KEY, TEAM_SLUG))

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

    const response = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG).replace(/\/tasks$/, '/board'),
    )

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.find(({ id }) => id === parent.id)).toMatchObject({
      spentMinutes: 90,
      spentWithSubtasksMinutes: 135,
    })
  })

  test('is in my tasks', async () => {
    const { users, parent } = seedParentWithSubtask()

    const response = await read(users[MEMBER].id, '/api/v1/workspaces/team/my-tasks')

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

    const response = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${parent.number}`),
    )

    expect(
      taskResponseSchema.parse(response.body).task.spentWithSubtasksMinutes,
    ).toBe(135)
  })
})
