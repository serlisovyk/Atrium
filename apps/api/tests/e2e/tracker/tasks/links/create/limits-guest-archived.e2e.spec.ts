import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  SOCKET_EVENT,
  taskLinksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { createTestApp } from '@tests/support/app/create-test-app'
import { linkTasks } from '@tests/support/domain/task-links'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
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
import { addWorkspace } from '@tests/support/seed/workspaces'

const { OWNER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/links', () => {
  test('answers 404 to a task of another workspace', async () => {
    const { users } = seedLinkedTasks()

    const { id: foreignId } = addWorkspace('foreign')

    const foreign = addProject(foreignId, 'OPS')

    const [status] = addStatuses(foreign.id, ['started'])

    addTask(foreign, status?.id ?? '', users[OWNER].id)

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'blocks',
      taskKey: 'OPS-1',
    })

    expect(response.status).toBe(404)
    expect(db.taskLinks).toHaveLength(0)
  })

  test('answers 404 when the key names no task', async () => {
    const { users } = seedLinkedTasks()

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'blocks',
      taskKey: 'WEB-9',
    })

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedLinkedTasks()

    const stranger = addUser('Eve')

    const response = await linkTasks(api, stranger.id, {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(404)
    expect(db.taskLinks).toHaveLength(0)
  })

  test('answers 404 to a missing source task', async () => {
    const { users } = seedLinkedTasks()

    const response = await linkTasks(
      api,
      users[OWNER].id,
      { type: 'blocks', taskKey: 'WEB-2' },
      API_ROUTES.workspace().project().task(9).links(),
    )

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedLinkedTasks()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().task().links(),
      { type: 'blocks', taskKey: 'WEB-2' },
    )

    expect(response.status).toBe(401)
  })

  test.each([
    ['an unknown type', { type: 'follows', taskKey: 'WEB-2' }],
    ['no type', { taskKey: 'WEB-2' }],
    ['a malformed key', { type: 'blocks', taskKey: 'web-2' }],
    ['no key', { type: 'blocks' }],
  ])('answers 400 to %s', async (_label, body) => {
    const { users } = seedLinkedTasks()

    const response = await linkTasks(api, users[OWNER].id, body)

    expect(response.status).toBe(400)
    expect(db.taskLinks).toHaveLength(0)
  })

  test('records the link in the history of both tasks', async () => {
    const { users, first, second } = seedLinkedTasks()

    await linkTasks(api, users[OWNER].id, { type: 'blocks', taskKey: 'WEB-2' })

    expect(taskEventsOf(first.id)).toEqual([
      {
        type: 'link_added',
        actorId: users[OWNER].id,
        before: null,
        after: { linkType: 'blocks', group: 'blocks', taskId: second.id },
      },
    ])
    expect(taskEventsOf(second.id)).toEqual([
      {
        type: 'link_added',
        actorId: users[OWNER].id,
        before: null,
        after: { linkType: 'blocks', group: 'blockedBy', taskId: first.id },
      },
    ])
  })

  test('refreshes both tasks for the watchers of their projects', async () => {
    const { users, teamId, first } = seedLinkedTasks()

    const other = addProject(teamId, 'API')

    const [status] = addStatuses(other.id, ['started'])

    const target = addTask(other, status?.id ?? '', users[OWNER].id)

    const toProject = vi
      .spyOn(app.get(RealtimeService), 'publishToProject')
      .mockImplementation(() => undefined)

    await linkTasks(api, users[OWNER].id, { type: 'blocks', taskKey: 'API-1' })

    const calls = toProject.mock.calls.map(([projectId, event, data]) => [
      projectId,
      event,
      'task' in data ? data.task.id : undefined,
    ])

    expect(calls).toEqual([
      [db.projects[0]?.id, SOCKET_EVENT.TASK_UPDATED, first.id],
      [other.id, SOCKET_EVENT.TASK_UPDATED, target.id],
    ])
    expect(toProject.mock.calls[1]?.[2]).toMatchObject({
      task: { key: 'API-1', isBlocked: true },
    })
  })

  describe('a guest', () => {
    test('links their own task to another task of their project', async () => {
      const { users, project, first } = seedLinkedTasks()

      addProjectGuest(project, users[GUEST].id)

      first.assigneeId = users[GUEST].id

      const response = await linkTasks(api, users[GUEST].id, {
        type: 'relates',
        taskKey: 'WEB-2',
      })

      expect(response.status).toBe(201)
    })

    test('may not link a task that is not theirs', async () => {
      const { users, project } = seedLinkedTasks()

      addProjectGuest(project, users[GUEST].id)

      const response = await linkTasks(api, users[GUEST].id, {
        type: 'relates',
        taskKey: 'WEB-2',
      })

      expect(response.status).toBe(403)
      expect(db.taskLinks).toHaveLength(0)
    })

    test('may not link to a task of another project, even one they see', async () => {
      const { users, teamId, project, first } = seedLinkedTasks()

      const other = addProject(teamId, 'API')

      const [status] = addStatuses(other.id, ['started'])

      addTask(other, status?.id ?? '', users[OWNER].id)

      addProjectGuest(project, users[GUEST].id)

      addProjectGuest(other, users[GUEST].id)

      first.assigneeId = users[GUEST].id

      const response = await linkTasks(api, users[GUEST].id, {
        type: 'blocks',
        taskKey: 'API-1',
      })

      expect(response.status).toBe(403)
    })

    test('answers 404 for a task of a project they were not added to', async () => {
      const { users, teamId, project, first } = seedLinkedTasks()

      const other = addProject(teamId, 'API')

      const [status] = addStatuses(other.id, ['started'])

      addTask(other, status?.id ?? '', users[OWNER].id)

      addProjectGuest(project, users[GUEST].id)

      first.assigneeId = users[GUEST].id

      const response = await linkTasks(api, users[GUEST].id, {
        type: 'blocks',
        taskKey: 'API-1',
      })

      expect(response.status).toBe(404)
    })
  })

  describe('an archived project', () => {
    test('answers 409 when the source project is archived', async () => {
      const { users, project } = seedLinkedTasks()

      project.archivedAt = new Date()

      const response = await linkTasks(api, users[OWNER].id, {
        type: 'blocks',
        taskKey: 'WEB-2',
      })

      expect(response.status).toBe(409)
      expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    })

    test('answers 409 when the target project is archived', async () => {
      const { users, teamId } = seedLinkedTasks()

      const other = addProject(teamId, 'API', { archivedAt: new Date() })

      const [status] = addStatuses(other.id, ['started'])

      addTask(other, status?.id ?? '', users[OWNER].id)

      const response = await linkTasks(api, users[OWNER].id, {
        type: 'blocks',
        taskKey: 'API-1',
      })

      expect(response.status).toBe(409)
      expect(db.taskLinks).toHaveLength(0)
    })
  })

  test('keeps the existing links of the task in the answer', async () => {
    const { users, teamId, first, second } = seedLinkedTasks()

    const other = addProject(teamId, 'API')

    const [status] = addStatuses(other.id, ['started'])

    addTask(other, status?.id ?? '', users[OWNER].id)

    addTaskLink(first.id, second.id, 'blocks', users[OWNER].id)

    const response = await linkTasks(api, users[OWNER].id, {
      type: 'relates',
      taskKey: 'API-1',
    })

    const { links } = taskLinksResponseSchema.parse(response.body)

    expect(links.blocks.map(({ key }) => key)).toEqual(['WEB-2'])
    expect(links.relates.map(({ key }) => key)).toEqual(['API-1'])
  })
})
