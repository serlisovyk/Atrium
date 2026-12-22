import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { timeEntriesResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MINUTE_MS = 60_000

let app: INestApplication
let api: ApiClient

function list(
  userId: string,
  path = API_ROUTES.workspace().project().task().timeEntries(),
  suffix = '',
) {
  return api.as(userId).get(path + suffix)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries', () => {
  test.each([OWNER, ADMIN, MEMBER])('lists the entries to a %s', async (role) => {
    const { users, task } = seedCommentedTask()

    const entry = addTimeEntry(task.id, users[MEMBER].id, { note: 'Review' })

    const response = await list(users[role].id)

    expect(response.status).toBe(200)
    expect(timeEntriesResponseSchema.parse(response.body).entries).toEqual([
      {
        id: entry.id,
        taskId: task.id,
        author: { id: users[MEMBER].id, name: 'Mia', avatarUrl: null },
        date: '2026-12-11',
        minutes: 30,
        note: 'Review',
        createdAt: entry.createdAt.toISOString(),
        updatedAt: entry.updatedAt.toISOString(),
      },
    ])
  })

  test('lists them to a guest of the project, and to anyone of an archived one', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    addTimeEntry(task.id, users[MEMBER].id)

    project.archivedAt = new Date()

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(200)
    expect(timeEntriesResponseSchema.parse(response.body).entries).toHaveLength(1)
  })

  test('answers an empty list for a task without entries', async () => {
    const { users } = seedCommentedTask()

    const response = await list(users[MEMBER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ entries: [], total: 0, page: 1, pageSize: 50 })
  })

  test('cuts the entries into pages and counts them all', async () => {
    const { users, task } = seedCommentedTask()

    const createdAt = Date.UTC(2026, 11, 11, 10)

    const entries = Array.from({ length: 5 }, (_value, index) =>
      addTimeEntry(task.id, users[MEMBER].id, {
        createdAt: new Date(createdAt + index * MINUTE_MS),
      }),
    )

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project().task().timeEntries(),
      '?page=2&pageSize=2',
    )

    const page = timeEntriesResponseSchema.parse(response.body)

    expect(page.entries.map(({ id }) => id)).toEqual([
      entries[2]?.id,
      entries[1]?.id,
    ])
    expect(page).toMatchObject({ total: 5, page: 2, pageSize: 2 })
  })

  test('answers an empty page past the end with the real total', async () => {
    const { users, task } = seedCommentedTask()

    addTimeEntry(task.id, users[MEMBER].id)

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project().task().timeEntries(),
      '?page=9',
    )

    expect(timeEntriesResponseSchema.parse(response.body)).toMatchObject({
      entries: [],
      total: 1,
      page: 9,
    })
  })

  test.each([['?page=0'], ['?page=x'], ['?pageSize=0'], ['?pageSize=101']])(
    'answers 400 to %s',
    async (query) => {
      const { users } = seedCommentedTask()

      const response = await list(
        users[OWNER].id,
        API_ROUTES.workspace().project().task().timeEntries(),
        query,
      )

      expect(response.status).toBe(400)
      expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    },
  )

  test('puts the newest day first, then the newest record', async () => {
    const { users, task } = seedCommentedTask()

    const createdAt = Date.UTC(2026, 11, 11, 10)

    const oldDay = addTimeEntry(task.id, users[MEMBER].id, {
      date: new Date('2026-12-09'),
      createdAt: new Date(createdAt + 5 * MINUTE_MS),
    })

    const earlier = addTimeEntry(task.id, users[MEMBER].id, {
      date: new Date('2026-12-11'),
      createdAt: new Date(createdAt),
    })

    const later = addTimeEntry(task.id, users[MEMBER].id, {
      date: new Date('2026-12-11'),
      createdAt: new Date(createdAt + MINUTE_MS),
    })

    const response = await list(users[OWNER].id)

    expect(
      timeEntriesResponseSchema.parse(response.body).entries.map(({ id }) => id),
    ).toEqual([later.id, earlier.id, oldDay.id])
  })

  test('lists only the entries of the task of the path, of every author', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTimeEntry(task.id, users[MEMBER].id)
    addTimeEntry(task.id, users[ADMIN].id)
    addTimeEntry(other.id, users[MEMBER].id)

    const response = await list(users[OWNER].id)

    expect(timeEntriesResponseSchema.parse(response.body).entries).toHaveLength(2)
  })

  test('keeps the name of an author who left the workspace', async () => {
    const { users, task } = seedCommentedTask()

    addTimeEntry(task.id, users[MEMBER].id)

    db.memberships.splice(
      db.memberships.findIndex(({ userId }) => userId === users[MEMBER].id),
      1,
    )

    const response = await list(users[OWNER].id)

    expect(
      timeEntriesResponseSchema.parse(response.body).entries[0]?.author,
    ).toEqual({ id: users[MEMBER].id, name: 'Mia', avatarUrl: null })
  })

  test('gives a null author when the account is gone', async () => {
    const { users, task } = seedCommentedTask()

    addTimeEntry(task.id, crypto.randomUUID())

    const response = await list(users[OWNER].id)

    expect(timeEntriesResponseSchema.parse(response.body).entries[0]?.author).toBe(
      null,
    )
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, task } = seedCommentedTask()

    addTimeEntry(task.id, users[MEMBER].id)

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    const { users, task } = seedCommentedTask()

    addTimeEntry(task.id, users[MEMBER].id)

    const response = await list(addUser('Eve').id)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('answers 404 for a task that does not exist and for another workspace', async () => {
    const { users } = seedCommentedTask()

    const missing = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project().task(99).timeEntries(),
    )
    const foreign = await list(
      users[OWNER].id,
      API_ROUTES.workspace('other').project().task(1).timeEntries(),
    )

    expect([missing.status, foreign.status]).toEqual([404, 404])
  })

  test('answers 401 without a token', async () => {
    seedCommentedTask()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().task().timeEntries(),
    )

    expect(response.status).toBe(401)
  })
})
