import type { INestApplication } from '@nestjs/common'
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
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { sendAs } from '@tests/support/http/bearer'
import { commentsPath } from '@tests/support/paths/tasks'
import { addComment, seedCommentedTask } from '@tests/support/seed/tasks'

const { OWNER, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App
let bus: BusSpy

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
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('comment events on the bus', () => {
  test('a created comment is announced with its project and task', async () => {
    const { users, project, task } = seedCommentedTask()

    const response = await as(users[MEMBER].id, 'post', commentsPath(), {
      body: 'Hello',
    })

    expect(response.status).toBe(201)
    expect(bus.sent(TASK_COMMENT_BUS_EVENT.CREATED)).toEqual([
      {
        projectId: project.id,
        taskId: task.id,
        comment: expect.objectContaining({ body: 'Hello' }),
      },
    ])
  })

  test('an edited comment is announced, an unchanged one is not', async () => {
    const { users, project, task } = seedCommentedTask()

    const comment = addComment(task.id, users[MEMBER].id, { body: 'Old' })

    await as(users[MEMBER].id, 'patch', commentsPath(1, `/${comment.id}`), {
      body: 'Old',
    })

    expect(bus.isSilent()).toBe(true)

    await as(users[MEMBER].id, 'patch', commentsPath(1, `/${comment.id}`), {
      body: 'New',
    })

    expect(bus.sent(TASK_COMMENT_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        taskId: task.id,
        comment: expect.objectContaining({ id: comment.id, body: 'New' }),
      },
    ])
  })

  test('a deleted comment is announced with its id', async () => {
    const { users, project, task } = seedCommentedTask()

    const comment = addComment(task.id, users[MEMBER].id)

    const response = await as(
      users[OWNER].id,
      'delete',
      commentsPath(1, `/${comment.id}`),
    )

    expect(response.status).toBe(204)
    expect(bus.sent(TASK_COMMENT_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, taskId: task.id, commentId: comment.id },
    ])
  })

  test('announces nothing for a comment of someone else that may not be edited', async () => {
    const { users, task } = seedCommentedTask()

    const comment = addComment(task.id, users[OWNER].id)

    const response = await as(
      users[MEMBER].id,
      'patch',
      commentsPath(1, `/${comment.id}`),
      {
        body: 'Mine now',
      },
    )

    expect(response.status).toBe(403)
    expect(bus.isSilent()).toBe(true)
  })
})
