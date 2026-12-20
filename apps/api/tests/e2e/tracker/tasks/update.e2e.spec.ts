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
import { UNKNOWN_ID, PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const CLOSED_AT = new Date('2026-12-09T09:00:00.000Z')

let app: INestApplication
let jwtService: JwtService
let server: App

function update(
  userId: string,
  body: object,
  path = tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
) {
  return sendAs(server, jwtService, 'patch', userId, path, body)
}

function seedTask(changes = {}) {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[0]?.id ?? '',
    seeded.users[OWNER].id,
    changes,
  )

  return { ...seeded, task }
}

function codeOf(response: request.Response) {
  return errorResponseSchema.parse(response.body).error.code
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets a %s change every field', async (role) => {
    const { users, statuses, task } = seedTask()

    const response = await update(users[role].id, {
      title: '  New title  ',
      description: 'New text',
      statusId: statuses[2]?.id,
      assigneeId: users[ADMIN].id,
      dueDate: '2027-01-15',
      estimateMinutes: 2400,
      priority: 'urgent',
    })

    const { task: updated } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(updated).toMatchObject({
      id: task.id,
      number: 1,
      title: 'New title',
      description: 'New text',
      statusId: statuses[2]?.id,
      assigneeId: users[ADMIN].id,
      creatorId: users[OWNER].id,
      dueDate: '2027-01-15',
      estimateMinutes: 2400,
      priority: 'urgent',
      closedAt: null,
    })
  })

  test('changes only what the body names', async () => {
    const { users, statuses } = seedTask({
      title: 'Keep',
      priority: 'low',
      estimateMinutes: 30,
    })

    const response = await update(users[MEMBER].id, { description: 'Text' })

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      title: 'Keep',
      description: 'Text',
      priority: 'low',
      estimateMinutes: 30,
      statusId: statuses[0]?.id,
    })
  })

  test('clears the assignee, the due date and the estimate with null', async () => {
    const { users } = seedTask({
      dueDate: new Date('2026-12-31'),
      estimateMinutes: 60,
    })

    const response = await update(users[OWNER].id, {
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
    })

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
    })
  })

  test('shows the progress of the subtasks in the answer', async () => {
    const { users, project, statuses, task } = seedTask()

    addTask(project, statuses[3]?.id ?? '', users[OWNER].id, { parentId: task.id })
    addTask(project, statuses[0]?.id ?? '', users[OWNER].id, { parentId: task.id })

    const response = await update(users[OWNER].id, { title: 'Renamed' })

    expect(taskResponseSchema.parse(response.body).task.subtaskProgress).toEqual({
      done: 1,
      total: 2,
    })
  })

  test.each([
    ['done', 3],
    ['canceled', 4],
  ])('sets the closing time when the task goes into %s', async (_label, index) => {
    const { users, statuses } = seedTask()

    const response = await update(users[OWNER].id, { statusId: statuses[index]?.id })

    const { closedAt } = taskResponseSchema.parse(response.body).task

    expect(closedAt).not.toBeNull()
    expect(db.tasks[0]?.closedAt).toBeInstanceOf(Date)
  })

  test('keeps the closing time when a closed task goes from done to canceled', async () => {
    const { users, statuses } = seedTask({ closedAt: CLOSED_AT })

    const response = await update(users[OWNER].id, { statusId: statuses[4]?.id })

    expect(taskResponseSchema.parse(response.body).task.closedAt).toBe(
      CLOSED_AT.toISOString(),
    )
  })

  test('clears the closing time when a closed task goes back to an open status', async () => {
    const { users, statuses } = seedTask({ closedAt: CLOSED_AT })

    const response = await update(users[OWNER].id, { statusId: statuses[2]?.id })

    expect(taskResponseSchema.parse(response.body).task.closedAt).toBeNull()
  })

  test('does not touch the closing time when the status is not in the body', async () => {
    const { users } = seedTask({ closedAt: CLOSED_AT })

    const response = await update(users[OWNER].id, { title: 'Renamed' })

    expect(taskResponseSchema.parse(response.body).task.closedAt).toBe(
      CLOSED_AT.toISOString(),
    )
  })

  test.each([
    ['a status of another project', 'project'],
    ['a status that does not exist', 'unknown'],
  ])('answers 400 for %s', async (_label, where) => {
    const { teamId, users } = seedTask()

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['backlog', 'done'])

    const statusId = where === 'unknown' ? UNKNOWN_ID : foreign?.id

    const response = await update(users[OWNER].id, { statusId })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.details).toEqual({ statusId: 'INVALID' })
    expect(db.tasks[0]?.title).toBe('Task 1')
  })

  test.each([
    ['a guest who was not added to the project', 'guest'],
    ['a user outside the workspace', 'stranger'],
    ['a user that does not exist', 'unknown'],
  ] as const)('answers 422 INVALID_ASSIGNEE for %s', async (_label, kind) => {
    const { users } = seedTask()

    const assigneeIds = {
      guest: users[GUEST].id,
      stranger: addUser('Stan').id,
      unknown: UNKNOWN_ID,
    }

    const response = await update(users[OWNER].id, { assigneeId: assigneeIds[kind] })

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('INVALID_ASSIGNEE')
    expect(db.tasks[0]?.assigneeId).toBeNull()
  })

  test('lets a guest added to the project be the assignee', async () => {
    const { users, project } = seedTask()

    addProjectGuest(project, users[GUEST].id)

    const response = await update(users[OWNER].id, { assigneeId: users[GUEST].id })

    expect(response.status).toBe(200)
  })

  test('makes a task a subtask of another task', async () => {
    const { users, project, statuses, task } = seedTask()

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await update(
      users[MEMBER].id,
      { parentId: task.id },
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${subtask.number}`),
    )

    expect(response.status).toBe(200)
    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      parentId: task.id,
      parentKey: 'WEB-1',
    })
  })

  test('makes a subtask a plain task again with a null parent', async () => {
    const { users, project, statuses, task } = seedTask()

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: task.id,
    })

    const response = await update(
      users[OWNER].id,
      { parentId: null },
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${subtask.number}`),
    )

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      parentId: null,
      parentKey: null,
    })
  })

  test('moves a subtask to another parent', async () => {
    const { users, project, statuses, task } = seedTask()

    const otherParent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: task.id,
    })

    const response = await update(
      users[OWNER].id,
      { parentId: otherParent.id },
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${subtask.number}`),
    )

    expect(taskResponseSchema.parse(response.body).task.parentId).toBe(
      otherParent.id,
    )
  })

  test('answers 422 INVALID_PARENT for a subtask of a subtask', async () => {
    const { users, project, statuses, task } = seedTask()

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: task.id,
    })

    const plain = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await update(
      users[OWNER].id,
      { parentId: subtask.id },
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${plain.number}`),
    )

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('INVALID_PARENT')
    expect(db.tasks.find(({ id }) => id === plain.id)?.parentId).toBeNull()
  })

  test('answers 422 INVALID_PARENT for a task with subtasks becoming a subtask', async () => {
    const { users, project, statuses, task } = seedTask()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id, { parentId: task.id })

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await update(users[OWNER].id, { parentId: other.id })

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('INVALID_PARENT')
    expect(db.tasks[0]?.parentId).toBeNull()
  })

  test('answers 422 INVALID_PARENT for a task that is its own parent', async () => {
    const { users, task } = seedTask()

    const response = await update(users[OWNER].id, { parentId: task.id })

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('INVALID_PARENT')
  })

  test.each([
    ['a task of another project of the workspace', 'project'],
    ['a task of another workspace', 'workspace'],
    ['a task that does not exist', 'unknown'],
  ])('answers 422 INVALID_PARENT for %s as the parent', async (_label, where) => {
    const { teamId, users } = seedTask()

    const { id: otherWorkspaceId } = addWorkspace('other')

    const otherProject = addProject(
      where === 'workspace' ? otherWorkspaceId : teamId,
      'OTH',
    )

    const [otherStatus] = addStatuses(otherProject.id, ['backlog', 'done'])

    const foreign = addTask(otherProject, otherStatus?.id ?? '', users[OWNER].id)

    const parentId = where === 'unknown' ? UNKNOWN_ID : foreign.id

    const response = await update(users[OWNER].id, { parentId })

    expect(response.status).toBe(422)
    expect(codeOf(response)).toBe('INVALID_PARENT')
  })

  test.each([
    ['an empty body', {}],
    ['a blank title', { title: '  ' }],
    ['an estimate that is not a multiple of 15', { estimateMinutes: 20 }],
    ['an unknown priority', { priority: 'normal' }],
    ['a null status', { statusId: null }],
    ['a due date that is not a date', { dueDate: 'tomorrow' }],
  ])('answers 400 for %s', async (_label, body) => {
    const { users } = seedTask()

    const response = await update(users[OWNER].id, body)

    expect(response.status).toBe(400)
    expect(codeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('ignores the fields a client may not send', async () => {
    const { users, task } = seedTask()

    await update(users[OWNER].id, {
      title: 'Renamed',
      number: 9,
      creatorId: users[MEMBER].id,
      rank: 'z',
      closedAt: CLOSED_AT.toISOString(),
    })

    expect(db.tasks[0]).toMatchObject({
      number: 1,
      creatorId: users[OWNER].id,
      rank: task.rank,
      closedAt: null,
    })
  })
})

describe('PATCH a task as a guest', () => {
  test('lets a guest change the status of a task assigned to them', async () => {
    const { users, project, statuses, task } = seedTask()

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await update(users[GUEST].id, { statusId: statuses[3]?.id })

    const { task: updated } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(updated.statusId).toBe(statuses[3]?.id)
    expect(updated.closedAt).not.toBeNull()
  })

  test.each([
    ['the title', { title: 'Renamed' }],
    ['the assignee', { assigneeId: null }],
    ['the priority', { priority: 'low' }],
  ])('answers 403 to a guest who changes %s of their task', async (_label, body) => {
    const { users, project, task } = seedTask()

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await update(users[GUEST].id, body)

    expect(response.status).toBe(403)
    expect(codeOf(response)).toBe('FORBIDDEN')
    expect(task).toMatchObject({ title: 'Task 1', priority: 'none' })
    expect(task.assigneeId).toBe(users[GUEST].id)
  })

  test('answers 403 to a guest who sends the status with another field', async () => {
    const { users, project, statuses, task } = seedTask()

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await update(users[GUEST].id, {
      statusId: statuses[3]?.id,
      title: 'Renamed',
    })

    expect(response.status).toBe(403)
    expect(task).toMatchObject({ title: 'Task 1', statusId: statuses[0]?.id })
  })

  test.each([
    ['nobody', 'nobody'],
    ['someone else', 'member'],
  ] as const)(
    'answers 403 to a guest who moves a task assigned to %s',
    async (_label, assignee) => {
      const { users, project, statuses, task } = seedTask()

      addProjectGuest(project, users[GUEST].id)

      task.assigneeId = assignee === 'member' ? users[MEMBER].id : null

      const response = await update(users[GUEST].id, { statusId: statuses[3]?.id })

      expect(response.status).toBe(403)
      expect(task.statusId).toBe(statuses[0]?.id)
    },
  )

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, statuses, task } = seedTask()

    task.assigneeId = users[GUEST].id

    const response = await update(users[GUEST].id, { statusId: statuses[3]?.id })

    expect(response.status).toBe(404)
  })
})

