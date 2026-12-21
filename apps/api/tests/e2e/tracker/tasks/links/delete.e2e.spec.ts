import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, WORKSPACE_ROLE } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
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
  addTaskLink,
  seedLinkedTasks,
  taskEventsOf,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const UNKNOWN_LINK_ID = UNKNOWN_ID

let app: INestApplication
let api: ApiClient

function unlink(userId: string, linkId: string, number = 1) {
  return api
    .as(userId)
    .delete(API_ROUTES.workspace().project().task(number).links(linkId))
}

function seedLinked() {
  const linkedTasks = seedLinkedTasks()

  const storedLink = addTaskLink(
    linkedTasks.first.id,
    linkedTasks.second.id,
    'blocks',
    linkedTasks.users[OWNER].id,
  )

  return { ...linkedTasks, storedLink }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number/links/:linkId', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets a %s remove a link', async (role) => {
    const { users, storedLink } = seedLinked()

    const response = await unlink(users[role].id, storedLink.id)

    expect(response.status).toBe(204)
    expect(db.taskLinks).toHaveLength(0)
  })

  test('lets the other task of the link remove it too', async () => {
    const { users, storedLink } = seedLinked()

    const response = await unlink(users[OWNER].id, storedLink.id, 2)

    expect(response.status).toBe(204)
    expect(db.taskLinks).toHaveLength(0)
  })

  test('records the removal in the history of both tasks', async () => {
    const { users, first, second, storedLink } = seedLinked()

    await unlink(users[OWNER].id, storedLink.id)

    expect(taskEventsOf(first.id)).toEqual([
      {
        type: 'link_removed',
        actorId: users[OWNER].id,
        before: { linkType: 'blocks', group: 'blocks', taskId: second.id },
        after: null,
      },
    ])
    expect(taskEventsOf(second.id)).toEqual([
      {
        type: 'link_removed',
        actorId: users[OWNER].id,
        before: { linkType: 'blocks', group: 'blockedBy', taskId: first.id },
        after: null,
      },
    ])
  })

  test('refreshes both tasks for the watchers', async () => {
    const { users, project, first, second, storedLink } = seedLinked()

    const toProject = vi
      .spyOn(app.get(RealtimeService), 'publishToProject')
      .mockImplementation(() => undefined)

    await unlink(users[OWNER].id, storedLink.id)

    expect(toProject.mock.calls.map(([id, event]) => [id, event])).toEqual([
      [project.id, SOCKET_EVENT.TASK_UPDATED],
      [project.id, SOCKET_EVENT.TASK_UPDATED],
    ])
    expect(
      toProject.mock.calls.map(([, , data]) => 'task' in data && data.task.id),
    ).toEqual([first.id, second.id])
  })

  test('answers 404 to a link that does not exist', async () => {
    const { users } = seedLinked()

    const response = await unlink(users[OWNER].id, UNKNOWN_LINK_ID)

    expect(response.status).toBe(404)
  })

  test('answers 404 to a link of other tasks', async () => {
    const { users, project, backlog, storedLink } = seedLinked()

    addTask(project, backlog, users[OWNER].id)

    const response = await unlink(users[OWNER].id, storedLink.id, 3)

    expect(response.status).toBe(404)
    expect(db.taskLinks).toHaveLength(1)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { storedLink } = seedLinked()

    const response = await unlink(addUser('Eve').id, storedLink.id)

    expect(response.status).toBe(404)
    expect(db.taskLinks).toHaveLength(1)
  })

  test('answers 404 when the other task is in a project the caller does not see', async () => {
    const { users, teamId, project, first, storedLink } = seedLinked()

    const other = addProject(teamId, 'API')

    const [status] = addStatuses(other.id, ['started'])

    const hidden = addTask(other, status?.id ?? '', users[OWNER].id)

    const hiddenLink = addTaskLink(first.id, hidden.id, 'relates', users[OWNER].id)

    first.assigneeId = users[GUEST].id

    addProjectGuest(project, users[GUEST].id)

    const response = await unlink(users[GUEST].id, hiddenLink.id)

    expect(response.status).toBe(404)
    expect(db.taskLinks).toHaveLength(2)
    expect(storedLink.id).not.toBe(hiddenLink.id)
  })

  test('answers 400 to a malformed link id', async () => {
    const { users } = seedLinked()

    const response = await unlink(users[OWNER].id, '7')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { storedLink } = seedLinked()

    const response = await api.anonymous.delete(
      API_ROUTES.workspace().project().task().links(storedLink.id),
    )

    expect(response.status).toBe(401)
  })

  test('answers 409 when the project is archived', async () => {
    const { users, project, storedLink } = seedLinked()

    project.archivedAt = new Date()

    const response = await unlink(users[OWNER].id, storedLink.id)

    expect(response.status).toBe(409)
    expect(db.taskLinks).toHaveLength(1)
  })

  test('lets a guest remove a link of their own task inside their project', async () => {
    const { users, project, first, storedLink } = seedLinked()

    addProjectGuest(project, users[GUEST].id)

    first.assigneeId = users[GUEST].id

    const response = await unlink(users[GUEST].id, storedLink.id)

    expect(response.status).toBe(204)
  })

  test('keeps a guest from removing a link of a task that is not theirs', async () => {
    const { users, project, storedLink } = seedLinked()

    addProjectGuest(project, users[GUEST].id)

    const response = await unlink(users[GUEST].id, storedLink.id)

    expect(response.status).toBe(403)
    expect(db.taskLinks).toHaveLength(1)
  })
})
