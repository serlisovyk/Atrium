import { Logger, type INestApplication } from '@nestjs/common'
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
import { SOCKET_EVENT, TAB_ID_HEADER, WORKSPACE_ROLE } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { bearerOf, sendAs } from '@tests/support/http/bearer'
import { addProject, addProjectGuest, addStatus } from '@tests/support/seed/projects'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const WORKSPACE_PATH = '/api/v1/workspaces/team'

const STARTED_AT = new Date('2026-12-11T10:00:00.000Z')

let app: INestApplication
let jwtService: JwtService
let server: App

function send(
  method: 'post' | 'patch' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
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

function expectSavedFor(userId: string, taskId: string) {
  expect(db.taskTimers).toHaveLength(0)
  expect(db.timeEntries).toMatchObject([
    { authorId: userId, taskId, minutes: 30, note: '' },
  ])
}

describe('a timer that the server stops', () => {
  test('is saved when the project is archived, for everyone who runs one', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })
    addTaskTimer(task.id, users[ADMIN].id, { startedAt: STARTED_AT })

    const response = await send(
      'post',
      users[OWNER].id,
      `${WORKSPACE_PATH}/projects/WEB/archive`,
    )

    expect(response.status).toBe(200)
    expect(db.taskTimers).toHaveLength(0)
    expect(db.timeEntries.map(({ authorId }) => authorId).toSorted()).toEqual(
      [users[MEMBER].id, users[ADMIN].id].toSorted(),
    )
  })

  test('is left in another project when one is archived', async () => {
    const { teamId, users, task } = seedCommentedTask()

    const other = addProject(teamId, 'APP')
    const otherTask = addTask(other, addStatus(other.id, 'a').id, users[OWNER].id)

    addTaskTimer(task.id, users[MEMBER].id)
    addTaskTimer(otherTask.id, users[ADMIN].id)

    await send('post', users[OWNER].id, `${WORKSPACE_PATH}/projects/WEB/archive`)

    expect(db.taskTimers.map(({ taskId }) => taskId)).toEqual([otherTask.id])
  })

  test('is saved when its owner is removed from the workspace', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    const response = await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[MEMBER].id}`,
    )

    expect(response.status).toBe(204)
    expectSavedFor(users[MEMBER].id, task.id)
  })

  test('is saved when its owner leaves the workspace', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    const response = await send(
      'delete',
      users[MEMBER].id,
      `${WORKSPACE_PATH}/members/me`,
    )

    expect(response.status).toBe(204)
    expectSavedFor(users[MEMBER].id, task.id)
  })

  test('is saved when its owner becomes a guest, and kept for any other role change', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    await send(
      'patch',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[MEMBER].id}`,
      {
        role: ADMIN,
      },
    )

    expect(db.taskTimers).toHaveLength(1)

    const response = await send(
      'patch',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[MEMBER].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(200)
    expectSavedFor(users[MEMBER].id, task.id)
  })

  test('is saved when a guest is removed from the project', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    addTaskTimer(task.id, users[GUEST].id, { startedAt: STARTED_AT })

    const response = await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/projects/WEB/guests/${users[GUEST].id}`,
    )

    expect(response.status).toBe(204)
    expectSavedFor(users[GUEST].id, task.id)
  })

  test('is kept when someone else is removed from the workspace', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[MEMBER].id)

    await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[ADMIN].id}`,
    )

    expect(db.taskTimers).toHaveLength(1)
    expect(db.timeEntries).toHaveLength(0)
  })
})

