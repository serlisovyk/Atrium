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
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addComment, seedCommentedTask } from '@tests/support/seed/tasks'

const { OWNER, MEMBER } = WORKSPACE_ROLE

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

describe('comment events on the bus', () => {
  test('a created comment is announced with its project and task', async () => {
    const { users, project, task } = seedCommentedTask()

    const response = await api
      .as(users[MEMBER].id)
      .post(API_ROUTES.workspace().project().task().comments(), {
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

    await api
      .as(users[MEMBER].id)
      .patch(API_ROUTES.workspace().project().task().comments(comment.id), {
        body: 'Old',
      })

    expect(bus.isSilent()).toBe(true)

    await api
      .as(users[MEMBER].id)
      .patch(API_ROUTES.workspace().project().task().comments(comment.id), {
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

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().task().comments(comment.id))

    expect(response.status).toBe(204)
    expect(bus.sent(TASK_COMMENT_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, taskId: task.id, commentId: comment.id },
    ])
  })

  test('announces nothing for a comment of someone else that may not be edited', async () => {
    const { users, task } = seedCommentedTask()

    const comment = addComment(task.id, users[OWNER].id)

    const response = await api
      .as(users[MEMBER].id)
      .patch(API_ROUTES.workspace().project().task().comments(comment.id), {
        body: 'Mine now',
      })

    expect(response.status).toBe(403)
    expect(bus.isSilent()).toBe(true)
  })
})
