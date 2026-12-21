import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  taskWithWatchSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { TASK_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { seedTask, updateTask } from '@tests/support/domain/update-task'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const SEEN_AT = new Date('2026-12-21T10:00:00.123Z')

let app: INestApplication
let api: ApiClient
let bus: BusSpy

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
})

describe('PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number with expectedUpdatedAt', () => {
  test('saves the change when the version is the one stored and answers the new version', async () => {
    const { users, task } = seedTask({ updatedAt: SEEN_AT })

    const response = await updateTask(api, users[MEMBER].id, {
      description: 'Mine',
      expectedUpdatedAt: SEEN_AT.toISOString(),
    })

    const { task: updated } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(updated.description).toBe('Mine')
    expect(updated.updatedAt).not.toBe(SEEN_AT.toISOString())
    expect(task.updatedAt.getTime()).toBeGreaterThan(SEEN_AT.getTime())
  })

  test('answers 409 with the current task and writes nothing when the version is stale', async () => {
    const { users, task } = seedTask({
      updatedAt: SEEN_AT,
      description: 'Theirs',
    })

    const response = await updateTask(api, users[OWNER].id, {
      description: 'Mine',
      expectedUpdatedAt: '2026-12-21T09:00:00.000Z',
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('TASK_EDIT_CONFLICT')
    expect(error.details).toEqual({
      task: expect.objectContaining({
        id: task.id,
        description: 'Theirs',
        updatedAt: SEEN_AT.toISOString(),
      }),
    })
    expect(taskWithWatchSchema.parse(Object(error.details).task).id).toBe(task.id)
    expect(task).toMatchObject({ description: 'Theirs', updatedAt: SEEN_AT })
  })

  test('keeps the labels, the history and the bus quiet on a conflict', async () => {
    const { users, statuses } = seedTask({ updatedAt: SEEN_AT })

    const response = await updateTask(api, users[OWNER].id, {
      statusId: statuses[2]?.id,
      labelIds: [],
      expectedUpdatedAt: '2026-12-21T09:00:00.000Z',
    })

    expect(response.status).toBe(409)
    expect(db.taskEvents).toEqual([])
    expect(bus.sent(TASK_BUS_EVENT.UPDATED)).toEqual([])
  })

  test('lets the first of two writes with the same version win', async () => {
    const { users } = seedTask({ updatedAt: SEEN_AT })

    const body = { expectedUpdatedAt: SEEN_AT.toISOString() }

    const first = await updateTask(api, users[OWNER].id, {
      ...body,
      title: 'First',
    })

    const second = await updateTask(api, users[MEMBER].id, {
      ...body,
      title: 'Second',
    })

    expect(first.status).toBe(200)
    expect(second.status).toBe(409)
    expect(errorCodeOf(second)).toBe('TASK_EDIT_CONFLICT')
    expect(db.tasks[0]?.title).toBe('First')
  })

  test('writes without a version as before, the last one wins', async () => {
    const { users, task } = seedTask({ updatedAt: SEEN_AT })

    const response = await updateTask(api, users[OWNER].id, { title: 'Last' })

    expect(response.status).toBe(200)
    expect(task.title).toBe('Last')
  })

  test('answers 400 to a version without a change', async () => {
    const { users } = seedTask({ updatedAt: SEEN_AT })

    const response = await updateTask(api, users[OWNER].id, {
      expectedUpdatedAt: SEEN_AT.toISOString(),
    })

    expect(response.status).toBe(400)
  })

  test('answers 400 to a version that is not a date-time', async () => {
    const { users } = seedTask()

    const response = await updateTask(api, users[OWNER].id, {
      title: 'Mine',
      expectedUpdatedAt: 'yesterday',
    })

    expect(response.status).toBe(400)
  })

  test('answers 404, not 409, for a task of another workspace', async () => {
    const { users } = seedTask({ updatedAt: SEEN_AT })

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await updateTask(
      api,
      users[OWNER].id,
      { title: 'Mine', expectedUpdatedAt: '2026-12-21T09:00:00.000Z' },
      API_ROUTES.workspace('other').project().tasks(1),
    )

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedTask()

    const response = await api.anonymous.patch(
      API_ROUTES.workspace().project().tasks(1),
      {
        title: 'Mine',
        expectedUpdatedAt: SEEN_AT.toISOString(),
      },
    )

    expect(response.status).toBe(401)
  })

  test('still lets a guest change only the status when a version is sent', async () => {
    const { users, project, statuses, task } = seedTask({ updatedAt: SEEN_AT })

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await updateTask(api, users[GUEST].id, {
      statusId: statuses[1]?.id,
      expectedUpdatedAt: SEEN_AT.toISOString(),
    })

    expect(response.status).toBe(200)
  })
})
