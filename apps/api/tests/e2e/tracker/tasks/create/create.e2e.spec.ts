import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import {
  createTask,
  seedWithStatuses,
  TITLE,
} from '@tests/support/domain/create-task'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets a %s create a task', async (role) => {
    const { users, statuses } = seedTaskProject()

    const response = await createTask(api, users[role].id, {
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

    const response = await createTask(api, users[OWNER].id)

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

    const response = await createTask(api, users[OWNER].id, {
      ...TITLE,
      statusId: statuses[2]?.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(task).toMatchObject({ statusId: statuses[2]?.id, closedAt: null })
  })

  test('sets the closing time of a task created in a done status', async () => {
    const { users, statuses } = seedTaskProject()

    const response = await createTask(api, users[OWNER].id, {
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

    const response = await createTask(api, users[OWNER].id, { ...TITLE, statusId })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.details).toEqual({ statusId: 'INVALID' })
    expect(db.tasks).toHaveLength(0)
  })

  test('never sends the rank', async () => {
    const { users } = seedTaskProject()

    const response = await createTask(api, users[OWNER].id)

    expect(response.body).not.toHaveProperty('task.rank')
    expect(response.body).not.toHaveProperty('task.projectId')
  })

  test('numbers the tasks one after another from 1', async () => {
    const { users } = seedTaskProject()

    await createTask(api, users[OWNER].id)
    await createTask(api, users[ADMIN].id)
    const response = await createTask(api, users[MEMBER].id)

    expect(taskResponseSchema.parse(response.body).task.key).toBe('WEB-3')
    expect(db.tasks.map(({ number }) => number)).toEqual([1, 2, 3])
  })

  test('numbers the tasks of each project on its own', async () => {
    const { teamId, users } = seedTaskProject()

    const other = addProject(teamId, 'OTH')

    addStatuses(other.id, ['backlog', 'done'])

    await createTask(api, users[OWNER].id)
    const response = await createTask(
      api,
      users[OWNER].id,
      TITLE,
      API_ROUTES.workspace().project('OTH').tasks(),
    )

    expect(taskResponseSchema.parse(response.body).task.key).toBe('OTH-1')
  })

  test('puts a new task last', async () => {
    const { users } = seedTaskProject()

    await createTask(api, users[OWNER].id)
    await createTask(api, users[OWNER].id)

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

    const response = await createTask(api, users[OWNER].id)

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

    const response = await createTask(api, users[OWNER].id, { ...TITLE, assigneeId })

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.assigneeId).toBe(assigneeId)
  })
})
