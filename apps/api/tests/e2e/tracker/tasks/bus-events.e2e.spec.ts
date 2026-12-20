import type { INestApplication } from '@nestjs/common'
import { Logger } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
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
import { UNKNOWN_ID, PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { linksPath, tasksPath } from '@tests/support/paths/tasks'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App
let emit: ReturnType<typeof spyOnBus>

function spyOnBus() {
  return vi.spyOn(app.get(EventEmitter2, { strict: false }), 'emitAsync')
}

function emitted(name: string): unknown[] {
  return emit.mock.calls
    .filter(([event]) => event === name)
    .map(([, payload]) => payload)
}

function emittedNames(): unknown[] {
  return emit.mock.calls.map(([event]) => event)
}

function as(
  userId: string,
  method: 'post' | 'patch' | 'delete',
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

function seedTasks() {
  const seeded = seedTaskProject()

  const [backlog, , started] = seeded.statuses

  const parent = addTask(seeded.project, backlog?.id ?? '', seeded.users[OWNER].id)

  const child = addTask(seeded.project, backlog?.id ?? '', seeded.users[OWNER].id, {
    parentId: parent.id,
  })

  return { ...seeded, parent, child, startedId: started?.id ?? '' }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  emit = spyOnBus()
})

afterEach(() => vi.restoreAllMocks())

describe('task events on the bus', () => {
  test('a created task is announced with its parent', async () => {
    const { users, project, parent } = seedTasks()

    const response = await as(users[OWNER].id, 'post', tasksPath(), {
      title: 'Plan',
      parentId: parent.id,
    })

    expect(response.status).toBe(201)
    expect(emitted(TASK_BUS_EVENT.CREATED)).toEqual([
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

    await as(users[OWNER].id, 'post', tasksPath(), { title: 'Plan' })

    expect(emitted(TASK_BUS_EVENT.CREATED)).toEqual([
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

    const response = await as(users[OWNER].id, 'post', tasksPath(), {
      title: 'Plan',
    })

    expect(response.status).toBe(201)
    expect(error).toHaveBeenCalledWith('socket down', expect.any(String))
  })

  test('announces nothing when the creation fails in its transaction', async () => {
    const { users } = seedTasks()

    const response = await as(users[OWNER].id, 'post', tasksPath(), {
      title: 'Plan',
      statusId: UNKNOWN_ID,
    })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(emittedNames()).toEqual([])
  })

  test('an edit names the old and the new parent, once each', async () => {
    const { users, project, parent, child } = seedTasks()

    const other = addTask(project, child.statusId, users[OWNER].id)

    const response = await as(
      users[OWNER].id,
      'patch',
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'),
      {
        parentId: other.id,
      },
    )

    expect(response.status).toBe(200)
    expect(emitted(TASK_BUS_EVENT.UPDATED)).toEqual([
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

    await as(users[OWNER].id, 'patch', tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'), {
      assigneeId: users[MEMBER].id,
      statusId: startedId,
    })

    await as(users[ADMIN].id, 'patch', tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'), {
      assigneeId: null,
    })

    expect(emitted(TASK_BUS_EVENT.UPDATED)).toEqual([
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

    await as(users[OWNER].id, 'patch', tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'), {
      title: 'New',
    })

    expect(emitted(TASK_BUS_EVENT.UPDATED)).toEqual([
      expect.objectContaining({ parentIds: [] }),
    ])
  })

  test('announces nothing when the edit fails in its transaction', async () => {
    const { users } = seedTasks()

    const response = await as(
      users[OWNER].id,
      'patch',
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
      {
        parentId: UNKNOWN_ID,
      },
    )

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(emittedNames()).toEqual([])
  })

  test('a move names the neighbours and, across columns, the parent', async () => {
    const { users, project, parent, child, startedId } = seedTasks()

    const backlogId = child.statusId

    const response = await as(
      users[OWNER].id,
      'post',
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2/move'),
      {
        statusId: startedId,
        beforeId: null,
        afterId: null,
      },
    )

    expect(response.status).toBe(200)
    expect(emitted(TASK_BUS_EVENT.MOVED)).toEqual([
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

    const response = await as(
      users[OWNER].id,
      'post',
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2/move'),
      {
        statusId: startedId,
        afterId: UNKNOWN_ID,
      },
    )

    expect(response.status).toBe(422)
    expect(emittedNames()).toEqual([])
  })

  test('a deletion lists the subtasks and the parent', async () => {
    const { users, project, parent, child } = seedTasks()

    const response = await as(
      users[OWNER].id,
      'delete',
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'),
    )

    expect(response.status).toBe(204)
    expect(emitted(TASK_BUS_EVENT.DELETED)).toEqual([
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

    await as(users[OWNER].id, 'delete', tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'))

    expect(emitted(TASK_BUS_EVENT.DELETED)).toEqual([
      expect.objectContaining({
        taskId: parent.id,
        subtaskIds: [child.id],
        parentIds: [],
      }),
    ])
  })

  test('announces nothing for a task that does not exist', async () => {
    const { users } = seedTasks()

    const response = await as(
      users[OWNER].id,
      'delete',
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/99'),
    )

    expect(response.status).toBe(404)
    expect(emittedNames()).toEqual([])
  })

  test('a link names both ends, and so does its removal', async () => {
    const { users, project, parent, child } = seedTasks()

    const response = await as(users[OWNER].id, 'post', linksPath(1), {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(201)

    const ends = {
      source: { projectId: project.id, key: PROJECT_KEY, taskId: parent.id },
      target: { projectId: project.id, key: PROJECT_KEY, taskId: child.id },
    }

    expect(emitted(TASK_BUS_EVENT.LINKED)).toEqual([ends])

    const removed = await as(
      users[OWNER].id,
      'delete',
      linksPath(1, `/${db.taskLinks[0]?.id}`),
    )

    expect(removed.status).toBe(204)
    expect(emitted(TASK_BUS_EVENT.UNLINKED)).toEqual([ends])
  })

  test('announces nothing for a link to itself', async () => {
    const { users } = seedTasks()

    const response = await as(users[OWNER].id, 'post', linksPath(1), {
      type: 'blocks',
      taskKey: 'WEB-1',
    })

    expect(response.status).toBe(422)
    expect(emittedNames()).toEqual([])
  })
})
