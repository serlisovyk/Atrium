import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { trashResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { resetFakePrisma } from '../../../../support/fake-prisma'
import { sendAs } from '../../../../support/requests'
import {
  addProject,
  addProjectGuest,
  addUser,
  addWorkspace,
  join,
} from '../../../../support/seed'
import { seedTrash, trashPath } from '../../../../support/tasks'
import { createTestApp } from '../../../../support/test-app'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function read(userId: string, path = trashPath()) {
  return sendAs(server, jwtService, 'get', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/trash', () => {
  test('lists the deleted tasks, the newest deletion first, with who deleted them', async () => {
    const { users, trash, live } = seedTrash()

    live()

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
        deletedBy: { id: users[ADMIN].id, name: users[ADMIN].name },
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
        deletedBy: { id: users[OWNER].id, name: users[OWNER].name },
        subtaskCount: 0,
        parentKey: null,
        creatorId: users[OWNER].id,
      },
    ])
  })

  test('is an empty list when nothing was deleted', async () => {
    const { users, live } = seedTrash()

    live()

    const response = await read(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ tasks: [] })
  })

  test('counts the subtasks that went with a task and does not list them', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    trash({ parentId: parent.id })
    trash({ parentId: parent.id })

    const response = await read(users[OWNER].id)

    expect(trashResponseSchema.parse(response.body).tasks).toMatchObject([
      { id: parent.id, subtaskCount: 2 },
    ])
  })

  test('lists a subtask deleted on its own, and leaves it out of the count of its parent', async () => {
    const { users, trash, live } = seedTrash()

    const parent = trash()

    const alone = live()

    const earlier = trash({
      parentId: alone.id,
      deletedAt: new Date('2026-12-01T00:00:00.000Z'),
    })

    trash({ parentId: parent.id })

    const response = await read(users[OWNER].id)

    expect(trashResponseSchema.parse(response.body).tasks).toMatchObject([
      { id: parent.id, subtaskCount: 1 },
      { id: earlier.id, subtaskCount: 0, parentKey: `WEB-${alone.number}` },
    ])
  })

  test('counts only the subtasks of the same deletion', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    trash({ parentId: parent.id })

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

    const foreign = await read(users[GUEST].id, trashPath('', other.key))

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

    addProject(otherId, 'WEB')

    const response = await read(users[OWNER].id, trashPath('', 'WEB', 'other'))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ tasks: [] })
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedTrash()

    const response = await read(users[OWNER].id, trashPath('', 'NOPE'))

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedTrash()

    const response = await request(server).get(trashPath())

    expect(response.status).toBe(401)
  })
})
