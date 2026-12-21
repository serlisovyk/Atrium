import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { tasksResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject, addStatuses } from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seed() {
  const taskProject = seedTaskProject()

  const ids = taskProject.statuses.map(({ id }) => id)

  const add = (statusId: string, changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(taskProject.project, statusId, taskProject.users[OWNER].id, changes)

  return { ...taskProject, ids, add, userId: taskProject.users[OWNER].id }
}

function get(
  userId: string,
  query: string,
  path = API_ROUTES.workspace().project().tasks(),
) {
  return api.as(userId).get(`${path}?${query}`)
}

async function numbers(userId: string, query: string) {
  const response = await get(userId, query)

  expect(response.status).toBe(200)

  const { tasks, total } = tasksResponseSchema.parse(response.body)

  return { numbers: tasks.map(({ number }) => number), total }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks sorting', () => {
  test('orders by priority by weight, then by number', async () => {
    const { userId, add, ids } = seed()

    for (const priority of ['high', 'none', 'urgent', 'low', 'high'] as const) {
      add(ids[0] ?? '', { priority })
    }

    expect((await numbers(userId, 'sort=priority')).numbers).toEqual([2, 4, 1, 5, 3])
    expect((await numbers(userId, 'sort=priority&direction=desc')).numbers).toEqual([
      3, 1, 5, 4, 2,
    ])
  })

  test('orders by status in the order of the board', async () => {
    const { userId, add, ids } = seed()

    for (const index of [3, 0, 4, 0, 2]) add(ids[index] ?? '')

    expect((await numbers(userId, 'sort=status')).numbers).toEqual([2, 4, 5, 1, 3])
    expect((await numbers(userId, 'sort=status&direction=desc')).numbers).toEqual([
      3, 1, 5, 2, 4,
    ])
  })

  test('puts a task without a deadline last in either direction', async () => {
    const { userId, add, ids } = seed()

    add(ids[0] ?? '', { dueDate: new Date('2026-12-10') })
    add(ids[0] ?? '')
    add(ids[0] ?? '', { dueDate: new Date('2026-12-01') })
    add(ids[0] ?? '')

    expect((await numbers(userId, 'sort=dueDate')).numbers).toEqual([3, 1, 2, 4])
    expect((await numbers(userId, 'sort=dueDate&direction=desc')).numbers).toEqual([
      1, 3, 2, 4,
    ])
  })

  test('puts a task without an estimate last in either direction', async () => {
    const { userId, add, ids } = seed()

    add(ids[0] ?? '', { estimateMinutes: 90 })
    add(ids[0] ?? '')
    add(ids[0] ?? '', { estimateMinutes: 30 })

    expect((await numbers(userId, 'sort=estimate')).numbers).toEqual([3, 1, 2])
    expect((await numbers(userId, 'sort=estimate&direction=desc')).numbers).toEqual([
      1, 3, 2,
    ])
  })

  test('keeps tasks with equal values in the order of their numbers', async () => {
    const { userId, add, ids } = seed()

    for (let count = 0; count < 4; count++) {
      add(ids[0] ?? '', { dueDate: new Date('2026-12-10'), title: 'Same' })
    }

    expect((await numbers(userId, 'sort=dueDate')).numbers).toEqual([1, 2, 3, 4])
    expect((await numbers(userId, 'sort=dueDate&direction=desc')).numbers).toEqual([
      1, 2, 3, 4,
    ])
    expect((await numbers(userId, 'sort=title&direction=desc')).numbers).toEqual([
      1, 2, 3, 4,
    ])
  })

  test('orders by number and by title', async () => {
    const { userId, add, ids } = seed()

    for (const title of ['Beta', 'Alpha', 'Gamma']) add(ids[0] ?? '', { title })

    expect((await numbers(userId, 'sort=number&direction=desc')).numbers).toEqual([
      3, 2, 1,
    ])
    expect((await numbers(userId, 'sort=title')).numbers).toEqual([2, 1, 3])
  })

  test('ignores the direction without a sort', async () => {
    const { userId, add, ids } = seed()

    add(ids[0] ?? '', { rank: 'V' })
    add(ids[0] ?? '', { rank: 'H' })

    expect((await numbers(userId, 'direction=desc')).numbers).toEqual([2, 1])
  })
})

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks pages', () => {
  test('cuts a page and counts the tasks of all of them', async () => {
    const { userId, add, ids } = seed()

    for (let count = 0; count < 5; count++) add(ids[0] ?? '')

    expect(await numbers(userId, 'page=1&pageSize=2')).toEqual({
      numbers: [1, 2],
      total: 5,
    })
    expect(await numbers(userId, 'page=3&pageSize=2')).toEqual({
      numbers: [5],
      total: 5,
    })
  })

  test('answers an empty page past the end with the true total', async () => {
    const { userId, add, ids } = seed()

    add(ids[0] ?? '')

    expect(await numbers(userId, 'page=4&pageSize=2')).toEqual({
      numbers: [],
      total: 1,
    })
  })

  test('counts the tasks that match the filters, not all of them', async () => {
    const { userId, add, ids } = seed()

    for (const priority of ['high', 'low', 'high', 'high'] as const) {
      add(ids[0] ?? '', { priority })
    }

    expect(await numbers(userId, 'priority=high&page=2&pageSize=2')).toEqual({
      numbers: [4],
      total: 3,
    })
  })

  test('pages a sorted list without repeating or skipping a task', async () => {
    const { userId, add, ids } = seed()

    for (let count = 0; count < 7; count++) {
      add(ids[0] ?? '', { dueDate: new Date('2026-12-10') })
    }

    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) =>
        numbers(userId, `sort=dueDate&direction=desc&page=${page}&pageSize=2`),
      ),
    )

    expect(pages.flatMap(({ numbers: page }) => page)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  test('gives 50 to a page by default', async () => {
    const { userId, add, ids } = seed()

    for (let count = 0; count < 52; count++) add(ids[0] ?? '')

    const { numbers: page, total } = await numbers(userId, 'page=1')

    expect(page).toHaveLength(50)
    expect(total).toBe(52)
    expect((await numbers(userId, 'page=2')).numbers).toEqual([51, 52])
  })

  test('answers every task without a page, whatever its size', async () => {
    const { userId, add, ids } = seed()

    for (let count = 0; count < 52; count++) add(ids[0] ?? '')

    expect(await numbers(userId, 'pageSize=2')).toMatchObject({ total: 52 })
    expect((await numbers(userId, 'pageSize=2')).numbers).toHaveLength(52)
  })
})

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks errors', () => {
  test.each([
    ['priority=huge', 'priority.0'],
    ['category=open', 'category.0'],
    ['statusId=nope', 'statusId.0'],
    ['assignee=someone', 'assignee.0'],
    ['deadline=soon', 'deadline.0'],
    ['sort=assignee', 'sort'],
    ['direction=up', 'direction'],
    ['page=0', 'page'],
    ['page=1&pageSize=101', 'pageSize'],
    ['today=09.12.2026', 'today'],
    [`search=${'a'.repeat(101)}`, 'search'],
  ])('answers 400 for %s', async (query, field) => {
    const { userId } = seed()

    const response = await get(userId, query)

    expect(response.status).toBe(400)
    expect(response.body).toMatchObject({
      error: { code: 'VALIDATION_FAILED', details: { [field]: expect.any(String) } },
    })
  })

  test.each(['overdue', 'thisWeek', 'none,overdue'])(
    'answers 400 with today REQUIRED for the deadline %s without today',
    async (deadline) => {
      const { userId } = seed()

      const response = await get(userId, `deadline=${deadline}`)

      expect(response.status).toBe(400)
      expect(response.body).toEqual({
        error: {
          code: 'VALIDATION_FAILED',
          message: expect.any(String),
          details: { today: 'REQUIRED' },
        },
      })
    },
  )

  test('answers 401 without a token', async () => {
    seed()

    const response = await api.anonymous.get(
      `${API_ROUTES.workspace().project().tasks()}?priority=high`,
    )

    expect(response.status).toBe(401)
  })

  test('answers 404 to someone outside the workspace, whatever the filters', async () => {
    const { add, ids } = seed()

    add(ids[0] ?? '', { priority: 'high' })

    const response = await get(addUser('Stan').id, 'priority=high&page=1')

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace, filters included', async () => {
    const { userId, add, ids } = seed()

    add(ids[0] ?? '')

    const { id: otherId } = addWorkspace('other')

    join(userId, otherId, OWNER)

    const response = await get(
      userId,
      'search=Task',
      API_ROUTES.workspace('other').project().tasks(),
    )

    expect(response.status).toBe(404)
  })

  test('never lists the tasks of another project of the same workspace', async () => {
    const { teamId, userId, add, ids } = seed()

    add(ids[0] ?? '', { title: 'Mine' })

    const other = addProject(teamId, 'OTH')

    const [status] = addStatuses(other.id, ['backlog'])

    addTask(other, status?.id ?? '', userId, { title: 'Mine too' })

    expect(await numbers(userId, 'search=Mine')).toEqual({ numbers: [1], total: 1 })
  })
})
