import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  errorResponseSchema,
  taskDetailResponseSchema,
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
  addTaskLink,
  seedTrash,
  taskEventsOf,
  TRASHED_AT,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function restore(userId: string, number = 1, path?: string) {
  return sendAs(
    server,
    jwtService,
    'post',
    userId,
    path ?? tasksPath(PROJECT_KEY, TEAM_SLUG, `/${number}/restore`),
  )
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/restore', () => {
  test('brings the task back to the same status and the same rank, and answers it', async () => {
    const { users, trash } = seedTrash()

    const task = trash()

    const { statusId, rank } = task

    const response = await restore(users[OWNER].id, task.number)

    expect(response.status).toBe(200)
    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      id: task.id,
      statusId,
    })
    expect(task).toMatchObject({ rank, deletedAt: null, deletedById: null })
  })

  test('puts the task back where it stood on the board', async () => {
    const { users, trash, live } = seedTrash()

    const first = live()

    const middle = trash()

    const last = live()

    await restore(users[OWNER].id, middle.number)

    const board = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      '/api/v1/workspaces/team/projects/WEB/board',
    )

    expect(boardResponseSchema.parse(board.body).tasks.map(({ id }) => id)).toEqual([
      first.id,
      middle.id,
      last.id,
    ])
  })

  test('restores the subtasks of the same deletion and leaves the one deleted earlier', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    const first = trash({ parentId: parent.id, deletedWithParent: true })

    const second = trash({ parentId: parent.id, deletedWithParent: true })

    const earlier = trash({
      parentId: parent.id,
      deletedAt: new Date('2026-12-01T00:00:00.000Z'),
    })

    const response = await restore(users[OWNER].id, parent.number)

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.subtaskProgress.total).toBe(2)
    expect([parent, first, second].map(({ deletedAt }) => deletedAt)).toEqual([
      null,
      null,
      null,
    ])
    expect(
      [first, second].map(({ deletedWithParent }) => deletedWithParent),
    ).toEqual([false, false])
    expect(earlier.deletedAt).toEqual(new Date('2026-12-01T00:00:00.000Z'))
  })

  test('adds a restored event to the history of the task only', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    const child = trash({ parentId: parent.id })

    await restore(users[ADMIN].id, parent.number)

    expect(taskEventsOf(parent.id)).toEqual([
      { type: 'restored', actorId: users[ADMIN].id, before: null, after: null },
    ])
    expect(taskEventsOf(child.id)).toEqual([])
  })

  test('brings back the links of the task', async () => {
    const { users, trash, live } = seedTrash()

    const blocker = trash()

    const blocked = live()

    addTaskLink(blocker.id, blocked.id, 'blocks', users[OWNER].id)

    await restore(users[OWNER].id, blocker.number)

    const response = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${blocked.number}`),
    )

    const { task, links } = taskDetailResponseSchema.parse(response.body)

    expect(links.blockedBy).toHaveLength(1)
    expect(task.isBlocked).toBe(true)
  })

  test('brings a subtask back into the progress of its parent', async () => {
    const { users, trash, live } = seedTrash()

    const parent = live()

    const child = trash({ parentId: parent.id })

    const response = await restore(users[OWNER].id, child.number)

    expect(response.status).toBe(200)
    expect(child.deletedAt).toBeNull()

    const opened = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${parent.number}`),
    )

    expect(taskDetailResponseSchema.parse(opened.body).task.subtaskProgress).toEqual(
      { done: 0, total: 1 },
    )
  })

  test('answers 409 PARENT_IN_TRASH for a subtask whose parent is in the trash', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    const child = trash({ parentId: parent.id })

    const response = await restore(users[OWNER].id, child.number)

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PARENT_IN_TRASH',
    )
    expect(child.deletedAt).toEqual(TRASHED_AT)
  })

  test('lets a member restore a task they created, and an owner and an admin any', async () => {
    const { users, trash } = seedTrash()

    const own = trash({ creatorId: users[MEMBER].id })

    const foreign = trash()

    const byMember = await restore(users[MEMBER].id, own.number)

    const byAdmin = await restore(users[ADMIN].id, foreign.number)

    expect(byMember.status).toBe(200)
    expect(byAdmin.status).toBe(200)
  })

  test('answers 403 to a member for a task of someone else, and to a guest', async () => {
    const { users, project, trash } = seedTrash()

    const task = trash()

    addProjectGuest(project, users[GUEST].id)

    const byMember = await restore(users[MEMBER].id, task.number)

    const byGuest = await restore(users[GUEST].id, task.number)

    expect(byMember.status).toBe(403)
    expect(byGuest.status).toBe(403)
    expect(errorResponseSchema.parse(byMember.body).error.code).toBe('FORBIDDEN')
    expect(task.deletedAt).toEqual(TRASHED_AT)
  })

  test('answers 404 for a task that is not in the trash, and for a number the project does not have', async () => {
    const { users, live } = seedTrash()

    const task = live()

    const active = await restore(users[OWNER].id, task.number)

    const unknown = await restore(users[OWNER].id, 99)

    expect(active.status).toBe(404)
    expect(unknown.status).toBe(404)
    expect(taskEventsOf(task.id)).toEqual([])
  })

  test('answers 404 to a guest who is not added to the project, and to someone outside the workspace', async () => {
    const { users, trash } = seedTrash()

    const task = trash()

    const guest = await restore(users[GUEST].id, task.number)

    const stranger = await restore(addUser('Stan').id, task.number)

    expect(guest.status).toBe(404)
    expect(stranger.status).toBe(404)
    expect(task.deletedAt).toEqual(TRASHED_AT)
  })

  test('answers 404 for a task of another project with the same number', async () => {
    const { teamId, users, trash } = seedTrash()

    trash()

    addProject(teamId, 'OTH')

    const response = await restore(
      users[OWNER].id,
      1,
      tasksPath('OTH', TEAM_SLUG, '/1/restore'),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace, even for its owner', async () => {
    const { users, trash } = seedTrash()

    const task = trash()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await restore(
      users[OWNER].id,
      task.number,
      tasksPath(PROJECT_KEY, 'other', `/${task.number}/restore`),
    )

    expect(response.status).toBe(404)
    expect(task.deletedAt).toEqual(TRASHED_AT)
  })

  test('answers 409 PROJECT_ARCHIVED, and restores nothing', async () => {
    const { teamId, users } = seedTrash()

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archived.id, ['backlog'])

    const task = addTask(archived, status?.id ?? '', users[OWNER].id, {
      deletedAt: TRASHED_AT,
    })

    const response = await restore(
      users[OWNER].id,
      task.number,
      tasksPath('OLD', TEAM_SLUG, `/${task.number}/restore`),
    )

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.tasks.every(({ deletedAt }) => deletedAt !== null)).toBe(true)
  })

  test('answers 400 for a number that is not a positive integer', async () => {
    const { users } = seedTrash()

    const response = await restore(users[OWNER].id, 0)

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTrash()

    const response = await request(server).post(
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1/restore'),
    )

    expect(response.status).toBe(401)
  })
})
