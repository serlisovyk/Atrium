import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { columnOf, moveTask, seedColumns } from '@tests/support/domain/move-task'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

const DAY_MS = 24 * 60 * 60 * 1000

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/move', () => {
  test('moves WEB-3 from To do to In progress between WEB-1 and WEB-5', async () => {
    const { users, started, unstarted, web1, web3, web5 } = seedColumns()

    const response = await moveTask(api, users[OWNER].id, 3, {
      statusId: started,
      beforeId: web1.id,
      afterId: web5.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(task).toMatchObject({ id: web3.id, key: 'WEB-3', statusId: started })
    expect(columnOf(started)).toEqual([1, 3, 5])
    expect(columnOf(unstarted)).toEqual([2, 4])
  })

  test('shows the card at its new place on the board', async () => {
    const { users, started, web1, web5 } = seedColumns()

    await moveTask(api, users[OWNER].id, 3, {
      statusId: started,
      beforeId: web1.id,
      afterId: web5.id,
    })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(
      tasks
        .filter(({ statusId }) => statusId === started)
        .map(({ number }) => number),
    ).toEqual([1, 3, 5])
  })

  test('writes one status change to the history', async () => {
    const { users, started, unstarted, web3, web1, web5 } = seedColumns()

    await moveTask(api, users[MEMBER].id, 3, {
      statusId: started,
      beforeId: web1.id,
      afterId: web5.id,
    })

    expect(taskEventsOf(web3.id)).toEqual([
      {
        type: 'status_changed',
        actorId: users[MEMBER].id,
        before: { statusId: unstarted, category: 'unstarted' },
        after: { statusId: started, category: 'started' },
      },
    ])
  })

  test('moves a card inside its column and writes no history', async () => {
    const { users, unstarted, web2, web3, web4 } = seedColumns()

    const response = await moveTask(api, users[OWNER].id, 4, {
      statusId: unstarted,
      beforeId: null,
      afterId: web2.id,
    })

    expect(response.status).toBe(200)
    expect(columnOf(unstarted)).toEqual([4, 2, 3])
    expect(taskEventsOf(web4.id)).toEqual([])
    expect(taskEventsOf(web3.id)).toEqual([])
  })

  test.each([OWNER, ADMIN, MEMBER])('lets a %s move any card', async (role) => {
    const { users, started } = seedColumns()

    const response = await moveTask(api, users[role].id, 2, { statusId: started })

    expect(response.status).toBe(200)
  })

  test('puts a card last in the column when no neighbour is named', async () => {
    const { users, started } = seedColumns()

    await moveTask(api, users[OWNER].id, 3, { statusId: started })

    expect(columnOf(started)).toEqual([1, 5, 3])
  })

  test('puts a card right after the card above when only that one is named', async () => {
    const { users, started, web1 } = seedColumns()

    await moveTask(api, users[OWNER].id, 3, { statusId: started, beforeId: web1.id })

    expect(columnOf(started)).toEqual([1, 3, 5])
  })

  test('puts a card right before the card below when only that one is named', async () => {
    const { users, started, web5 } = seedColumns()

    await moveTask(api, users[OWNER].id, 3, { statusId: started, afterId: web5.id })

    expect(columnOf(started)).toEqual([1, 3, 5])
  })

  test('puts a card into an empty column', async () => {
    const { users, done, backlog } = seedColumns()

    await moveTask(api, users[OWNER].id, 3, { statusId: backlog })
    await moveTask(api, users[OWNER].id, 4, { statusId: done })

    expect(columnOf(backlog)).toEqual([3])
    expect(columnOf(done)).toEqual([4])
  })

  test('never sends the rank', async () => {
    const { users, started } = seedColumns()

    const response = await moveTask(api, users[OWNER].id, 3, { statusId: started })

    expect(response.body).not.toHaveProperty('task.rank')
  })

  test('sets closedAt when the card goes into a done column', async () => {
    const { users, done } = seedColumns()

    const response = await moveTask(api, users[OWNER].id, 3, { statusId: done })

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.closedAt).not.toBeNull()
  })

  test('keeps closedAt when a card moves inside a done column', async () => {
    const { users, project, done } = seedColumns()

    const closedAt = new Date(Date.now() - 3 * DAY_MS)

    const first = addTask(project, done, users[OWNER].id, { closedAt })

    addTask(project, done, users[OWNER].id, { closedAt })

    await moveTask(api, users[OWNER].id, first.number, { statusId: done })

    expect(first.closedAt).toEqual(closedAt)
  })

  test('clears closedAt when the card leaves a done column', async () => {
    const { users, project, done, started } = seedColumns()

    const task = addTask(project, done, users[OWNER].id, {
      closedAt: new Date(Date.now() - DAY_MS),
    })

    const response = await moveTask(api, users[OWNER].id, task.number, {
      statusId: started,
    })

    expect(taskResponseSchema.parse(response.body).task.closedAt).toBeNull()
  })
})
