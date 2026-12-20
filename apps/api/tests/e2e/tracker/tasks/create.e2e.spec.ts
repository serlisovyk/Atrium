import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
  type StatusCategory,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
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
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const TITLE = { title: 'Plan the launch' }

let app: INestApplication
let jwtService: JwtService
let server: App

function create(userId: string, body: object = TITLE, path = tasksPath()) {
  return sendAs(server, jwtService, 'post', userId, path, body)
}

function seedWithStatuses(categories: StatusCategory[]) {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY)

  return { teamId, users, project, statuses: addStatuses(project.id, categories) }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets a %s create a task', async (role) => {
    const { users, statuses } = seedTaskProject()

    const response = await create(users[role].id, {
      title: '  Plan the launch  ',
      description: '# Steps',
      assigneeId: users[MEMBER].id,
      dueDate: '2026-12-31',
      estimateMinutes: 90,
      priority: 'high',
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(task).toMatchObject({
      number: 1,
      key: 'WEB-1',
      title: 'Plan the launch',
      description: '# Steps',
      statusId: statuses[0]?.id,
      assigneeId: users[MEMBER].id,
      creatorId: users[role].id,
      dueDate: '2026-12-31',
      estimateMinutes: 90,
      priority: 'high',
      parentId: null,
      subtaskProgress: { done: 0, total: 0 },
      labelIds: [],
      closedAt: null,
    })
    expect(db.tasks).toHaveLength(1)
  })

  test('defaults the optional fields', async () => {
    const { users } = seedTaskProject()

    const response = await create(users[OWNER].id)

    const { task } = taskResponseSchema.parse(response.body)

    expect(task).toMatchObject({
      description: '',
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      parentId: null,
    })
  })

  test('puts the task in the status it names, whatever the default is', async () => {
    const { users, statuses } = seedTaskProject()

    const response = await create(users[OWNER].id, {
      ...TITLE,
      statusId: statuses[2]?.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(task).toMatchObject({ statusId: statuses[2]?.id, closedAt: null })
  })

  test('sets the closing time of a task created in a done status', async () => {
    const { users, statuses } = seedTaskProject()

    const response = await create(users[OWNER].id, {
      ...TITLE,
      statusId: statuses[3]?.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.statusId).toBe(statuses[3]?.id)
    expect(task.closedAt).not.toBeNull()
  })

  test.each([
    ['a status of another project', 'other'],
    ['a status that does not exist', 'unknown'],
  ])('answers 400 for %s, and stores nothing', async (_label, where) => {
    const { teamId, users } = seedTaskProject()

    const otherProject = addProject(teamId, 'OTH')

    const [otherStatus] = addStatuses(otherProject.id, ['backlog'])

    const statusId = where === 'other' ? otherStatus?.id : UNKNOWN_ID

    const response = await create(users[OWNER].id, { ...TITLE, statusId })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.details).toEqual({ statusId: 'INVALID' })
    expect(db.tasks).toHaveLength(0)
  })

  test('never sends the rank', async () => {
    const { users } = seedTaskProject()

    const response = await create(users[OWNER].id)

    expect(response.body).not.toHaveProperty('task.rank')
    expect(response.body).not.toHaveProperty('task.projectId')
  })

  test('numbers the tasks one after another from 1', async () => {
    const { users } = seedTaskProject()

    await create(users[OWNER].id)
    await create(users[ADMIN].id)
    const response = await create(users[MEMBER].id)

    expect(taskResponseSchema.parse(response.body).task.key).toBe('WEB-3')
    expect(db.tasks.map(({ number }) => number)).toEqual([1, 2, 3])
  })

  test('numbers the tasks of each project on its own', async () => {
    const { teamId, users } = seedTaskProject()

    const other = addProject(teamId, 'OTH')

    addStatuses(other.id, ['backlog', 'done'])

    await create(users[OWNER].id)
    const response = await create(users[OWNER].id, TITLE, tasksPath('OTH'))

    expect(taskResponseSchema.parse(response.body).task.key).toBe('OTH-1')
  })

  test('puts a new task last', async () => {
    const { users } = seedTaskProject()

    await create(users[OWNER].id)
    await create(users[OWNER].id)

    const [first, second] = db.tasks

    expect(first?.rank && second?.rank && first.rank < second.rank).toBe(true)
  })

  test.each([
    ['the first backlog status', ['backlog', 'unstarted', 'done'], 0],
    ['the first unstarted status', ['started', 'unstarted', 'backlog', 'done'], 1],
    [
      'the first open status when there is no backlog or unstarted one',
      ['started', 'done', 'canceled'],
      0,
    ],
  ] as const)('puts a new task in %s', async (_label, categories, index) => {
    const { users, statuses } = seedWithStatuses([...categories])

    const response = await create(users[OWNER].id)

    expect(taskResponseSchema.parse(response.body).task.statusId).toBe(
      statuses[index]?.id,
    )
  })

  test.each([
    ['a guest added to the project', true],
    ['an admin', false],
  ])('lets %s be the assignee', async (_label, isGuest) => {
    const { users, project } = seedTaskProject()

    if (isGuest) addProjectGuest(project, users[GUEST].id)

    const assigneeId = isGuest ? users[GUEST].id : users[ADMIN].id

    const response = await create(users[OWNER].id, { ...TITLE, assigneeId })

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.assigneeId).toBe(assigneeId)
  })

  test.each([
    ['a guest who was not added to the project', 'guest'],
    ['a user outside the workspace', 'stranger'],
    ['a user that does not exist', 'unknown'],
  ] as const)(
    'answers 422 INVALID_ASSIGNEE for %s, and stores nothing',
    async (_label, kind) => {
      const { users, project } = seedTaskProject()

      const assigneeIds = {
        guest: users[GUEST].id,
        stranger: addUser('Stan').id,
        unknown: UNKNOWN_ID,
      }

      const response = await create(users[OWNER].id, {
        ...TITLE,
        assigneeId: assigneeIds[kind],
      })

      expect(response.status).toBe(422)
      expect(errorResponseSchema.parse(response.body).error.code).toBe(
        'INVALID_ASSIGNEE',
      )
      expect(db.tasks).toHaveLength(0)
      expect(project.taskCounter).toBe(0)
    },
  )

  test('creates a subtask of a task of the project', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await create(users[MEMBER].id, {
      ...TITLE,
      parentId: parent.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(task).toMatchObject({
      number: 2,
      parentId: parent.id,
      parentKey: 'WEB-1',
    })
  })

  test('answers 422 INVALID_PARENT for a subtask of a subtask', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: parent.id,
    })

    const response = await create(users[OWNER].id, {
      ...TITLE,
      parentId: subtask.id,
    })

    expect(response.status).toBe(422)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'INVALID_PARENT',
    )
    expect(db.tasks).toHaveLength(2)
  })

  test.each([
    ['a task of another project of the workspace', 'project'],
    ['a task of another workspace', 'workspace'],
    ['a task that does not exist', 'unknown'],
  ])('answers 422 INVALID_PARENT for %s as the parent', async (_label, where) => {
    const { teamId, users } = seedTaskProject()

    const { id: otherWorkspaceId } = addWorkspace('other')

    const otherProject = addProject(
      where === 'workspace' ? otherWorkspaceId : teamId,
      'OTH',
    )

    const [otherStatus] = addStatuses(otherProject.id, ['backlog', 'done'])

    const foreign = addTask(otherProject, otherStatus?.id ?? '', users[OWNER].id)

    const parentId = where === 'unknown' ? UNKNOWN_ID : foreign.id

    const response = await create(users[OWNER].id, { ...TITLE, parentId })

    expect(response.status).toBe(422)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'INVALID_PARENT',
    )
    expect(db.tasks).toHaveLength(1)
  })

  test.each([
    ['a missing title', { title: undefined }],
    ['a blank title', { title: '   ' }],
    ['an estimate that is not a multiple of 15', { estimateMinutes: 20 }],
    ['an estimate over 40 hours', { estimateMinutes: 2415 }],
    ['an unknown priority', { priority: 'normal' }],
    ['a due date that is not a date', { dueDate: '31.12.2026' }],
    ['an assignee that is not a uuid', { assigneeId: 'one' }],
    ['a parent that is not a uuid', { parentId: 'one' }],
  ])('answers 400 for %s', async (_label, change) => {
    const { users } = seedTaskProject()

    const response = await create(users[OWNER].id, { ...TITLE, ...change })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 403 FORBIDDEN to a guest, even one added to the project', async () => {
    const { users, project } = seedTaskProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await create(users[GUEST].id)

    expect(response.status).toBe(403)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedTaskProject()

    const response = await create(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedTaskProject()

    const response = await create(users[OWNER].id, TITLE, tasksPath('NOPE'))

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace, even for its owner', async () => {
    const { users } = seedTaskProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const response = await create(
      users[OWNER].id,
      TITLE,
      tasksPath(PROJECT_KEY, 'other'),
    )

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 409 PROJECT_ARCHIVED, and stores nothing', async () => {
    const { teamId, users } = seedTaskProject()

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addStatuses(archived.id, ['backlog', 'done'])

    const response = await create(users[OWNER].id, TITLE, tasksPath('OLD'))

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.tasks).toHaveLength(0)
    expect(archived.taskCounter).toBe(0)
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await request(server).post(tasksPath()).send(TITLE)

    expect(response.status).toBe(401)
  })
})
