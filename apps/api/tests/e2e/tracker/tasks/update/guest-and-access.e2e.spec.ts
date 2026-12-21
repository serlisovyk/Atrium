import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)
import { seedTask, updateTask } from '@tests/support/domain/update-task'

describe('PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number as a guest', () => {
  test('lets a guest change the status of a task assigned to them', async () => {
    const { users, project, statuses, task } = seedTask()

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await updateTask(api, users[GUEST].id, {
      statusId: statuses[3]?.id,
    })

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

    const response = await updateTask(api, users[GUEST].id, body)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(task).toMatchObject({ title: 'Task 1', priority: 'none' })
    expect(task.assigneeId).toBe(users[GUEST].id)
  })

  test('answers 403 to a guest who sends the status with another field', async () => {
    const { users, project, statuses, task } = seedTask()

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await updateTask(api, users[GUEST].id, {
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

      const response = await updateTask(api, users[GUEST].id, {
        statusId: statuses[3]?.id,
      })

      expect(response.status).toBe(403)
      expect(task.statusId).toBe(statuses[0]?.id)
    },
  )

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, statuses, task } = seedTask()

    task.assigneeId = users[GUEST].id

    const response = await updateTask(api, users[GUEST].id, {
      statusId: statuses[3]?.id,
    })

    expect(response.status).toBe(404)
  })
})

describe('PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number, access and isolation', () => {
  test('answers 404 to someone outside the workspace', async () => {
    seedTask()

    const response = await updateTask(api, addUser('Stan').id, { title: 'Renamed' })

    expect(response.status).toBe(404)
    expect(db.tasks[0]?.title).toBe('Task 1')
  })

  test('answers 404 for a number the project does not have', async () => {
    const { users } = seedTask()

    const response = await updateTask(
      api,
      users[OWNER].id,
      { title: 'Renamed' },
      API_ROUTES.workspace().project().tasks(2),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a task of a project in another workspace, even for its owner', async () => {
    const { users } = seedTask()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await updateTask(
      api,
      users[OWNER].id,
      { title: 'Renamed' },
      API_ROUTES.workspace('other').project().tasks(1),
    )

    expect(response.status).toBe(404)
    expect(db.tasks[0]?.title).toBe('Task 1')
  })

  test('answers 409 PROJECT_ARCHIVED, even for a number the project does not have', async () => {
    const { teamId, users } = seedTask()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addStatuses(archivedProject.id, ['backlog', 'done'])

    const response = await updateTask(
      api,
      users[OWNER].id,
      { title: 'Renamed' },
      API_ROUTES.workspace().project('OLD').tasks(7),
    )

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 400 for a number that is not a positive integer', async () => {
    const { users } = seedTask()

    const response = await updateTask(
      api,
      users[OWNER].id,
      { title: 'Renamed' },
      `${API_ROUTES.workspace().project().tasks()}/one`,
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTask()

    const response = await api.anonymous.patch(
      API_ROUTES.workspace().project().tasks(1),
      { title: 'Renamed' },
    )

    expect(response.status).toBe(401)
  })
})
