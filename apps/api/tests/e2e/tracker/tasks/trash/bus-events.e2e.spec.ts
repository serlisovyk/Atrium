import type { INestApplication } from '@nestjs/common'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { TASK_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { seedTrash } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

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

afterEach(() => vi.restoreAllMocks())

describe('trash events on the bus', () => {
  test('a restored task is announced with its restored subtasks and its parent', async () => {
    const { users, project, trash, addLiveTask } = seedTrash()

    const parent = addLiveTask()

    const task = trash({ parentId: parent.id })

    trash({ parentId: task.id })

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().restoreTask(task.number))

    expect(response.status).toBe(200)
    expect(bus.sent(TASK_BUS_EVENT.RESTORED)).toEqual([
      {
        projectId: project.id,
        key: PROJECT_KEY,
        task: expect.objectContaining({ id: task.id }),
        subtaskCount: 1,
        parentIds: [parent.id],
      },
    ])
  })

  test('announces nothing when the task is not in the trash', async () => {
    const { users, addLiveTask } = seedTrash()

    const task = addLiveTask()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().restoreTask(task.number))

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })

  test('announces the trash changed once when one task or all of them are deleted for good', async () => {
    const { users, project, trash } = seedTrash()

    const task = trash()

    trash()

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().trash(task.number))
    await api.as(users[OWNER].id).delete(API_ROUTES.workspace().project().trash())

    expect(bus.sent(TASK_BUS_EVENT.PURGED)).toEqual([
      { projectId: project.id },
      { projectId: project.id },
    ])
  })

  test('announces nothing when the trash is already empty', async () => {
    const { users } = seedTrash()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().trash())

    expect(response.status).toBe(204)
    expect(bus.isSilent()).toBe(true)
  })
})
