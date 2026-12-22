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
import { WORKSPACE_ROLE } from '@atrium/shared'
import { PROJECT_BUS_EVENT, PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject, addProjectGuest, addStatus } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient
let bus: BusSpy

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('project events on the bus', () => {
  test('a created project is announced with its workspace', async () => {
    const { teamId, users } = seedTeam()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().projects, {
        name: 'Website',
        key: PROJECT_KEY,
      })

    expect(response.status).toBe(201)
    expect(bus.sent(PROJECT_BUS_EVENT.CREATED)).toEqual([
      {
        workspaceId: teamId,
        project: expect.objectContaining({ key: PROJECT_KEY, name: 'Website' }),
      },
    ])
  })

  test('announces nothing when the key is taken', async () => {
    const { teamId, users } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().projects, {
        name: 'Website',
        key: PROJECT_KEY,
      })

    expect(response.status).toBe(409)
    expect(bus.isSilent()).toBe(true)
  })

  test('an update is announced', async () => {
    const { teamId, users } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().root, {
        name: 'Site',
      })

    expect(response.status).toBe(200)
    expect(bus.sent(PROJECT_BUS_EVENT.UPDATED)).toEqual([
      {
        workspaceId: teamId,
        project: expect.objectContaining({ key: PROJECT_KEY, name: 'Site' }),
      },
    ])
  })

  test('announces nothing for an invalid update', async () => {
    const { teamId, users } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().root, {
        name: '',
      })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('an archive and a restore are announced', async () => {
    const { teamId, users } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    await api.as(users[OWNER].id).post(API_ROUTES.workspace().project().archive)

    await api.as(users[OWNER].id).post(API_ROUTES.workspace().project().restore)

    expect(bus.sent(PROJECT_BUS_EVENT.ARCHIVED)).toEqual([
      {
        workspaceId: teamId,
        project: expect.objectContaining({ key: PROJECT_KEY }),
      },
    ])
    expect(bus.sent(PROJECT_BUS_EVENT.RESTORED)).toEqual([
      {
        workspaceId: teamId,
        project: expect.objectContaining({ key: PROJECT_KEY }),
      },
    ])
  })

  test('announces nothing when the project is already archived', async () => {
    const { teamId, users } = seedTeam()

    addProject(teamId, PROJECT_KEY, { archivedAt: new Date() })

    await api.as(users[OWNER].id).post(API_ROUTES.workspace().project().archive)

    expect(bus.isSilent()).toBe(true)
  })

  test('a deletion names who loses the project and waits for the listeners', async () => {
    const { teamId, users } = seedTeam()

    const project = addProject(teamId, PROJECT_KEY)

    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().root, {
        key: PROJECT_KEY,
      })

    expect(response.status).toBe(204)

    expect(bus.sent(PROJECT_BUS_EVENT.DELETED)).toEqual([
      {
        workspaceId: teamId,
        projectId: project.id,
        userIds: expect.arrayContaining([users[OWNER].id, users[GUEST].id]),
        iconFileId: null,
      },
    ])
  })

  test('announces no deletion when the key does not match', async () => {
    const { teamId, users } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().root, {
        key: 'API',
      })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('a deletion discards the running timers first', async () => {
    const { teamId, users } = seedTeam()

    const project = addProject(teamId, PROJECT_KEY)

    const status = addStatus(project.id, 'a')

    const task = addTask(project, status.id, users[OWNER].id)

    addTaskTimer(task.id, users[MEMBER].id)

    await api.as(users[OWNER].id).delete(API_ROUTES.workspace().project().root, {
      key: PROJECT_KEY,
    })

    expect(bus.emitAsync).toHaveBeenCalledWith('timer.discarded', {
      userId: users[MEMBER].id,
      taskId: task.id,
    })
  })
})

describe('project guest events on the bus', () => {
  test('a removed guest is announced and waits for the listeners', async () => {
    const { teamId, users } = seedTeam()

    const project = addProject(teamId, PROJECT_KEY)

    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(204)
    expect(bus.sent(PROJECT_GUEST_BUS_EVENT.REMOVED)).toEqual([
      {
        workspaceId: teamId,
        projectId: project.id,
        userId: users[GUEST].id,
        resyncProjectIds: [],
      },
    ])
  })

  test('announces nothing when the person is not a guest of the project', async () => {
    const { teamId, users } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })
})