describe('a stop of the server is part of the change that causes it', () => {
  test('a failing entry undoes the removal of a member: nothing is revoked, the timer runs on', async () => {
    const { users, task } = seedCommentedTask()

    const revoke = vi
      .spyOn(app.get(RealtimeService), 'revokeWorkspaceAccess')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })
    fakePrisma.timeEntry.createManyAndReturn.mockRejectedValueOnce(new Error('down'))

    const response = await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[MEMBER].id}`,
    )

    expect(response.status).toBe(500)
    expect(db.memberships.some(({ userId }) => userId === users[MEMBER].id)).toBe(
      true,
    )
    expect(db.taskTimers).toHaveLength(1)
    expect(revoke).not.toHaveBeenCalled()
  })

  test('the access of a removed member is revoked, and then the stop is announced', async () => {
    const { users, task } = seedCommentedTask()

    const order: string[] = []
    const realtime = app.get(RealtimeService)

    vi.spyOn(realtime, 'revokeWorkspaceAccess').mockImplementation(() => {
      order.push('revoke')
    })
    vi.spyOn(realtime, 'toUser').mockImplementation((_userId, event) => {
      order.push(event)
    })
    vi.spyOn(realtime, 'publishToProject').mockImplementation(() => undefined)
    vi.spyOn(realtime, 'publishResync').mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[MEMBER].id}`,
    )

    expect(order).toEqual(['revoke', SOCKET_EVENT.TIMER_STOPPED])
  })

  test('a failing entry undoes a leave, a role change to guest and the removal of a guest', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })
    addTaskTimer(task.id, users[GUEST].id, { startedAt: STARTED_AT })

    for (let call = 0; call < 3; call++) {
      fakePrisma.timeEntry.createManyAndReturn.mockRejectedValueOnce(
        new Error('down'),
      )
    }

    const left = await send(
      'delete',
      users[MEMBER].id,
      `${WORKSPACE_PATH}/members/me`,
    )
    const demoted = await send(
      'patch',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[MEMBER].id}`,
      { role: GUEST },
    )
    const removed = await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/projects/WEB/guests/${users[GUEST].id}`,
    )

    expect([left.status, demoted.status, removed.status]).toEqual([500, 500, 500])
    expect(db.taskTimers).toHaveLength(2)
    expect(db.projectGuests).toHaveLength(1)
    expect(
      db.memberships.find(({ userId }) => userId === users[MEMBER].id)?.role,
    ).toBe(MEMBER)
  })

  test('a failing entry keeps the project unarchived and sends no project:archived', async () => {
    const { users, task } = seedCommentedTask()

    const toWorkspace = vi
      .spyOn(app.get(RealtimeService), 'publishToWorkspace')
      .mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })
    fakePrisma.timeEntry.createManyAndReturn.mockRejectedValueOnce(new Error('down'))

    const response = await send(
      'post',
      users[OWNER].id,
      `${WORKSPACE_PATH}/projects/WEB/archive`,
    )

    expect(response.status).toBe(500)
    expect(db.projects[0]?.archivedAt).toBeNull()
    expect(db.taskTimers).toHaveLength(1)
    expect(toWorkspace).not.toHaveBeenCalled()
  })

  test('the stops of an archive are announced after it, to the person and the project', async () => {
    const { users, project, task } = seedCommentedTask()

    const realtime = app.get(RealtimeService)
    const toUser = vi.spyOn(realtime, 'toUser').mockImplementation(() => undefined)
    const toProject = vi
      .spyOn(realtime, 'publishToProject')
      .mockImplementation(() => undefined)

    vi.spyOn(realtime, 'publishToWorkspace').mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    await send('post', users[OWNER].id, `${WORKSPACE_PATH}/projects/WEB/archive`)

    expect(toUser).toHaveBeenCalledWith(
      users[MEMBER].id,
      SOCKET_EVENT.TIMER_STOPPED,
      {
        taskId: task.id,
        entry: expect.objectContaining({ minutes: 30 }),
      },
    )
    expect(toProject).toHaveBeenCalledWith(
      project.id,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      expect.objectContaining({ projectId: project.id, taskId: task.id }),
      null,
    )
  })

  test('a failure while announcing never fails the archive that is already saved', async () => {
    const { users, task } = seedCommentedTask()

    const logged = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    vi.spyOn(app.get(TimeEntriesService), 'presentMany').mockRejectedValue(
      new Error('down'),
    )
    vi.spyOn(app.get(RealtimeService), 'publishToWorkspace').mockImplementation(
      () => undefined,
    )

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    const response = await send(
      'post',
      users[OWNER].id,
      `${WORKSPACE_PATH}/projects/WEB/archive`,
    )

    expect(response.status).toBe(200)
    expect(db.projects[0]?.archivedAt).toBeInstanceOf(Date)
    expectSavedFor(users[MEMBER].id, task.id)
    expect(logged).toHaveBeenCalledOnce()
  })

  test('a failure while announcing never fails a removal that is saved and revoked', async () => {
    const { users, task } = seedCommentedTask()

    const logged = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)
    const revoke = vi
      .spyOn(app.get(RealtimeService), 'revokeWorkspaceAccess')
      .mockImplementation(() => undefined)

    vi.spyOn(app.get(TimeEntriesService), 'presentMany').mockRejectedValue(
      new Error('down'),
    )

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    const response = await send(
      'delete',
      users[OWNER].id,
      `${WORKSPACE_PATH}/members/${users[MEMBER].id}`,
    )

    expect(response.status).toBe(204)
    expect(revoke).toHaveBeenCalledOnce()
    expectSavedFor(users[MEMBER].id, task.id)
    expect(logged).toHaveBeenCalledOnce()
  })

  test('several stops are presented with one read of the authors', async () => {
    const { users, task } = seedCommentedTask()

    vi.spyOn(app.get(RealtimeService), 'publishToWorkspace').mockImplementation(
      () => undefined,
    )

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })
    addTaskTimer(task.id, users[ADMIN].id, { startedAt: STARTED_AT })
    fakePrisma.user.findMany.mockClear()

    await send('post', users[OWNER].id, `${WORKSPACE_PATH}/projects/WEB/archive`)

    expect(fakePrisma.user.findMany).toHaveBeenCalledTimes(1)
  })

  test('the entry of a server stop is sent with no tab id, so the tab of the admin does not skip it', async () => {
    const { users, project, task } = seedCommentedTask()

    const realtime = app.get(RealtimeService)
    const toProject = vi
      .spyOn(realtime, 'publishToProject')
      .mockImplementation(() => undefined)

    vi.spyOn(realtime, 'toUser').mockImplementation(() => undefined)
    vi.spyOn(realtime, 'publishToWorkspace').mockImplementation(() => undefined)

    addTaskTimer(task.id, users[MEMBER].id, { startedAt: STARTED_AT })

    await request(server)
      .post(`${WORKSPACE_PATH}/projects/WEB/archive`)
      .set('Authorization', await bearerOf(jwtService, users[OWNER].id))
      .set(TAB_ID_HEADER, crypto.randomUUID())

    expect(toProject).toHaveBeenCalledWith(
      project.id,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      { projectId: project.id, taskId: task.id, entry: expect.anything() },
      null,
    )
  })
})
