import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seed() {
  const taskProject = seedTaskProject()

  const [statusId = ''] = taskProject.statuses.map(({ id }) => id)

  const otherProject = addProject(taskProject.teamId, 'OTH')

  const [otherStatus] = addStatuses(otherProject.id, ['backlog', 'done'])

  return {
    ...taskProject,
    statusId,
    otherProject,
    otherStatusId: otherStatus?.id ?? '',
  }
}

function assigneesOf(...tasks: { assigneeId: string | null }[]) {
  return tasks.map(({ assigneeId }) => assigneeId)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/members/:userId, the tasks of the member', () => {
  test('is cleared as the assignee of the tasks of every project of the workspace', async () => {
    const { users, project, otherProject, statusId, otherStatusId } = seed()

    const first = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const second = addTask(otherProject, otherStatusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const kept = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[ADMIN].id,
    })

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().members(users[MEMBER].id))

    expect(response.status).toBe(204)
    expect(assigneesOf(first, second, kept)).toEqual([null, null, users[ADMIN].id])
  })

  test('stays the assignee of the tasks of another workspace', async () => {
    const { users, statusId, project } = seed()

    const { id: otherWorkspaceId } = addWorkspace('other')

    join(users[MEMBER].id, otherWorkspaceId, MEMBER)

    const foreignProject = addProject(otherWorkspaceId, PROJECT_KEY)

    const [foreignStatus] = addStatuses(foreignProject.id, ['backlog', 'done'])

    const own = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const foreign = addTask(
      foreignProject,
      foreignStatus?.id ?? '',
      users[OWNER].id,
      {
        assigneeId: users[MEMBER].id,
      },
    )

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().members(users[MEMBER].id))

    expect(assigneesOf(own, foreign)).toEqual([null, users[MEMBER].id])
  })

  test('is cleared when they leave the workspace themselves', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const response = await api
      .as(users[MEMBER].id)
      .delete(API_ROUTES.workspace().members('me'))

    expect(response.status).toBe(204)
    expect(task.assigneeId).toBeNull()
  })

  test('keeps the tasks they created', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[MEMBER].id)

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().members(users[MEMBER].id))

    expect(task.creatorId).toBe(users[MEMBER].id)
    expect(db.tasks).toHaveLength(1)
  })
})

describe('PATCH /api/v1/workspaces/:slug/members/:userId, the tasks of the member', () => {
  test('is cleared as the assignee everywhere when they become a guest', async () => {
    const { users, project, otherProject, statusId, otherStatusId } = seed()

    const first = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const second = addTask(otherProject, otherStatusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().members(users[MEMBER].id), { role: GUEST })

    expect(response.status).toBe(200)
    expect(assigneesOf(first, second)).toEqual([null, null])
  })

  test('stays the assignee when they become an admin', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().members(users[MEMBER].id), { role: ADMIN })

    expect(task.assigneeId).toBe(users[MEMBER].id)
  })

  test('is still the assignee of their tasks when a guest becomes a member', async () => {
    const { users, project, statusId } = seed()

    addProjectGuest(project, users[GUEST].id)

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().members(users[GUEST].id), { role: MEMBER })

    expect(response.status).toBe(200)
    expect(task.assigneeId).toBe(users[GUEST].id)
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key/guests/:userId, the tasks of the guest', () => {
  test('is cleared as the assignee of the tasks of that project only', async () => {
    const { users, project, otherProject, statusId, otherStatusId } = seed()

    addProjectGuest(project, users[GUEST].id)
    addProjectGuest(otherProject, users[GUEST].id)

    const removedFrom = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    const keptIn = addTask(otherProject, otherStatusId, users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(204)
    expect(assigneesOf(removedFrom, keptIn)).toEqual([null, users[GUEST].id])
  })

  test('leaves the assignees alone when the guest was not in the project', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(404)
    expect(task.assigneeId).toBe(users[MEMBER].id)
  })
})
