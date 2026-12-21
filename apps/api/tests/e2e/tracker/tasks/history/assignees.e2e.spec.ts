import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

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

function cleared(actorId: string, assigneeId: string) {
  return {
    type: 'assignee_changed',
    actorId,
    before: { assigneeId },
    after: { assigneeId: null },
  }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/members/:userId, the task history', () => {
  test('holds the cleared assignee of every task of theirs, made by the remover', async () => {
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
      .as(users[ADMIN].id)
      .delete(API_ROUTES.workspace().members(users[MEMBER].id))

    expect(response.status).toBe(204)
    expect(taskEventsOf(first.id)).toEqual([
      cleared(users[ADMIN].id, users[MEMBER].id),
    ])
    expect(taskEventsOf(second.id)).toEqual([
      cleared(users[ADMIN].id, users[MEMBER].id),
    ])
    expect(taskEventsOf(kept.id)).toEqual([])
  })

  test('holds the actor as the member themselves when they leave', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    await api.as(users[MEMBER].id).delete(API_ROUTES.workspace().members('me'))

    expect(taskEventsOf(task.id)).toEqual([
      cleared(users[MEMBER].id, users[MEMBER].id),
    ])
  })

  test('is empty when they had no task', async () => {
    const { users, project, statusId } = seed()

    addTask(project, statusId, users[OWNER].id, { assigneeId: users[ADMIN].id })

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().members(users[MEMBER].id))

    expect(db.taskEvents).toEqual([])
  })
})

describe('PATCH /api/v1/workspaces/:slug/members/:userId, the task history', () => {
  test('holds the cleared assignee of their tasks', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().members(users[MEMBER].id), { role: GUEST })

    expect(response.status).toBe(200)
    expect(taskEventsOf(task.id)).toEqual([
      cleared(users[OWNER].id, users[MEMBER].id),
    ])
  })

  test('is empty when they become an admin', async () => {
    const { users, project, statusId } = seed()

    addTask(project, statusId, users[OWNER].id, { assigneeId: users[MEMBER].id })

    await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().members(users[MEMBER].id), { role: ADMIN })

    expect(db.taskEvents).toEqual([])
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key/guests/:userId, the task history', () => {
  test('holds the cleared assignee of their tasks of that project only', async () => {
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
      .as(users[ADMIN].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(204)
    expect(taskEventsOf(removedFrom.id)).toEqual([
      cleared(users[ADMIN].id, users[GUEST].id),
    ])
    expect(taskEventsOf(keptIn.id)).toEqual([])
  })

  test('is empty when the guest was not in the project', async () => {
    const { users, project, statusId } = seed()

    addTask(project, statusId, users[OWNER].id, { assigneeId: users[MEMBER].id })

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(404)
    expect(db.taskEvents).toEqual([])
  })
})
