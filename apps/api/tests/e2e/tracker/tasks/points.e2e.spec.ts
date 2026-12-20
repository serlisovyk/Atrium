import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seed() {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[0]?.id ?? '',
    seeded.users[OWNER].id,
  )

  return { ...seeded, task }
}

function update(userId: string, body: object, number = 1) {
  return sendAs(
    server,
    jwtService,
    'patch',
    userId,
    tasksPath(PROJECT_KEY, TEAM_SLUG, `/${number}`),
    body,
  )
}

function create(userId: string, body: object) {
  return sendAs(server, jwtService, 'post', userId, tasksPath(), body)
}

function codeOf(response: request.Response) {
  return errorResponseSchema.parse(response.body).error.code
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the points of a task', () => {
  test('a task has no points until they are set, in every answer', async () => {
    const { users } = seed()

    const open = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )
    const list = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(),
    )

    expect(taskResponseSchema.parse(open.body).task.points).toBeNull()
    expect(tasksResponseSchema.parse(list.body).tasks[0]?.points).toBeNull()
  })

  test.each([1, 2, 3, 5, 8, 13])('creates a task with %i points', async (points) => {
    const { users } = seed()

    const response = await create(users[MEMBER].id, { title: 'Estimated', points })

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.points).toBe(points)
  })

  test.each([0, 4, 14, -1, 2.5, '5'])('rejects %j points', async (points) => {
    const { users } = seed()

    const created = await create(users[OWNER].id, { title: 'Bad', points })
    const changed = await update(users[OWNER].id, { points })

    expect(created.status).toBe(400)
    expect(changed.status).toBe(400)
    expect(codeOf(changed)).toBe('VALIDATION_FAILED')
  })

  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s set and clear the points',
    async (role) => {
      const { users, task } = seed()

      const set = await update(users[role].id, { points: 8 })

      expect(set.status).toBe(200)
      expect(taskResponseSchema.parse(set.body).task.points).toBe(8)
      expect(db.tasks.find(({ id }) => id === task.id)?.points).toBe(8)

      const cleared = await update(users[role].id, { points: null })

      expect(taskResponseSchema.parse(cleared.body).task.points).toBeNull()
    },
  )

  test('writes one points_changed event with the old and the new value', async () => {
    const { users, task } = seed()

    await update(users[OWNER].id, { points: 3 })
    await update(users[OWNER].id, { points: 5 })
    await update(users[OWNER].id, { points: null })

    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'points_changed',
        actorId: users[OWNER].id,
        before: { points: null },
        after: { points: 3 },
      },
      {
        type: 'points_changed',
        actorId: users[OWNER].id,
        before: { points: 3 },
        after: { points: 5 },
      },
      {
        type: 'points_changed',
        actorId: users[OWNER].id,
        before: { points: 5 },
        after: { points: null },
      },
    ])
  })

  test('writes no event when the points stay the same', async () => {
    const { users, task } = seed()

    await update(users[OWNER].id, { points: 3 })
    await update(users[OWNER].id, { points: 3 })

    expect(taskEventsOf(task.id)).toHaveLength(1)
  })

  test('does not let a guest change the points', async () => {
    const { users, project, task } = seed()

    addProjectGuest(project, users[GUEST].id)

    const response = await update(users[GUEST].id, { points: 5 })

    expect(response.status).toBe(403)
    expect(db.tasks.find(({ id }) => id === task.id)?.points).toBeNull()
  })
})

describe('the points of a subtask', () => {
  function seedWithSubtask(subtaskChanges = {}) {
    const seeded = seed()

    const subtask = addTask(
      seeded.project,
      seeded.statuses[0]?.id ?? '',
      seeded.users[OWNER].id,
      { parentId: seeded.task.id, ...subtaskChanges },
    )

    return { ...seeded, subtask }
  }

  test('refuses points for a new subtask with 422', async () => {
    const { users, task } = seed()

    const response = await create(users[OWNER].id, {
      title: 'Part',
      parentId: task.id,
      points: 3,
    })

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('NOT_FOR_SUBTASK')
  })

  test('creates a subtask without points or with null', async () => {
    const { users, task } = seed()

    const response = await create(users[OWNER].id, {
      title: 'Part',
      parentId: task.id,
      points: null,
    })

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.points).toBeNull()
  })

  test('refuses points for an existing subtask with 422 and keeps it unchanged', async () => {
    const { users, subtask } = seedWithSubtask()

    const response = await update(users[OWNER].id, { points: 2 }, subtask.number)

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('NOT_FOR_SUBTASK')
    expect(db.tasks.find(({ id }) => id === subtask.id)?.points).toBeNull()
  })

  test('accepts null points for a subtask', async () => {
    const { users, subtask } = seedWithSubtask()

    const response = await update(users[OWNER].id, { points: null }, subtask.number)

    expect(response.status).toBe(200)
  })

  test('refuses points in the request that makes a task a subtask', async () => {
    const { users, project, statuses, task } = seed()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await update(
      users[OWNER].id,
      { parentId: task.id, points: 5 },
      other.number,
    )

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('NOT_FOR_SUBTASK')
  })

  test('takes the points off a task that becomes a subtask and records it', async () => {
    const { users, project, statuses, task } = seed()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      points: 8,
    })

    const response = await update(
      users[OWNER].id,
      { parentId: task.id },
      other.number,
    )

    expect(taskResponseSchema.parse(response.body).task.points).toBeNull()
    expect(taskEventsOf(other.id).map(({ type }) => type)).toEqual([
      'parent_changed',
      'points_changed',
    ])
  })
})

describe('isolation', () => {
  test('answers 404 to a user of another workspace', async () => {
    const { project } = seed()

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    addProject(other.id, PROJECT_KEY)
    join(stranger.id, other.id, OWNER)

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      stranger.id,
      tasksPath(project.key, TEAM_SLUG, '/1'),
      { points: 3 },
    )

    expect(response.status).toBe(404)
  })
})
