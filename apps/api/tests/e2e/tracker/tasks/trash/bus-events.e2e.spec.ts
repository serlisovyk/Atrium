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
import { TASK_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath, trashPath } from '@tests/support/paths/tasks'
import { seedTrash } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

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

function as(userId: string, method: 'post' | 'delete', path: string) {
  return sendAs(server, jwtService, method, userId, path)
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

describe('trash events on the bus', () => {
  test('a restored task is announced with its restored subtasks and its parent', async () => {
    const { users, project, trash, live } = seedTrash()

    const parent = live()

    const task = trash({ parentId: parent.id })

    trash({ parentId: task.id })

    const response = await as(
      users[OWNER].id,
      'post',
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${task.number}/restore`),
    )

    expect(response.status).toBe(200)
    expect(emitted(TASK_BUS_EVENT.RESTORED)).toEqual([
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
    const { users, live } = seedTrash()

    const task = live()

    const response = await as(
      users[OWNER].id,
      'post',
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${task.number}/restore`),
    )

    expect(response.status).toBe(404)
    expect(emit).not.toHaveBeenCalled()
  })

  test('announces the trash changed once when one task or all of them are deleted for good', async () => {
    const { users, project, trash } = seedTrash()

    const task = trash()

    trash()

    await as(users[OWNER].id, 'delete', trashPath(`/${task.number}`))
    await as(users[OWNER].id, 'delete', trashPath())

    expect(emitted(TASK_BUS_EVENT.PURGED)).toEqual([
      { projectId: project.id },
      { projectId: project.id },
    ])
  })

  test('announces nothing when the trash is already empty', async () => {
    const { users } = seedTrash()

    const response = await as(users[OWNER].id, 'delete', trashPath())

    expect(response.status).toBe(204)
    expect(emit).not.toHaveBeenCalled()
  })
})
