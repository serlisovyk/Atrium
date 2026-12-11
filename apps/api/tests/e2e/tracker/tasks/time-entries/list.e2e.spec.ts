import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  timeEntriesResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { db, resetFakePrisma } from '../../../../support/fake-prisma'
import { sendAs } from '../../../../support/requests'
import {
  addProjectGuest,
  addTask,
  addTimeEntry,
  addUser,
} from '../../../../support/seed'
import { seedCommentedTask, timeEntriesPath } from '../../../../support/tasks'
import { createTestApp } from '../../../../support/test-app'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MINUTE_MS = 60_000

let app: INestApplication
let jwtService: JwtService
let server: App

function list(userId: string, path = timeEntriesPath()) {
  return sendAs(server, jwtService, 'get', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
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
        author: { id: users[MEMBER].id, name: 'Mia' },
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
    expect(response.body).toEqual({ entries: [] })
  })

  test('puts the newest day first, then the newest record', async () => {
    const { users, task } = seedCommentedTask()

    const created = Date.UTC(2026, 11, 11, 10)

    const oldDay = addTimeEntry(task.id, users[MEMBER].id, {
      date: new Date('2026-12-09'),
      createdAt: new Date(created + 5 * MINUTE_MS),
    })

    const earlier = addTimeEntry(task.id, users[MEMBER].id, {
      date: new Date('2026-12-11'),
      createdAt: new Date(created),
    })

    const later = addTimeEntry(task.id, users[MEMBER].id, {
      date: new Date('2026-12-11'),
      createdAt: new Date(created + MINUTE_MS),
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
    ).toEqual({ id: users[MEMBER].id, name: 'Mia' })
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
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
  })

  test('answers 404 for a task that does not exist and for another workspace', async () => {
    const { users } = seedCommentedTask()

    const missing = await list(users[OWNER].id, timeEntriesPath(99))
    const foreign = await list(
      users[OWNER].id,
      timeEntriesPath(1, '', 'WEB', 'other'),
    )

    expect([missing.status, foreign.status]).toEqual([404, 404])
  })

  test('answers 401 without a token', async () => {
    seedCommentedTask()

    const response = await request(server).get(timeEntriesPath())

    expect(response.status).toBe(401)
  })
})