describe('PATCH a task, access and isolation', () => {
  test('answers 404 to someone outside the workspace', async () => {
    seedTask()

    const response = await update(addUser('Stan').id, { title: 'Renamed' })

    expect(response.status).toBe(404)
    expect(db.tasks[0]?.title).toBe('Task 1')
  })

  test('answers 404 for a number the project does not have', async () => {
    const { users } = seedTask()

    const response = await update(
      users[OWNER].id,
      { title: 'Renamed' },
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a task of a project in another workspace, even for its owner', async () => {
    const { users } = seedTask()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await update(
      users[OWNER].id,
      { title: 'Renamed' },
      tasksPath(PROJECT_KEY, 'other', '/1'),
    )

    expect(response.status).toBe(404)
    expect(db.tasks[0]?.title).toBe('Task 1')
  })

  test('answers 409 PROJECT_ARCHIVED, even for a number the project does not have', async () => {
    const { teamId, users } = seedTask()

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addStatuses(archived.id, ['backlog', 'done'])

    const response = await update(
      users[OWNER].id,
      { title: 'Renamed' },
      tasksPath('OLD', TEAM_SLUG, '/7'),
    )

    expect(response.status).toBe(409)
    expect(codeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 400 for a number that is not a positive integer', async () => {
    const { users } = seedTask()

    const response = await update(
      users[OWNER].id,
      { title: 'Renamed' },
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/one'),
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTask()

    const response = await request(server)
      .patch(tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'))
      .send({ title: 'Renamed' })

    expect(response.status).toBe(401)
  })
})
