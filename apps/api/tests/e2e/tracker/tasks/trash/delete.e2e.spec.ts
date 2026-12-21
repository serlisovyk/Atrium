import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import {
  addComment,
  addTask,
  seedTrash,
  TRASHED_AT,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function remove(userId: string, path = API_ROUTES.workspace().project().trash(1)) {
  return api.as(userId).delete(path)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/trash/:number', () => {
  test.each([OWNER, ADMIN])(
    'lets a %s delete a task for good, with its subtasks and its history',
    async (role) => {
      const { users, trash, addLiveTask } = seedTrash()

      const task = trash()

      const child = trash({ parentId: task.id })

      const kept = addLiveTask()

      addComment(task.id, users[OWNER].id)

      const response = await remove(
        users[role].id,
        API_ROUTES.workspace().project().trash(task.number),
      )

      expect(response.status).toBe(204)
      expect(response.body).toEqual({})
      expect(db.tasks.map(({ id }) => id)).toEqual([kept.id])
      expect(db.tasks.map(({ id }) => id)).not.toContain(child.id)
      expect(db.taskComments).toHaveLength(0)
    },
  )

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users, project, trash } = seedTrash()

    const task = trash({ creatorId: users[MEMBER].id })

    addProjectGuest(project, users[GUEST].id)

    const response = await remove(
      users[role].id,
      API_ROUTES.workspace().project().trash(task.number),
    )

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 404 for a task that is not in the trash, and keeps it', async () => {
    const { users, addLiveTask } = seedTrash()

    const task = addLiveTask()

    const response = await remove(
      users[OWNER].id,
      API_ROUTES.workspace().project().trash(task.number),
    )

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 404 for a number the project does not have', async () => {
    const { users } = seedTrash()

    const response = await remove(
      users[OWNER].id,
      API_ROUTES.workspace().project().trash(9),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { trash } = seedTrash()

    trash()

    const response = await remove(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 404 for a project of another workspace, even for its owner', async () => {
    const { users, trash } = seedTrash()

    trash()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await remove(
      users[OWNER].id,
      API_ROUTES.workspace('other').project().trash(1),
    )

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 409 PROJECT_ARCHIVED, and deletes nothing', async () => {
    const { teamId, users } = seedTrash()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archivedProject.id, ['backlog'])

    addTask(archivedProject, status?.id ?? '', users[OWNER].id, {
      deletedAt: TRASHED_AT,
    })

    const response = await remove(
      users[OWNER].id,
      API_ROUTES.workspace().project('OLD').trash(1),
    )

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 400 for a number that is not a positive integer', async () => {
    const { users } = seedTrash()

    const response = await remove(
      users[OWNER].id,
      API_ROUTES.workspace().project().trash(0),
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { trash } = seedTrash()

    trash()

    const response = await api.anonymous.delete(
      API_ROUTES.workspace().project().trash(1),
    )

    expect(response.status).toBe(401)
    expect(db.tasks).toHaveLength(1)
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key/trash', () => {
  test.each([OWNER, ADMIN])(
    'lets a %s empty the trash of the project, and only the trash',
    async (role) => {
      const { teamId, users, trash, addLiveTask } = seedTrash()

      trash()
      trash()

      const kept = addLiveTask()

      const elsewhere = addProject(teamId, 'OTH')

      const [status] = addStatuses(elsewhere.id, ['backlog'])

      const foreign = addTask(elsewhere, status?.id ?? '', users[OWNER].id, {
        deletedAt: TRASHED_AT,
      })

      const response = await remove(
        users[role].id,
        API_ROUTES.workspace().project().trash(),
      )

      expect(response.status).toBe(204)
      expect(db.tasks.map(({ id }) => id)).toEqual([kept.id, foreign.id])
    },
  )

  test('is not an error when the trash is empty', async () => {
    const { users, addLiveTask } = seedTrash()

    addLiveTask()

    const response = await remove(
      users[OWNER].id,
      API_ROUTES.workspace().project().trash(),
    )

    expect(response.status).toBe(204)
    expect(db.tasks).toHaveLength(1)
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users, project, trash } = seedTrash()

    trash()

    addProjectGuest(project, users[GUEST].id)

    const response = await remove(
      users[role].id,
      API_ROUTES.workspace().project().trash(),
    )

    expect(response.status).toBe(403)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 404 to someone outside the workspace, and for an unknown project', async () => {
    const { users, trash } = seedTrash()

    trash()

    const stranger = await remove(
      addUser('Stan').id,
      API_ROUTES.workspace().project().trash(),
    )

    const unknown = await remove(
      users[OWNER].id,
      API_ROUTES.workspace().project('NOPE').trash(),
    )

    expect(stranger.status).toBe(404)
    expect(unknown.status).toBe(404)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 409 PROJECT_ARCHIVED, and deletes nothing', async () => {
    const { teamId, users } = seedTrash()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archivedProject.id, ['backlog'])

    addTask(archivedProject, status?.id ?? '', users[OWNER].id, {
      deletedAt: TRASHED_AT,
    })

    const response = await remove(
      users[OWNER].id,
      API_ROUTES.workspace().project('OLD').trash(),
    )

    expect(response.status).toBe(409)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 401 without a token', async () => {
    const { trash } = seedTrash()

    trash()

    const response = await api.anonymous.delete(
      API_ROUTES.workspace().project().trash(),
    )

    expect(response.status).toBe(401)
    expect(db.tasks).toHaveLength(1)
  })
})
