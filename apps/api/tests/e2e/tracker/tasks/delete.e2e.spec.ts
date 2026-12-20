import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import {
  addTask,
  seedTaskProject,
  taskEventsOf,
  trashedIds,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function remove(userId: string, path = tasksPath(PROJECT_KEY, TEAM_SLUG, '/1')) {
  return sendAs(server, jwtService, 'delete', userId, path)
}

function seedTask(creator: typeof OWNER | typeof ADMIN | typeof MEMBER = OWNER) {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[0]?.id ?? '',
    seeded.users[creator].id,
  )

  return { ...seeded, task }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number', () => {
  test.each([OWNER, ADMIN])(
    'lets a %s delete a task of someone else',
    async (role) => {
      const { users } = seedTask(MEMBER)

      const response = await remove(users[role].id)

      expect(response.status).toBe(204)
      expect(response.body).toEqual({})
      expect(db.tasks).toHaveLength(1)
      expect(db.tasks[0]).toMatchObject({ deletedById: users[role].id })
      expect(db.tasks[0]?.deletedAt).toBeInstanceOf(Date)
    },
  )

  test('lets a member delete a task they created', async () => {
    const { users } = seedTask(MEMBER)

    const response = await remove(users[MEMBER].id)

    expect(response.status).toBe(204)
    expect(trashedIds()).toEqual([db.tasks[0]?.id])
  })

  test.each([OWNER, ADMIN])(
    'answers 403 to a member who deletes a task created by the %s',
    async (creator) => {
      const { users } = seedTask(creator)

      const response = await remove(users[MEMBER].id)

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
      expect(trashedIds()).toEqual([])
    },
  )

  test('answers 403 to a guest, even for a task assigned to them', async () => {
    const { users, project, task } = seedTask(MEMBER)

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await remove(users[GUEST].id)

    expect(response.status).toBe(403)
    expect(trashedIds()).toEqual([])
  })

  test('marks the subtasks with the time of their parent, and only them', async () => {
    const { users, project, statuses, task } = seedTask()

    const statusId = statuses[0]?.id ?? ''

    addTask(project, statusId, users[OWNER].id, { parentId: task.id })
    addTask(project, statusId, users[OWNER].id, { parentId: task.id })
    const lone = addTask(project, statusId, users[OWNER].id)

    const earlier = addTask(project, statusId, users[OWNER].id, {
      parentId: task.id,
      deletedAt: new Date('2026-12-01T00:00:00.000Z'),
    })

    const response = await remove(users[OWNER].id)

    expect(response.status).toBe(204)
    expect(db.tasks).toHaveLength(5)
    expect(lone.deletedAt).toBeNull()
    expect(earlier.deletedAt).toEqual(new Date('2026-12-01T00:00:00.000Z'))

    const group = db.tasks.filter(({ id }) => id !== lone.id && id !== earlier.id)

    expect(group).toHaveLength(3)
    expect(group[0]?.deletedAt).toBeInstanceOf(Date)
    expect(new Set(group.map(({ deletedAt }) => deletedAt?.getTime())).size).toBe(1)
    expect(group.map(({ deletedWithParent }) => deletedWithParent)).toEqual([
      false,
      true,
      true,
    ])
    expect(earlier.deletedWithParent).toBe(false)
  })

  test('keeps the history of the task and adds a deleted event', async () => {
    const { users, task } = seedTask()

    await remove(users[OWNER].id)

    expect(taskEventsOf(task.id)).toEqual([
      { type: 'deleted', actorId: users[OWNER].id, before: null, after: null },
    ])
  })

  test('deletes a subtask and leaves its parent with a smaller progress', async () => {
    const { users, project, statuses, task } = seedTask()

    const subtask = addTask(project, statuses[3]?.id ?? '', users[OWNER].id, {
      parentId: task.id,
    })

    await remove(
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${subtask.number}`),
    )

    const response = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )

    expect(taskResponseSchema.parse(response.body).task.subtaskProgress).toEqual({
      done: 0,
      total: 0,
    })
  })

  test('does not reuse the number of a deleted task', async () => {
    const { users } = seedTaskProject()

    const create = () =>
      sendAs(server, jwtService, 'post', users[OWNER].id, tasksPath(), {
        title: 'A task',
      })

    await create()
    await create()
    await remove(users[OWNER].id, tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'))
    const response = await create()

    expect(taskResponseSchema.parse(response.body).task.key).toBe('WEB-3')
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedTask()

    const response = await remove(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(trashedIds()).toEqual([])
  })

  test('answers 404 for a number the project does not have', async () => {
    const { users } = seedTask()

    const response = await remove(
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'),
    )

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 404 for a task of another project with the same number', async () => {
    const { teamId, users } = seedTask()

    addProject(teamId, 'OTH')

    const response = await remove(users[OWNER].id, tasksPath('OTH', TEAM_SLUG, '/1'))

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 404 for a task of a project in another workspace, even for its owner', async () => {
    const { users } = seedTask()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await remove(
      users[OWNER].id,
      tasksPath(PROJECT_KEY, 'other', '/1'),
    )

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(1)
  })

  test('answers 409 PROJECT_ARCHIVED, and deletes nothing', async () => {
    const { teamId, users } = seedTask()

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archived.id, ['backlog', 'done'])

    addTask(archived, status?.id ?? '', users[OWNER].id)

    const response = await remove(users[OWNER].id, tasksPath('OLD', TEAM_SLUG, '/1'))

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(trashedIds()).toEqual([])
  })

  test('answers 400 for a number that is not a positive integer', async () => {
    const { users } = seedTask()

    const response = await remove(
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/0'),
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTask()

    const response = await request(server).delete(
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )

    expect(response.status).toBe(401)
    expect(trashedIds()).toEqual([])
  })
})
