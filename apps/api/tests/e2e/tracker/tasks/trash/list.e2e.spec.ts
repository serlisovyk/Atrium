import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { trashResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { seedTrash } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function read(userId: string, path = API_ROUTES.workspace().project().trash()) {
  return api.as(userId).get(path)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/trash', () => {
  test('lists the deleted tasks, the newest deletion first, with who deleted them', async () => {
    const { users, trash, addLiveTask } = seedTrash()

    addLiveTask()

    const older = trash({ deletedAt: new Date('2026-12-14T08:00:00.000Z') })

    const newer = trash({ deletedById: users[ADMIN].id })

    const response = await read(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(trashResponseSchema.parse(response.body).tasks).toEqual([
      {
        id: newer.id,
        number: newer.number,
        key: `WEB-${newer.number}`,
        title: newer.title,
        deletedAt: '2026-12-15T10:00:00.000Z',
        purgeAt: '2027-01-14T10:00:00.000Z',
        deletedBy: { id: users[ADMIN].id, name: users[ADMIN].name, avatarUrl: null },
        subtaskCount: 0,
        parentKey: null,
        creatorId: users[OWNER].id,
      },
      {
        id: older.id,
        number: older.number,
        key: `WEB-${older.number}`,
        title: older.title,
        deletedAt: '2026-12-14T08:00:00.000Z',
        purgeAt: '2027-01-13T08:00:00.000Z',
        deletedBy: { id: users[OWNER].id, name: users[OWNER].name, avatarUrl: null },
        subtaskCount: 0,
        parentKey: null,
        creatorId: users[OWNER].id,
      },
    ])
  })

  test('is an empty list when nothing was deleted', async () => {
    const { users, addLiveTask } = seedTrash()

    addLiveTask()

    const response = await read(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ tasks: [], total: 0, page: 1, pageSize: 50 })
  })

  test('cuts the trash into pages, counts every deleted task and never a subtask', async () => {
    const { users, trash } = seedTrash()

    const tasks = Array.from({ length: 5 }, (_value, index) =>
      trash({ deletedAt: new Date(Date.UTC(2026, 11, 1 + index)) }),
    )

    trash({
      parentId: tasks[0]?.id,
      deletedAt: tasks[0]?.deletedAt,
      deletedWithParent: true,
    })

    const response = await read(
      users[OWNER].id,
      `${API_ROUTES.workspace().project().trash()}?page=2&pageSize=2`,
    )

    const page = trashResponseSchema.parse(response.body)

    expect(page.tasks.map(({ id }) => id)).toEqual([tasks[2]?.id, tasks[1]?.id])
    expect(page).toMatchObject({ total: 5, page: 2, pageSize: 2 })
  })

  test('answers an empty page past the end with the real total', async () => {
    const { users, trash } = seedTrash()

    trash()

    const response = await read(
      users[OWNER].id,
      `${API_ROUTES.workspace().project().trash()}?page=9`,
    )

    expect(trashResponseSchema.parse(response.body)).toMatchObject({
      tasks: [],
      total: 1,
      page: 9,
    })
  })

  test.each([['?page=0'], ['?page=x'], ['?pageSize=0'], ['?pageSize=101']])(
    'answers 400 to %s',
    async (query) => {
      const { users } = seedTrash()

      const response = await read(
        users[OWNER].id,
        API_ROUTES.workspace().project().trash() + query,
      )

      expect(response.status).toBe(400)
      expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    },
  )

  test('counts the subtasks that went with a task and does not list them', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    trash({ parentId: parent.id, deletedWithParent: true })
    trash({ parentId: parent.id, deletedWithParent: true })

    const response = await read(users[OWNER].id)

    expect(trashResponseSchema.parse(response.body).tasks).toMatchObject([
      { id: parent.id, subtaskCount: 2 },
    ])
  })

  test('lists a subtask deleted on its own, and leaves it out of the count of its parent', async () => {
    const { users, trash, addLiveTask } = seedTrash()

    const parent = trash()

    const alone = addLiveTask()

    const earlier = trash({
      parentId: alone.id,
      deletedAt: new Date('2026-12-01T00:00:00.000Z'),
    })

    trash({ parentId: parent.id, deletedWithParent: true })

    const response = await read(users[OWNER].id)

    expect(trashResponseSchema.parse(response.body).tasks).toMatchObject([
      { id: parent.id, subtaskCount: 1 },
      { id: earlier.id, subtaskCount: 0, parentKey: `WEB-${alone.number}` },
    ])
  })

  test('counts only the subtasks of the same deletion', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    trash({ parentId: parent.id, deletedWithParent: true })

    const earlier = trash({
      parentId: parent.id,
      deletedAt: new Date('2026-12-01T00:00:00.000Z'),
    })

    const response = await read(users[OWNER].id)

    expect(trashResponseSchema.parse(response.body).tasks).toMatchObject([
      { id: parent.id, subtaskCount: 1 },
      { id: earlier.id, subtaskCount: 0 },
    ])
  })

  test('shows a person who has left as null', async () => {
    const { users, trash } = seedTrash()

    trash({ deletedById: null })

    const response = await read(users[OWNER].id)

    expect(trashResponseSchema.parse(response.body).tasks).toMatchObject([
      { deletedBy: null },
    ])
  })

  test.each([OWNER, ADMIN, MEMBER])('is open to a %s', async (role) => {
    const { users, trash } = seedTrash()

    trash()

    const response = await read(users[role].id)

    expect(response.status).toBe(200)
    expect(trashResponseSchema.parse(response.body).tasks).toHaveLength(1)
  })

  test('is open to a guest of the project, and only to them', async () => {
    const { users, project, trash } = seedTrash()

    trash()

    const other = addProject(project.workspaceId, 'OTH')

    addProjectGuest(project, users[GUEST].id)

    const own = await read(users[GUEST].id)

    const foreign = await read(
      users[GUEST].id,
      API_ROUTES.workspace().project(other.key).trash(),
    )

    expect(own.status).toBe(200)
    expect(trashResponseSchema.parse(own.body).tasks).toHaveLength(1)
    expect(foreign.status).toBe(404)
  })

  test('answers 404 to a guest who is not added to the project', async () => {
    const { users, trash } = seedTrash()

    trash()

    const response = await read(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { trash } = seedTrash()

    trash()

    const response = await read(addUser('Stan').id)

    expect(response.status).toBe(404)
  })

  test('does not show the trash of another project or workspace', async () => {
    const { users, trash } = seedTrash()

    trash()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await read(
      users[OWNER].id,
      API_ROUTES.workspace('other').project().trash(),
    )

    expect(response.status).toBe(200)
    expect(trashResponseSchema.parse(response.body)).toMatchObject({
      tasks: [],
      total: 0,
    })
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedTrash()

    const response = await read(
      users[OWNER].id,
      API_ROUTES.workspace().project('NOPE').trash(),
    )

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedTrash()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().trash(),
    )

    expect(response.status).toBe(401)
  })
})
