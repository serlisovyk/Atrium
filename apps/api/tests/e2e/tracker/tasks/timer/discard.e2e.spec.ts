import type { INestApplication } from '@nestjs/common'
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
import { SOCKET_EVENT, WORKSPACE_ROLE } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

const WORKSPACE_PATH = '/api/v1/workspaces/team'

let app: INestApplication
let jwtService: JwtService
let server: App

function send(method: 'delete', userId: string, path: string, body?: object) {
  return sendAs(server, jwtService, method, userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

afterEach(() => vi.restoreAllMocks())

describe('a timer that is discarded', () => {
  test('stops with its deleted task and with its subtasks, saving the time, and its owners are told', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const toUser = vi
      .spyOn(app.get(RealtimeService), 'toUser')
      .mockImplementation(() => undefined)

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: task.id,
    })
    const kept = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskTimer(task.id, users[MEMBER].id)
    addTaskTimer(subtask.id, users[ADMIN].id)
    addTaskTimer(kept.id, users[OWNER].id)

    const response = await send(
      'delete',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${task.number}`),
    )

    expect(response.status).toBe(204)
    expect(db.taskTimers.map(({ taskId }) => taskId)).toEqual([kept.id])
    expect(db.timeEntries).toMatchObject([
      { authorId: users[MEMBER].id, taskId: task.id },
      { authorId: users[ADMIN].id, taskId: subtask.id },
    ])
    expect(toUser.mock.calls).toMatchObject([
      [
        users[MEMBER].id,
        SOCKET_EVENT.TIMER_STOPPED,
        { taskId: task.id, entry: { taskId: task.id } },
      ],
      [
        users[ADMIN].id,
        SOCKET_EVENT.TIMER_STOPPED,
        { taskId: subtask.id, entry: { taskId: subtask.id } },
      ],
    ])
  })

  test('goes with its deleted project, without an entry, and its owner is told', async () => {
    const { users, task } = seedCommentedTask()

    const toUser = vi
      .spyOn(app.get(RealtimeService), 'toUser')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id)

    const response = await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/projects/WEB`,
      { key: PROJECT_KEY },
    )

    expect(response.status).toBe(204)
    expect(db.taskTimers).toHaveLength(0)
    expect(db.timeEntries).toHaveLength(0)
    expect(toUser).toHaveBeenCalledWith(
      users[MEMBER].id,
      SOCKET_EVENT.TIMER_STOPPED,
      {
        taskId: task.id,
        entry: null,
      },
    )
  })

  test('tells nobody when the delete is refused', async () => {
    const { users, task } = seedCommentedTask()

    const toUser = vi
      .spyOn(app.get(RealtimeService), 'toUser')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id)

    const response = await send(
      'delete',
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${task.number}`),
    )

    expect(response.status).toBe(403)
    expect(toUser).not.toHaveBeenCalled()
  })
})
