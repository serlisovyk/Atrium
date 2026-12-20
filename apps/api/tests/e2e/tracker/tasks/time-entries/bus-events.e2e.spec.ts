import type { INestApplication } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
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
import { sendAs } from '@tests/support/http/bearer'
import { timeEntriesPath } from '@tests/support/paths/tasks'
import { seedCommentedTask } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'

const { MEMBER } = WORKSPACE_ROLE

const BODY = { date: '2026-12-11', minutes: 90, note: 'Review' }

let app: INestApplication
let jwtService: JwtService
let server: App
let emit: ReturnType<typeof spyOnBus>

function spyOnBus() {
  return vi.spyOn(app.get(EventEmitter2, { strict: false }), 'emitAsync')
}

function emitted(name: string): unknown[] {
  return emit.mock.calls
    .filter(([event]) => event === name)
    .map(([, payload]) => payload)
}

function as(
  userId: string,
  method: 'post' | 'patch' | 'delete',
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  emit = spyOnBus()
})

afterEach(() => vi.restoreAllMocks())

describe('time entry events on the bus', () => {
  test('a logged entry is announced with its project and task', async () => {
    const { users, project, task } = seedCommentedTask()

    const response = await as(users[MEMBER].id, 'post', timeEntriesPath(), BODY)

    expect(response.status).toBe(201)
    expect(emitted(TASK_TIME_ENTRY_BUS_EVENT.CREATED)).toEqual([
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

    const path = timeEntriesPath(1, `/${entry.id}`)

    await as(users[MEMBER].id, 'patch', path, { minutes: 30 })

    expect(emit).not.toHaveBeenCalled()

    await as(users[MEMBER].id, 'patch', path, { minutes: 45 })

    expect(emitted(TASK_TIME_ENTRY_BUS_EVENT.UPDATED)).toEqual([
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

    const response = await as(
      users[MEMBER].id,
      'delete',
      timeEntriesPath(1, `/${entry.id}`),
    )

    expect(response.status).toBe(204)
    expect(emitted(TASK_TIME_ENTRY_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, taskId: task.id, entryId: entry.id },
    ])
  })

  test('announces nothing when the entry belongs to someone else', async () => {
    const { users, task } = seedCommentedTask()

    const entry = addTimeEntry(task.id, users[WORKSPACE_ROLE.OWNER].id)

    const response = await as(
      users[MEMBER].id,
      'delete',
      timeEntriesPath(1, `/${entry.id}`),
    )

    expect(response.status).toBe(403)
    expect(emit).not.toHaveBeenCalled()
  })
})
