import { Logger, type INestApplication } from '@nestjs/common'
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
import { MEMBER_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { sendAs } from '@tests/support/http/bearer'
import { addProject } from '@tests/support/seed/projects'
import { seedTeam as seedTeamOf } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MEMBERS_PATH = '/api/v1/workspaces/team/members'

let app: INestApplication
let jwtService: JwtService
let server: App
let bus: BusSpy
let teamId: string

function seedTeam() {
  const { teamId: id, users } = seedTeamOf(TEAM_SLUG)

  teamId = id

  return users
}

function send(
  method: 'patch' | 'delete',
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
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('member events on the bus', () => {
  test('a role change keeps the rooms and waits for the listeners', async () => {
    const users = seedTeam()

    const response = await send(
      'patch',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
      { role: ADMIN },
    )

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
    const users = seedTeam()

    const project = addProject(teamId, PROJECT_KEY)

    await send('patch', users[OWNER].id, `${MEMBERS_PATH}/${users[MEMBER].id}`, {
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
    const users = seedTeam()

    const response = await send(
      'patch',
      users[MEMBER].id,
      `${MEMBERS_PATH}/${users[ADMIN].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(403)
    expect(bus.isSilent()).toBe(true)
  })

  test('a removal names the projects whose rooms the person leaves', async () => {
    const users = seedTeam()

    const project = addProject(teamId, PROJECT_KEY)

    const response = await send(
      'delete',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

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
    const users = seedTeam()

    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    vi.spyOn(app.get(RealtimeService), 'revokeWorkspaceAccess').mockImplementation(
      () => {
        throw new Error('socket down')
      },
    )

    const response = await send(
      'delete',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

    expect(response.status).toBe(204)
    expect(error).toHaveBeenCalledWith('socket down', expect.any(String))
  })

  test('leaving is a removal by the person themselves', async () => {
    const users = seedTeam()

    const response = await send('delete', users[MEMBER].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(204)
    expect(bus.sent(MEMBER_BUS_EVENT.REMOVED)).toEqual([
      expect.objectContaining({
        userId: users[MEMBER].id,
        actorId: users[MEMBER].id,
      }),
    ])
  })

  test('announces nothing when the owner tries to leave', async () => {
    const users = seedTeam()

    const response = await send('delete', users[OWNER].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(409)
    expect(bus.isSilent()).toBe(true)
  })

  test('announces nothing when a removal is forbidden', async () => {
    const users = seedTeam()

    const response = await send(
      'delete',
      users[MEMBER].id,
      `${MEMBERS_PATH}/${users[ADMIN].id}`,
    )

    expect(response.status).toBe(403)
    expect(bus.isSilent()).toBe(true)
  })
})
