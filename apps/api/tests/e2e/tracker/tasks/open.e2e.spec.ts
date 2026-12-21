import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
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

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks/:number', () => {
  test.each([OWNER, ADMIN, MEMBER])('opens a task for a %s', async (role) => {
    const { users, project, statuses } = seedTaskProject()

    const task = addTask(project, statuses[1]?.id ?? '', users[OWNER].id, {
      title: 'Plan the launch',
      closedAt: new Date('2026-12-09T10:00:00.000Z'),
    })

    const response = await api
      .as(users[role].id)
      .get(API_ROUTES.workspace().project().tasks(1))

    const { task: opened } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(opened).toMatchObject({
      id: task.id,
      number: 1,
      key: 'WEB-1',
      title: 'Plan the launch',
      statusId: statuses[1]?.id,
      closedAt: '2026-12-09T10:00:00.000Z',
      subtaskProgress: { done: 0, total: 0 },
    })
  })

  test('shows the progress of the subtasks of a parent', async () => {
    const { users, project, statuses } = seedTaskProject()

    const [backlog, , , done] = statuses

    const parent = addTask(project, backlog?.id ?? '', users[OWNER].id)

    addTask(project, done?.id ?? '', users[OWNER].id, { parentId: parent.id })
    addTask(project, backlog?.id ?? '', users[OWNER].id, { parentId: parent.id })
    addTask(project, backlog?.id ?? '', users[OWNER].id, { parentId: parent.id })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(1))

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.subtaskProgress).toEqual({ done: 1, total: 3 })
  })

  test('shows the parent of a subtask', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id, { parentId: parent.id })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(2))

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.parentId).toBe(parent.id)
    expect(task.subtaskProgress).toEqual({ done: 0, total: 0 })
  })

  test('opens the task of the project, not one with the same number elsewhere', async () => {
    const { teamId, users, project, statuses } = seedTaskProject()

    const other = addProject(teamId, 'OTH')

    const [otherStatus] = addStatuses(other.id, ['backlog', 'done'])

    addTask(other, otherStatus?.id ?? '', users[OWNER].id, { title: 'Elsewhere' })
    addTask(project, statuses[0]?.id ?? '', users[OWNER].id, { title: 'Here' })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(1))

    expect(taskResponseSchema.parse(response.body).task.title).toBe('Here')
  })

  test('opens a task of an archived project', async () => {
    const { teamId, users } = seedTaskProject()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archivedProject.id, ['backlog', 'done'])

    addTask(archivedProject, status?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project('OLD').tasks(1))

    expect(response.status).toBe(200)
  })

  test('opens a task for a guest added to the project', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)
    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().project().tasks(1))

    expect(response.status).toBe(200)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().project().tasks(1))

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(addUser('Stan').id)
      .get(API_ROUTES.workspace().project().tasks(1))

    expect(response.status).toBe(404)
  })

  test('answers 404 for a task of a project in another workspace, even for its owner', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace('other').project().tasks(1))

    expect(response.status).toBe(404)
  })

  test('answers 404 for a number the project does not have', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(2))

    expect(response.status).toBe(404)
  })

  test.each(['0', '-1', '1.5', 'one', '2147483648'])(
    'answers 400 for the number %s',
    async (number) => {
      const { users } = seedTaskProject()

      const response = await api
        .as(users[OWNER].id)
        .get(`${API_ROUTES.workspace().project().tasks()}/${number}`)

      expect(response.status).toBe(400)
    },
  )

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().tasks(1),
    )

    expect(response.status).toBe(401)
  })
})
