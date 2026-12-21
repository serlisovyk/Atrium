import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { myTasksResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const DAY_MS = 24 * 60 * 60 * 1000

let app: INestApplication
let api: ApiClient

function daysAgo(days: number) {
  const time = Date.now() - days * DAY_MS

  return new Date(time)
}

function seedDiploma(teamId: string) {
  const project = addProject(teamId, 'DIP', { name: 'Diploma' })

  const statuses = addStatuses(project.id, [
    'backlog',
    'unstarted',
    'started',
    'done',
    'canceled',
  ])

  return { project, statuses }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/my-tasks', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'gives a %s their tasks from every project of the workspace',
    async (role) => {
      const { teamId, users, project, statuses } = seedTaskProject()

      const diploma = seedDiploma(teamId)

      const site = addTask(project, statuses[1]?.id ?? '', users[OWNER].id, {
        assigneeId: users[role].id,
      })

      const thesis = addTask(
        diploma.project,
        diploma.statuses[2]?.id ?? '',
        users[OWNER].id,
        { assigneeId: users[role].id, estimateMinutes: 90, priority: 'high' },
      )

      const response = await api
        .as(users[role].id)
        .get(API_ROUTES.workspace().myTasks)

      const { tasks } = myTasksResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(tasks.map(({ task }) => task.id)).toEqual([thesis.id, site.id])
      expect(tasks[0]).toMatchObject({
        project: { key: 'DIP', name: 'Diploma' },
        status: { id: diploma.statuses[2]?.id, category: 'started' },
        task: { key: 'DIP-1', priority: 'high', estimateMinutes: 90 },
      })
      expect(tasks[1]?.project).toEqual({ key: PROJECT_KEY, name: 'Project WEB' })
    },
  )

  test('leaves out the tasks of other people and tasks nobody holds', async () => {
    const { users, project, statuses } = seedTaskProject()

    const statusId = statuses[1]?.id ?? ''

    const mine = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    addTask(project, statusId, users[OWNER].id, { assigneeId: users[ADMIN].id })
    addTask(project, statusId, users[OWNER].id, { assigneeId: users[OWNER].id })
    addTask(project, statusId, users[MEMBER].id)

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map(({ task }) => task.id)).toEqual([mine.id])
  })

  test('gives the subtasks assigned to the caller as rows of their own', async () => {
    const { users, project, statuses } = seedTaskProject()

    const statusId = statuses[1]?.id ?? ''

    const parent = addTask(project, statusId, users[OWNER].id)

    const subtask = addTask(project, statusId, users[OWNER].id, {
      parentId: parent.id,
      assigneeId: users[MEMBER].id,
    })

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks).toHaveLength(1)
    expect(tasks[0]?.task).toMatchObject({ id: subtask.id, parentKey: 'WEB-1' })
  })

  test('leaves out the tasks of an archived project', async () => {
    const { teamId, users, project, statuses } = seedTaskProject()

    const diploma = seedDiploma(teamId)

    addTask(project, statuses[1]?.id ?? '', users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const kept = addTask(
      diploma.project,
      diploma.statuses[1]?.id ?? '',
      users[OWNER].id,
      { assigneeId: users[MEMBER].id },
    )

    project.archivedAt = new Date()

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map(({ task }) => task.id)).toEqual([kept.id])
  })

  test('gives a guest only the tasks of the projects they were added to', async () => {
    const { teamId, users, project, statuses } = seedTaskProject()

    const diploma = seedDiploma(teamId)

    addProjectGuest(project, users[GUEST].id)

    const visible = addTask(project, statuses[1]?.id ?? '', users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    addTask(diploma.project, diploma.statuses[1]?.id ?? '', users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    const response = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map(({ task }) => task.id)).toEqual([visible.id])
  })

  test('leaves out a done or canceled task closed more than 14 days ago', async () => {
    const { users, project, statuses } = seedTaskProject()

    const [, unstarted, , done, canceled] = statuses

    const assigneeId = users[MEMBER].id

    const open = addTask(project, unstarted?.id ?? '', users[OWNER].id, {
      assigneeId,
    })

    const recentlyDone = addTask(project, done?.id ?? '', users[OWNER].id, {
      assigneeId,
      closedAt: daysAgo(13),
    })

    const recentlyCanceled = addTask(project, canceled?.id ?? '', users[OWNER].id, {
      assigneeId,
      closedAt: daysAgo(1),
    })

    addTask(project, done?.id ?? '', users[OWNER].id, {
      assigneeId,
      closedAt: daysAgo(15),
    })
    addTask(project, canceled?.id ?? '', users[OWNER].id, {
      assigneeId,
      closedAt: daysAgo(40),
    })

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map(({ task }) => task.id)).toEqual([
      open.id,
      recentlyDone.id,
      recentlyCanceled.id,
    ])
  })

  test('orders by category, then deadline, then priority', async () => {
    const { users, project, statuses } = seedTaskProject()

    const [backlog, unstarted, started, done] = statuses

    const assigneeId = users[MEMBER].id

    const add = (status: typeof backlog, changes: Parameters<typeof addTask>[3]) =>
      addTask(project, status?.id ?? '', users[OWNER].id, {
        assigneeId,
        ...changes,
      }).id

    const closedTask = add(done, { closedAt: daysAgo(1) })
    const noDeadline = add(started, { priority: 'urgent' })
    const later = add(started, { dueDate: new Date('2026-12-20') })
    const sooner = add(started, { dueDate: new Date('2026-12-12') })
    const soonerUrgent = add(started, {
      dueDate: new Date('2026-12-12'),
      priority: 'urgent',
    })
    const planned = add(unstarted, {})
    const parked = add(backlog, {})

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().myTasks)

    const { tasks } = myTasksResponseSchema.parse(response.body)

    expect(tasks.map(({ task }) => task.id)).toEqual([
      soonerUrgent,
      sooner,
      later,
      noDeadline,
      planned,
      parked,
      closedTask,
    ])
  })

  test('answers an empty list to a member with no tasks', async () => {
    const { users } = seedTaskProject()

    const response = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace().myTasks)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ tasks: [] })
  })

  test('never gives the tasks of another workspace', async () => {
    const { users, project, statuses } = seedTaskProject()

    const otherTeam = addWorkspace('other')

    const otherOwner = addUser('Otto')

    join(otherOwner.id, otherTeam.id, OWNER)
    join(users[MEMBER].id, otherTeam.id, MEMBER)

    const other = addProject(otherTeam.id, 'OTH')

    const otherStatuses = addStatuses(other.id, ['unstarted', 'done'])

    addTask(other, otherStatuses[0]?.id ?? '', otherOwner.id, {
      assigneeId: users[MEMBER].id,
    })

    const own = addTask(project, statuses[1]?.id ?? '', users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const here = await api.as(users[MEMBER].id).get(API_ROUTES.workspace().myTasks)
    const there = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace('other').myTasks)

    expect(
      myTasksResponseSchema.parse(here.body).tasks.map(({ task }) => task.id),
    ).toEqual([own.id])
    expect(
      myTasksResponseSchema
        .parse(there.body)
        .tasks.map(({ project: { key } }) => key),
    ).toEqual(['OTH'])
  })

  test('answers 404 for a workspace the caller is not in, and for an unknown one', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[1]?.id ?? '', users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const outsider = addUser('Olga')

    const foreign = await api.as(outsider.id).get(API_ROUTES.workspace().myTasks)
    const unknown = await api
      .as(users[MEMBER].id)
      .get(API_ROUTES.workspace('nope').myTasks)

    expect([foreign.status, unknown.status]).toEqual([404, 404])
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await api.anonymous.get(API_ROUTES.workspace().myTasks)

    expect(response.status).toBe(401)
  })
})
