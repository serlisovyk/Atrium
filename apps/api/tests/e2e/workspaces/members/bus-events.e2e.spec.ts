import { Logger, type INestApplication } from '@nestjs/common'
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
import { MEMBER_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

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

describe('member events on the bus', () => {
  test('a role change keeps the rooms and waits for the listeners', async () => {
    const { teamId, users } = seedTeam()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().members(users[MEMBER].id), { role: ADMIN })

    expect(response.status).toBe(200)
    expect(bus.sent(MEMBER_BUS_EVENT.ROLE_CHANGED)).toEqual([
      {
        workspaceId: teamId,
        userId: users[MEMBER].id,
        resyncProjectIds: [],
        isAccessRevoked: false,
        projectIds: [],
      },
    ])
  })

  test('a member who becomes a guest loses the rooms of every project', async () => {
    const { teamId, users } = seedTeam()

    const project = addProject(teamId, PROJECT_KEY)

    await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().members(users[MEMBER].id), {
        role: GUEST,
      })

    expect(bus.sent(MEMBER_BUS_EVENT.ROLE_CHANGED)).toEqual([
      expect.objectContaining({
        userId: users[MEMBER].id,
        isAccessRevoked: true,
        projectIds: [project.id],
      }),
    ])
  })

  test('announces nothing when the role change is forbidden', async () => {
    const { users } = seedTeam()

    const response = await api
      .as(users[MEMBER].id)
      .patch(API_ROUTES.workspace().members(users[ADMIN].id), { role: GUEST })

    expect(response.status).toBe(403)
    expect(bus.isSilent()).toBe(true)
  })

  test('a removal names the projects whose rooms the person leaves', async () => {
    const { teamId, users } = seedTeam()

    const project = addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().members(users[MEMBER].id))

    expect(response.status).toBe(204)
    expect(bus.sent(MEMBER_BUS_EVENT.REMOVED)).toEqual([
      {
        workspaceId: teamId,
        userId: users[MEMBER].id,
        actorId: users[OWNER].id,
        resyncProjectIds: [],
        projectIds: [project.id],
      },
    ])
  })

  test('answers a removal and logs the error of a revocation that throws', async () => {
    const { users } = seedTeam()

    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    vi.spyOn(app.get(RealtimeService), 'revokeWorkspaceAccess').mockImplementation(
      () => {
        throw new Error('socket down')
      },
    )

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().members(users[MEMBER].id))

    expect(response.status).toBe(204)
    expect(error).toHaveBeenCalledWith('socket down', expect.any(String))
  })

  test('leaving is a removal by the person themselves', async () => {
    const { users } = seedTeam()

    const response = await api
      .as(users[MEMBER].id)
      .delete(API_ROUTES.workspace().members('me'))

    expect(response.status).toBe(204)
    expect(bus.sent(MEMBER_BUS_EVENT.REMOVED)).toEqual([
      expect.objectContaining({
        userId: users[MEMBER].id,
        actorId: users[MEMBER].id,
      }),
    ])
  })

  test('announces nothing when the owner tries to leave', async () => {
    const { users } = seedTeam()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().members('me'))

    expect(response.status).toBe(409)
    expect(bus.isSilent()).toBe(true)
  })

  test('announces nothing when a removal is forbidden', async () => {
    const { users } = seedTeam()

    const response = await api
      .as(users[MEMBER].id)
      .delete(API_ROUTES.workspace().members(users[ADMIN].id))

    expect(response.status).toBe(403)
    expect(bus.isSilent()).toBe(true)
  })
})
