import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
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
import {
  SOCKET_EVENT,
  stopTimerResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { seedCommentedTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'

const { OWNER, MEMBER } = WORKSPACE_ROLE

const STOP_PATH = '/api/v1/timer/stop'

let app: INestApplication
let jwtService: JwtService
let server: App

function stop(userId: string) {
  return sendAs(server, jwtService, 'post', userId, STOP_PATH)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-11T10:30:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('POST /api/v1/timer/stop', () => {
  test('stops the timer and logs the minutes as an entry of the caller', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id, {
      startedAt: new Date('2026-12-11T10:05:00.000Z'),
    })

    const response = await stop(users[MEMBER].id)

    expect(response.status).toBe(200)
    expect(stopTimerResponseSchema.parse(response.body).entry).toMatchObject({
      taskId: task.id,
      author: { id: users[MEMBER].id, name: 'Mia' },
      date: '2026-12-11',
      minutes: 25,
      note: '',
    })
    expect(db.taskTimers).toHaveLength(0)
    expect(db.timeEntries).toHaveLength(1)
  })

  test('answers a null entry for a timer under a minute and still removes it', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id, {
      startedAt: new Date('2026-12-11T10:29:30.000Z'),
    })

    const response = await stop(users[MEMBER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ entry: null })
    expect(db.taskTimers).toHaveLength(0)
    expect(db.timeEntries).toHaveLength(0)
  })

  test('does not cut a timer that ran for days', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id, {
      startedAt: new Date('2026-12-08T10:30:00.000Z'),
    })

    const response = await stop(users[MEMBER].id)

    expect(stopTimerResponseSchema.parse(response.body).entry?.minutes).toBe(
      3 * 24 * 60,
    )
  })

  test('answers 404 when nothing runs, and leaves the timer of someone else', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[OWNER].id)

    const response = await stop(users[MEMBER].id)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(db.taskTimers).toHaveLength(1)
  })

  test('answers 404 to the second stop', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id)

    const first = await stop(users[MEMBER].id)
    const second = await stop(users[MEMBER].id)

    expect([first.status, second.status]).toEqual([200, 404])
    expect(db.timeEntries).toHaveLength(1)
  })

  test('tells the tabs of the person and the project room about the entry', async () => {
    const { users, project, task } = seedCommentedTask()

    const realtime = app.get(RealtimeService)
    const toUser = vi.spyOn(realtime, 'toUser').mockImplementation(() => undefined)
    const toProject = vi
      .spyOn(realtime, 'publishToProject')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id)

    const response = await stop(users[MEMBER].id)

    const { entry } = stopTimerResponseSchema.parse(response.body)

    expect(toUser).toHaveBeenCalledWith(
      users[MEMBER].id,
      SOCKET_EVENT.TIMER_STOPPED,
      {
        taskId: task.id,
        entry,
      },
    )
    expect(toProject).toHaveBeenCalledWith(
      project.id,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      { projectId: project.id, taskId: task.id, entry },
    )
  })

  test('keeps the timer and sends nothing when the entry cannot be saved', async () => {
    const { users, task } = seedCommentedTask()

    const toUser = vi
      .spyOn(app.get(RealtimeService), 'toUser')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id)
    fakePrisma.timeEntry.create.mockRejectedValueOnce(new Error('down'))

    const response = await stop(users[MEMBER].id)

    expect(response.status).toBe(500)
    expect(db.taskTimers).toHaveLength(1)
    expect(db.timeEntries).toHaveLength(0)
    expect(toUser).not.toHaveBeenCalled()
  })

  test('answers 404 when the timer is gone between the read and the stop', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id)

    fakePrisma.taskTimer.deleteMany.mockImplementationOnce(() => {
      db.taskTimers.length = 0

      return Promise.resolve({ count: 0 })
    })

    const response = await stop(users[MEMBER].id)

    expect(response.status).toBe(404)
    expect(db.timeEntries).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).post(STOP_PATH)

    expect(response.status).toBe(401)
  })
})
