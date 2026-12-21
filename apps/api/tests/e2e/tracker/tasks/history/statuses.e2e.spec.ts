import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seed() {
  const { users, project, statuses } = seedTaskProject()

  const [backlog, unstarted, started, done] = statuses

  return { users, project, backlog, unstarted, started, done }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/statuses/:id, the task history', () => {
  test('holds a status change for every task that moved, made by the caller', async () => {
    const { users, project, unstarted, done } = seed()

    const parent = addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const subtask = addTask(project, unstarted?.id ?? '', users[OWNER].id, {
      parentId: parent.id,
    })

    const response = await api
      .as(users[ADMIN].id)
      .delete(
        `${API_ROUTES.workspace().project().statuses(unstarted?.id)}?moveTo=${done?.id}`,
      )

    const statusChangedEvent = {
      type: 'status_changed',
      actorId: users[ADMIN].id,
      before: { statusId: unstarted?.id, category: 'unstarted' },
      after: { statusId: done?.id, category: 'done' },
    }

    expect(response.status).toBe(204)
    expect(taskEventsOf(parent.id)).toEqual([statusChangedEvent])
    expect(taskEventsOf(subtask.id)).toEqual([statusChangedEvent])
    expect(db.taskEvents).toHaveLength(2)
  })

  test('holds nothing for the tasks of the other statuses', async () => {
    const { users, project, backlog, unstarted, started } = seed()

    const untouched = addTask(project, backlog?.id ?? '', users[OWNER].id)

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    await api
      .as(users[OWNER].id)
      .delete(
        `${API_ROUTES.workspace().project().statuses(unstarted?.id)}?moveTo=${started?.id}`,
      )

    expect(taskEventsOf(untouched.id)).toEqual([])
    expect(db.taskEvents).toHaveLength(1)
  })

  test('is empty when the status held no tasks', async () => {
    const { users, unstarted } = seed()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().statuses(unstarted?.id))

    expect(response.status).toBe(204)
    expect(db.taskEvents).toEqual([])
  })

  test('is empty when the delete is refused for a missing moveTo', async () => {
    const { users, project, unstarted } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().statuses(unstarted?.id))

    expect(response.status).toBe(400)
    expect(db.taskEvents).toEqual([])
  })

  test('is empty when only the category of a status changes', async () => {
    const { users, project, unstarted } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statuses(unstarted?.id), {
        category: 'done',
      })

    expect(response.status).toBe(200)
    expect(db.taskEvents).toEqual([])
  })
})
