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
import { TASK_TIME_ENTRY_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { seedCommentedTask } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'

const { MEMBER } = WORKSPACE_ROLE

const BODY = { date: '2026-12-11', minutes: 90, note: 'Review' }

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

describe('time entry events on the bus', () => {
  test('a logged entry is announced with its project and task', async () => {
    const { users, project, task } = seedCommentedTask()

    const response = await api
      .as(users[MEMBER].id)
      .post(API_ROUTES.workspace().project().task().timeEntries(), BODY)

    expect(response.status).toBe(201)
    expect(bus.sent(TASK_TIME_ENTRY_BUS_EVENT.CREATED)).toEqual([
      {
        projectId: project.id,
        taskId: task.id,
        entry: expect.objectContaining({ minutes: 90, note: 'Review' }),
      },
    ])
  })

  test('an edited entry is announced, an unchanged one is not', async () => {
    const { users, project, task } = seedCommentedTask()

    const entry = addTimeEntry(task.id, users[MEMBER].id, { minutes: 30 })

    const path = API_ROUTES.workspace().project().task(1).timeEntries(entry.id)

    await api.as(users[MEMBER].id).patch(path, { minutes: 30 })

    expect(bus.isSilent()).toBe(true)

    await api.as(users[MEMBER].id).patch(path, { minutes: 45 })

    expect(bus.sent(TASK_TIME_ENTRY_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        taskId: task.id,
        entry: expect.objectContaining({ id: entry.id, minutes: 45 }),
      },
    ])
  })

  test('a removed entry is announced with its id', async () => {
    const { users, project, task } = seedCommentedTask()

    const entry = addTimeEntry(task.id, users[MEMBER].id)

    const response = await api
      .as(users[MEMBER].id)
      .delete(API_ROUTES.workspace().project().task(1).timeEntries(entry.id))

    expect(response.status).toBe(204)
    expect(bus.sent(TASK_TIME_ENTRY_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, taskId: task.id, entryId: entry.id },
    ])
  })

  test('announces nothing when the entry belongs to someone else', async () => {
    const { users, task } = seedCommentedTask()

    const entry = addTimeEntry(task.id, users[WORKSPACE_ROLE.OWNER].id)

    const response = await api
      .as(users[MEMBER].id)
      .delete(API_ROUTES.workspace().project().task(1).timeEntries(entry.id))

    expect(response.status).toBe(403)
    expect(bus.isSilent()).toBe(true)
  })
})
