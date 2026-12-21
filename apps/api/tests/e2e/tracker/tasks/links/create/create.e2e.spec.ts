import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  TASK_LINKS_MAX,
  taskLinksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { fillLinks, linkTasks } from '@tests/support/domain/task-links'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addStatuses } from '@tests/support/seed/projects'
import { addTask, seedLinkedTasks, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/links', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets a %s link two tasks', async (role) => {
    const { users, first, second } = seedLinkedTasks()

    const response = await linkTasks(api, users[role].id, {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(201)

    expect(taskLinksResponseSchema.parse(response.body).links.blocks).toEqual([
      {
        id: db.taskLinks[0]?.id,
        key: 'WEB-2',
        title: second.title,
        statusCategory: 'backlog',
      },
    ])
    expect(db.taskLinks).toMatchObject([
      {
        fromTaskId: first.id,
        toTaskId: second.id,
        type: 'blocks',
        createdById: users[role].id,
      },
    ])
  })

  test('answers with the side of the task of the path: the other one is blocked', async () => {
    const { users } = seedLinkedTasks()

    const response = await linkTasks(
      api,
      users[OWNER].id,
      {
        type: 'blocks',
        taskKey: 'WEB-1',
      },
      API_ROUTES.workspace().project().task(2).links(),
    )

    expect(
      taskLinksResponseSchema.parse(response.body).links.blockedBy,
    ).toHaveLength(0)
    expect(taskLinksResponseSchema.parse(response.body).links.blocks).toHaveLength(1)
  })

  test('stores a relation once, the smaller id first, whichever side made it', async () => {
    const { users, first, second } = seedLinkedTasks()

    const [low, high] = [first.id, second.id].toSorted()

    const lowNumber = low === first.id ? 1 : 2

    const highKey = high === first.id ? 'WEB-1' : 'WEB-2'

    const response = await linkTasks(
      api,
      users[OWNER].id,
      { type: 'relates', taskKey: highKey },
      API_ROUTES.workspace().project().task(lowNumber).links(),
    )

    expect(response.status).toBe(201)
    expect(db.taskLinks).toMatchObject([{ fromTaskId: low, toTaskId: high }])

    const reversed = await linkTasks(
      api,
      users[OWNER].id,
      { type: 'relates', taskKey: `WEB-${lowNumber}` },
      API_ROUTES.workspace()
        .project()
        .task(highKey === 'WEB-1' ? 1 : 2)
        .links(),
    )

    expect(reversed.status).toBe(409)
    expect(db.taskLinks).toHaveLength(1)
  })

  test('answers 409 to the same link again', async () => {
    const { users } = seedLinkedTasks()

    await linkTasks(api, users[OWNER].id, { type: 'duplicates', taskKey: 'WEB-2' })

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'duplicates',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      taskKey: 'ALREADY_LINKED',
    })
    expect(db.taskLinks).toHaveLength(1)
  })

  test('answers 409 TASK_LINKS_LIMIT when the task of the path holds the most links', async () => {
    const linkedTasks = seedLinkedTasks()

    fillLinks(linkedTasks, linkedTasks.first.id, TASK_LINKS_MAX)

    const response = await linkTasks(api, linkedTasks.users[OWNER].id, {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('TASK_LINKS_LIMIT')
    expect(db.taskLinks).toHaveLength(TASK_LINKS_MAX)
  })

  test('answers 409 TASK_LINKS_LIMIT when the linked task holds the most links', async () => {
    const linkedTasks = seedLinkedTasks()

    fillLinks(linkedTasks, linkedTasks.second.id, TASK_LINKS_MAX)

    const response = await linkTasks(api, linkedTasks.users[OWNER].id, {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('TASK_LINKS_LIMIT')
    expect(db.taskLinks).toHaveLength(TASK_LINKS_MAX)
  })

  test('takes the last link under the limit', async () => {
    const linkedTasks = seedLinkedTasks()

    fillLinks(linkedTasks, linkedTasks.first.id, TASK_LINKS_MAX - 1)

    const response = await linkTasks(api, linkedTasks.users[OWNER].id, {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(201)
    expect(db.taskLinks).toHaveLength(TASK_LINKS_MAX)
  })

  test('lets two tasks hold links of different types', async () => {
    const { users } = seedLinkedTasks()

    await linkTasks(api, users[OWNER].id, { type: 'blocks', taskKey: 'WEB-2' })

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'relates',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(201)
    expect(db.taskLinks).toHaveLength(2)
  })

  test('answers 422 to a link of a task to itself', async () => {
    const { users } = seedLinkedTasks()

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'blocks',
      taskKey: 'WEB-1',
    })

    expect(response.status).toBe(422)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      taskKey: 'SAME_TASK',
    })
    expect(db.taskLinks).toHaveLength(0)
  })

  test('answers 422 when the blocking would close a circle', async () => {
    const { users } = seedLinkedTasks()

    fakePrisma.$queryRaw.mockResolvedValue([{ isReachable: true }])

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(422)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      taskKey: 'LINK_CYCLE',
    })
    expect(db.taskLinks).toHaveLength(0)
    expect(taskEventsOf(db.tasks[0]?.id ?? '')).toHaveLength(0)
  })

  test('does not look for a circle when the link does not block', async () => {
    const { users } = seedLinkedTasks()

    fakePrisma.$queryRaw.mockResolvedValue([{ isReachable: true }])

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'relates',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(201)
  })

  test('links a task to a task of another project of the workspace', async () => {
    const { users, teamId, first } = seedLinkedTasks()

    const other = addProject(teamId, 'API')

    const [status] = addStatuses(other.id, ['started'])

    const target = addTask(other, status?.id ?? '', users[OWNER].id)

    const response = await linkTasks(api, users[MEMBER].id, {
      type: 'blocks',
      taskKey: 'API-1',
    })

    expect(response.status).toBe(201)
    expect(taskLinksResponseSchema.parse(response.body).links.blocks).toMatchObject([
      { key: 'API-1', statusCategory: 'started' },
    ])
    expect(db.taskLinks).toMatchObject([
      { fromTaskId: first.id, toTaskId: target.id },
    ])
  })
})
