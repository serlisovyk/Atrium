import type { INestApplication } from '@nestjs/common'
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
  startTimerResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { createError } from '@tests/support/fake-prisma/engine/errors'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const BODY = { date: '2026-12-11' }

let app: INestApplication
let api: ApiClient

function start(
  userId: string,
  body: object = BODY,
  path = API_ROUTES.workspace().project().task().timer,
) {
  return api.as(userId).post(path, body)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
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

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/timer', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets a %s start a timer on any task of the project',
    async (role) => {
      const { users, project, task } = seedCommentedTask()

      const response = await start(users[role].id)

      expect(response.status).toBe(200)
      expect(startTimerResponseSchema.parse(response.body)).toEqual({
        timer: {
          id: expect.any(String),
          startedAt: '2026-12-11T10:30:00.000Z',
          date: '2026-12-11',
          task: {
            id: task.id,
            number: task.number,
            title: task.title,
            projectId: project.id,
            projectKey: PROJECT_KEY,
            workspaceSlug: TEAM_SLUG,
          },
        },
        entry: null,
      })
      expect(db.taskTimers).toMatchObject([{ userId: users[role].id }])
    },
  )

  test('lets a guest start it on the task they are the assignee of', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    task.assigneeId = users[GUEST].id

    const response = await start(users[GUEST].id)

    expect(response.status).toBe(200)
  })

  test('answers 403 to a guest on a task of someone else', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    task.assigneeId = users[MEMBER].id

    const response = await start(users[GUEST].id)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.taskTimers).toHaveLength(0)
  })

  test('saves the timer of another task as an entry, and moves the timer', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskTimer(task.id, users[MEMBER].id, {
      startedAt: new Date('2026-12-11T10:25:00.000Z'),
    })

    const response = await start(
      users[MEMBER].id,
      { date: '2026-12-11' },
      API_ROUTES.workspace().project().task(other.number).timer,
    )

    const { timer, entry } = startTimerResponseSchema.parse(response.body)

    expect(timer.task.id).toBe(other.id)
    expect(entry).toMatchObject({ taskId: task.id, minutes: 5, note: '' })
    expect(db.taskTimers).toMatchObject([{ taskId: other.id }])
    expect(db.timeEntries).toMatchObject([
      { taskId: task.id, authorId: users[MEMBER].id, minutes: 5 },
    ])
  })

  test('tells the tabs of the person about the stop of the old task and then the start', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const realtime = app.get(RealtimeService)
    const toUser = vi.spyOn(realtime, 'toUser').mockImplementation(() => undefined)
    const toProject = vi
      .spyOn(realtime, 'publishToProject')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id, {
      startedAt: new Date('2026-12-11T10:00:00.000Z'),
    })

    const response = await start(
      users[MEMBER].id,
      BODY,
      API_ROUTES.workspace().project().task(other.number).timer,
    )

    const { timer, entry } = startTimerResponseSchema.parse(response.body)

    expect(toUser.mock.calls).toEqual([
      [users[MEMBER].id, SOCKET_EVENT.TIMER_STOPPED, { taskId: task.id, entry }],
      [users[MEMBER].id, SOCKET_EVENT.TIMER_STARTED, { timer }],
    ])
    expect(toProject).toHaveBeenCalledWith(
      project.id,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      { projectId: project.id, taskId: task.id, entry },
    )
  })

  test('sends no event when the timer already runs on the task', async () => {
    const { users, task } = seedCommentedTask()

    const toUser = vi
      .spyOn(app.get(RealtimeService), 'toUser')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id)

    await start(users[MEMBER].id)

    expect(toUser).not.toHaveBeenCalled()
  })

  test('makes no entry for a timer under a minute, and still switches', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskTimer(task.id, users[MEMBER].id, {
      startedAt: new Date('2026-12-11T10:29:30.000Z'),
    })

    const response = await start(
      users[MEMBER].id,
      BODY,
      API_ROUTES.workspace().project().task(other.number).timer,
    )

    expect(startTimerResponseSchema.parse(response.body).entry).toBeNull()
    expect(db.taskTimers).toMatchObject([{ taskId: other.id }])
    expect(db.timeEntries).toHaveLength(0)
  })

  test('answers 200 with the same timer when a concurrent start of the same task wins the race', async () => {
    const { users, task } = seedCommentedTask()

    const rival = addTaskTimer(task.id, users[MEMBER].id).id

    fakePrisma.taskTimer.findUnique.mockImplementationOnce(() =>
      Promise.resolve(null),
    )

    const response = await start(users[MEMBER].id)

    expect(response.status).toBe(200)
    expect(startTimerResponseSchema.parse(response.body).timer.id).toBe(rival)
    expect(db.taskTimers).toHaveLength(1)
  })

  test('switches normally when a concurrent start of another task wins the race', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskTimer(other.id, users[MEMBER].id, {
      startedAt: new Date('2026-12-11T10:20:00.000Z'),
    })

    fakePrisma.taskTimer.findUnique.mockImplementationOnce(() =>
      Promise.resolve(null),
    )

    const response = await start(users[MEMBER].id)

    const { timer, entry } = startTimerResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(timer.task.id).toBe(task.id)
    expect(entry).toMatchObject({ taskId: other.id, minutes: 10 })
    expect(db.taskTimers).toHaveLength(1)
  })

  test('answers 409 CONFLICT when the start still conflicts after the retry', async () => {
    const { users } = seedCommentedTask()

    for (let attempt = 0; attempt < 2; attempt++) {
      fakePrisma.taskTimer.create.mockImplementationOnce(() =>
        Promise.reject(createError('P2002', 'Unique constraint failed')),
      )
    }

    const response = await start(users[MEMBER].id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('CONFLICT')
    expect(db.taskTimers).toHaveLength(0)
  })

  test('answers 409 and keeps no timer when the project is archived while the start runs', async () => {
    const { users, project, task } = seedCommentedTask()

    fakePrisma.taskTimer.findUnique.mockImplementationOnce(() => {
      project.archivedAt = new Date()

      return Promise.resolve(null)
    })

    const response = await start(users[MEMBER].id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.taskTimers).toHaveLength(0)
    expect(task.id).toBeDefined()
  })

  test('changes nothing when the timer already runs on the task', async () => {
    const { users, task } = seedCommentedTask()

    const running = addTaskTimer(task.id, users[MEMBER].id)

    const response = await start(users[MEMBER].id)

    expect(response.status).toBe(200)
    expect(startTimerResponseSchema.parse(response.body).timer.id).toBe(running.id)
    expect(response.body).toMatchObject({ entry: null })
    expect(db.timeEntries).toHaveLength(0)
  })

  test('keeps the timers of two people apart', async () => {
    const { users } = seedCommentedTask()

    await start(users[MEMBER].id)
    await start(users[ADMIN].id)

    expect(db.taskTimers.map(({ userId }) => userId).toSorted()).toEqual(
      [users[MEMBER].id, users[ADMIN].id].toSorted(),
    )
  })

  test('answers 409 for an archived project', async () => {
    const { users, project } = seedCommentedTask()

    project.archivedAt = new Date()

    const response = await start(users[MEMBER].id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.taskTimers).toHaveLength(0)
  })

  test.each([
    ['the day is missing', {}],
    ['the day is not a calendar day', { date: '2026-02-30' }],
    ['the day has a time', { date: '2026-12-11T10:00:00Z' }],
    ['the day is a number', { date: 5 }],
  ])('answers 400 when %s', async (_name, body) => {
    const { users } = seedCommentedTask()

    const response = await start(users[MEMBER].id, body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(db.taskTimers).toHaveLength(0)
  })

  test('answers 400 for a malformed task number', async () => {
    const { users } = seedCommentedTask()

    const response = await start(
      users[MEMBER].id,
      BODY,
      API_ROUTES.workspace().project().task(1).timer.replace('/1/', '/abc/'),
    )

    expect(response.status).toBe(400)
  })

  test('answers 404 to a guest who was not added, and to someone outside the workspace', async () => {
    const { users } = seedCommentedTask()

    const guest = await start(users[GUEST].id)
    const stranger = await start(addUser('Eve').id)

    expect([guest.status, stranger.status]).toEqual([404, 404])
    expect(db.taskTimers).toHaveLength(0)
  })

  test('answers 404 for a task that does not exist and for another workspace', async () => {
    const { users } = seedCommentedTask()

    const missing = await start(
      users[OWNER].id,
      BODY,
      API_ROUTES.workspace().project().task(99).timer,
    )
    const foreign = await start(
      users[OWNER].id,
      BODY,
      API_ROUTES.workspace('other').project().task(1).timer,
    )

    expect([missing.status, foreign.status]).toEqual([404, 404])
  })

  test('answers 404 for a task of another project', async () => {
    const { users } = seedCommentedTask()

    const response = await start(
      users[OWNER].id,
      BODY,
      API_ROUTES.workspace().project('APP').task(1).timer,
    )

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedCommentedTask()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().task().timer,
      BODY,
    )

    expect(response.status).toBe(401)
  })
})
