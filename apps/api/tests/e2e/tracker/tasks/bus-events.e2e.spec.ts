import type { INestApplication } from '@nestjs/common'
import { Logger } from '@nestjs/common'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { TASK_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient
let bus: BusSpy

function emittedNames(): unknown[] {
  return bus.emitAsync.mock.calls.map(([event]) => event)
}

function seedTasks() {
  const taskProject = seedTaskProject()

  const [backlog, , started] = taskProject.statuses

  const parent = addTask(
    taskProject.project,
    backlog?.id ?? '',
    taskProject.users[OWNER].id,
  )

  const child = addTask(
    taskProject.project,
    backlog?.id ?? '',
    taskProject.users[OWNER].id,
    {
      parentId: parent.id,
    },
  )

  return { ...taskProject, parent, child, startedId: started?.id ?? '' }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('task events on the bus', () => {
  test('a created task is announced with its parent', async () => {
    const { users, project, parent } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().tasks(), {
        title: 'Plan',
        parentId: parent.id,
      })

    expect(response.status).toBe(201)
    expect(bus.sent(TASK_BUS_EVENT.CREATED)).toEqual([
      {
        projectId: project.id,
        key: PROJECT_KEY,
        task: expect.objectContaining({ key: 'WEB-3', title: 'Plan' }),
        parentIds: [parent.id],
      },
    ])
  })

  test('announces a created task without a parent with no parent ids', async () => {
    const { users } = seedTasks()

    await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().tasks(), { title: 'Plan' })

    expect(bus.sent(TASK_BUS_EVENT.CREATED)).toEqual([
      expect.objectContaining({ parentIds: [] }),
    ])
  })

  test('answers a created task and logs the error of a listener that throws', async () => {
    const { users } = seedTasks()

    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    vi.spyOn(app.get(RealtimeService), 'publishToProject').mockImplementation(() => {
      throw new Error('socket down')
    })

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().tasks(), {
        title: 'Plan',
      })

    expect(response.status).toBe(201)
    expect(error).toHaveBeenCalledWith('socket down', expect.any(String))
  })

  test('announces nothing when the creation fails in its transaction', async () => {
    const { users } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().tasks(), {
        title: 'Plan',
        statusId: UNKNOWN_ID,
      })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(emittedNames()).toEqual([])
  })

  test('an edit names the old and the new parent, once each', async () => {
    const { users, project, parent, child } = seedTasks()

    const other = addTask(project, child.statusId, users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().tasks(2), {
        parentId: other.id,
      })

    expect(response.status).toBe(200)
    expect(bus.sent(TASK_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        key: PROJECT_KEY,
        task: expect.objectContaining({ key: 'WEB-2' }),
        parentIds: [parent.id, other.id],
        movedSubtasks: 0,
        actorId: users[OWNER].id,
        priorStatusId: child.statusId,
        priorAssigneeId: null,
      },
    ])
  })

  test('an edit carries the assignee and the status it replaced', async () => {
    const { users, startedId, child } = seedTasks()

    const backlogId = child.statusId

    await api.as(users[OWNER].id).patch(API_ROUTES.workspace().project().tasks(2), {
      assigneeId: users[MEMBER].id,
      statusId: startedId,
    })

    await api.as(users[ADMIN].id).patch(API_ROUTES.workspace().project().tasks(2), {
      assigneeId: null,
    })

    expect(bus.sent(TASK_BUS_EVENT.UPDATED)).toEqual([
      expect.objectContaining({
        actorId: users[OWNER].id,
        priorStatusId: backlogId,
        priorAssigneeId: null,
        task: expect.objectContaining({
          assigneeId: users[MEMBER].id,
          statusId: startedId,
        }),
      }),
      expect.objectContaining({
        actorId: users[ADMIN].id,
        priorStatusId: startedId,
        priorAssigneeId: users[MEMBER].id,
      }),
    ])
  })

  test('an edit of the title alone leaves the parents out', async () => {
    const { users } = seedTasks()

    await api.as(users[OWNER].id).patch(API_ROUTES.workspace().project().tasks(2), {
      title: 'New',
    })

    expect(bus.sent(TASK_BUS_EVENT.UPDATED)).toEqual([
      expect.objectContaining({ parentIds: [] }),
    ])
  })

  test('announces nothing when the edit fails in its transaction', async () => {
    const { users } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().tasks(1), {
        parentId: UNKNOWN_ID,
      })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(emittedNames()).toEqual([])
  })

  test('a move names the neighbours and, across columns, the parent', async () => {
    const { users, project, parent, child, startedId } = seedTasks()

    const backlogId = child.statusId

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().task(2).move, {
        statusId: startedId,
        beforeId: null,
        afterId: null,
      })

    expect(response.status).toBe(200)
    expect(bus.sent(TASK_BUS_EVENT.MOVED)).toEqual([
      {
        projectId: project.id,
        key: PROJECT_KEY,
        task: expect.objectContaining({ id: child.id }),
        beforeId: null,
        afterId: null,
        parentIds: [parent.id],
        actorId: users[OWNER].id,
        priorStatusId: backlogId,
        priorAssigneeId: null,
      },
    ])
  })

  test('announces nothing when the move fails in its transaction', async () => {
    const { users, startedId } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().task(2).move, {
        statusId: startedId,
        afterId: UNKNOWN_ID,
      })

    expect(response.status).toBe(422)
    expect(emittedNames()).toEqual([])
  })

  test('a deletion lists the subtasks and the parent', async () => {
    const { users, project, parent, child } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().tasks(2))

    expect(response.status).toBe(204)
    expect(bus.sent(TASK_BUS_EVENT.DELETED)).toEqual([
      {
        projectId: project.id,
        key: PROJECT_KEY,
        taskId: child.id,
        subtaskIds: [],
        parentIds: [parent.id],
      },
    ])
  })

  test('a deletion of a parent lists its subtasks', async () => {
    const { users, parent, child } = seedTasks()

    await api.as(users[OWNER].id).delete(API_ROUTES.workspace().project().tasks(1))

    expect(bus.sent(TASK_BUS_EVENT.DELETED)).toEqual([
      expect.objectContaining({
        taskId: parent.id,
        subtaskIds: [child.id],
        parentIds: [],
      }),
    ])
  })

  test('announces nothing for a task that does not exist', async () => {
    const { users } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().tasks(99))

    expect(response.status).toBe(404)
    expect(emittedNames()).toEqual([])
  })

  test('a link names both ends, and so does its removal', async () => {
    const { users, project, parent, child } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().task().links(), {
        type: 'blocks',
        taskKey: 'WEB-2',
      })

    expect(response.status).toBe(201)

    const ends = {
      source: { projectId: project.id, key: PROJECT_KEY, taskId: parent.id },
      target: { projectId: project.id, key: PROJECT_KEY, taskId: child.id },
    }

    expect(bus.sent(TASK_BUS_EVENT.LINKED)).toEqual([ends])

    const removeResponse = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().task().links(db.taskLinks[0]?.id))

    expect(removeResponse.status).toBe(204)
    expect(bus.sent(TASK_BUS_EVENT.UNLINKED)).toEqual([ends])
  })

  test('announces nothing for a link to itself', async () => {
    const { users } = seedTasks()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().task().links(), {
        type: 'blocks',
        taskKey: 'WEB-1',
      })

    expect(response.status).toBe(422)
    expect(emittedNames()).toEqual([])
  })
})
