import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { tasksResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import {
  addTask,
  addTaskAttachment,
  seedTaskProject,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function list(userId: string, path = API_ROUTES.workspace().project().tasks()) {
  return api.as(userId).get(path)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks', () => {
  test.each([OWNER, ADMIN, MEMBER])('lists the tasks to a %s', async (role) => {
    const { users, project, statuses } = seedTaskProject()

    const [backlog, started] = statuses

    const first = addTask(project, backlog?.id ?? '', users[OWNER].id, {
      title: 'Plan the launch',
      description: '# Steps',
      assigneeId: users[MEMBER].id,
      dueDate: new Date('2026-12-31'),
      estimateMinutes: 90,
      priority: 'high',
    })

    const second = addTask(project, started?.id ?? '', users[ADMIN].id)

    const response = await list(users[role].id)

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(tasks).toEqual([
      {
        id: first.id,
        number: 1,
        key: 'WEB-1',
        title: 'Plan the launch',
        description: '# Steps',
        statusId: backlog?.id,
        assigneeId: users[MEMBER].id,
        creatorId: users[OWNER].id,
        dueDate: '2026-12-31',
        estimateMinutes: 90,
        spentMinutes: 0,
        spentWithSubtasksMinutes: 0,
        priority: 'high',
        points: null,
        sprintId: null,
        parentId: null,
        parentKey: null,
        subtaskProgress: { done: 0, total: 0 },
        isBlocked: false,
        attachmentCount: 0,
        isSaved: false,
        isWatching: false,
        watcherCount: 0,
        labelIds: [],
        closedAt: null,
        createdAt: first.createdAt.toISOString(),
        updatedAt: first.updatedAt.toISOString(),
      },
      expect.objectContaining({ id: second.id, number: 2, key: 'WEB-2' }),
    ])
  })

  test('marks the tasks the caller watches and counts the people who watch each', async () => {
    const { users, project, statuses } = seedTaskProject()

    const statusId = statuses[0]?.id ?? ''

    const watched = addTask(project, statusId, users[OWNER].id)

    const other = addTask(project, statusId, users[OWNER].id)

    const watchers = [
      [watched.id, users[MEMBER].id, null],
      [watched.id, users[ADMIN].id, null],
      [watched.id, users[GUEST].id, new Date()],
      [other.id, users[ADMIN].id, null],
    ] as const

    for (const [taskId, userId, unwatchedAt] of watchers) {
      db.taskWatchers.push({ taskId, userId, unwatchedAt, createdAt: new Date() })
    }

    const response = await list(users[MEMBER].id)

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(
      tasks.map(({ id, isWatching, watcherCount }) => [
        id,
        isWatching,
        watcherCount,
      ]),
    ).toEqual([
      [watched.id, true, 2],
      [other.id, false, 1],
    ])
  })

  test('counts the attachments of each task', async () => {
    const { users, project, statuses } = seedTaskProject()

    const statusId = statuses[0]?.id ?? ''

    const filled = addTask(project, statusId, users[OWNER].id)

    const empty = addTask(project, statusId, users[OWNER].id)

    addTaskAttachment(filled.id, users[OWNER].id)
    addTaskAttachment(filled.id, users[MEMBER].id)

    const response = await list(users[MEMBER].id)

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ id, attachmentCount }) => [id, attachmentCount])).toEqual([
      [filled.id, 2],
      [empty.id, 0],
    ])
  })

  test('never sends the rank', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await list(users[OWNER].id)

    expect(response.body).not.toHaveProperty('tasks.0.rank')
    expect(response.body).not.toHaveProperty('tasks.0.projectId')
  })

  test('lists the tasks by rank, not by number', async () => {
    const { users, project, statuses } = seedTaskProject()

    const statusId = statuses[0]?.id ?? ''

    addTask(project, statusId, users[OWNER].id, { rank: 'V' })
    addTask(project, statusId, users[OWNER].id, { rank: 'H' })

    const response = await list(users[OWNER].id)

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ number }) => number)).toEqual([2, 1])
  })

  test('answers an empty list for a project without tasks', async () => {
    const { users } = seedTaskProject()

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ tasks: [], total: 0 })
  })

  test('counts the subtasks of a parent and those that are done', async () => {
    const { users, project, statuses } = seedTaskProject()

    const [backlog, , , done, canceled] = statuses

    const parent = addTask(project, backlog?.id ?? '', users[OWNER].id)

    for (const status of [done, done, backlog, canceled]) {
      addTask(project, status?.id ?? '', users[OWNER].id, { parentId: parent.id })
    }

    addTask(project, done?.id ?? '', users[OWNER].id)

    const response = await list(users[OWNER].id)

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ subtaskProgress }) => subtaskProgress)).toEqual([
      { done: 2, total: 4 },
      { done: 0, total: 0 },
      { done: 0, total: 0 },
      { done: 0, total: 0 },
      { done: 0, total: 0 },
      { done: 0, total: 0 },
    ])
    expect(tasks.map(({ parentId }) => parentId)).toEqual([
      null,
      parent.id,
      parent.id,
      parent.id,
      parent.id,
      null,
    ])
  })

  test('answers the key of the parent of a subtask, even from another page', async () => {
    const { users, project, statuses } = seedTaskProject()

    const statusId = statuses[0]?.id ?? ''

    const parent = addTask(project, statusId, users[OWNER].id)

    addTask(project, statusId, users[OWNER].id, { parentId: parent.id })

    const response = await list(
      users[OWNER].id,
      `${API_ROUTES.workspace().project().tasks()}?page=2&pageSize=1`,
    )

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks).toEqual([
      expect.objectContaining({
        key: 'WEB-2',
        parentId: parent.id,
        parentKey: 'WEB-1',
      }),
    ])
  })

  test('lists only the tasks of this project', async () => {
    const { teamId, users, project, statuses } = seedTaskProject()

    const other = addProject(teamId, 'OTH')

    const [otherStatus] = addStatuses(other.id, ['backlog', 'done'])

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)
    addTask(other, otherStatus?.id ?? '', users[OWNER].id, { title: 'Elsewhere' })

    const response = await list(users[OWNER].id)

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ title }) => title)).toEqual(['Task 1'])
  })

  test('lists the tasks of an archived project', async () => {
    const { teamId, users } = seedTaskProject()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archivedProject.id, ['backlog', 'done'])

    addTask(archivedProject, status?.id ?? '', users[OWNER].id)

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project('OLD').tasks(),
    )

    expect(response.status).toBe(200)
    expect(tasksResponseSchema.parse(response.body).tasks).toHaveLength(1)
  })

  test('lists the tasks to a guest added to the project', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)
    addProjectGuest(project, users[GUEST].id)

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(200)
    expect(tasksResponseSchema.parse(response.body).tasks).toHaveLength(1)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { project, statuses, users } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await list(addUser('Stan').id)

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedTaskProject()

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project('NOPE').tasks(),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace, even for its owner', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace('other').project().tasks(),
    )

    expect(response.status).toBe(404)
  })

  test('answers 400 for a key that is not 2 to 5 capital letters', async () => {
    const { users } = seedTaskProject()

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project('web').tasks(),
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().tasks(),
    )

    expect(response.status).toBe(401)
  })
})
