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
import { RealtimeService } from '@modules/realtime'
import { MEMBER_BUS_EVENT } from '@modules/workspaces/members'
import { spyOnBus, type BusSpy } from '../../../support/bus-events'
import { resetFakePrisma } from '../../../support/fake-prisma'
import { sendAs } from '../../../support/requests'
import { addProject, seedTeam as seedTeamOf } from '../../../support/seed'
import { createTestApp } from '../../../support/test-app'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MEMBERS_PATH = '/api/v1/workspaces/team/members'

let app: INestApplication
let jwtService: JwtService
let server: App
let bus: BusSpy
let teamId: string

function seedTeam() {
  const { teamId: id, users } = seedTeamOf('team')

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
    expect(bus.sentAsync(MEMBER_BUS_EVENT.ROLE_CHANGED)).toEqual([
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

    const project = addProject(teamId, 'WEB')

    await send('patch', users[OWNER].id, `${MEMBERS_PATH}/${users[MEMBER].id}`, {
      role: GUEST,
    })

    expect(bus.sentAsync(MEMBER_BUS_EVENT.ROLE_CHANGED)).toEqual([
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

    const project = addProject(teamId, 'WEB')

    const response = await send(
      'delete',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

    expect(response.status).toBe(204)
    expect(bus.sentAsync(MEMBER_BUS_EVENT.REMOVED)).toEqual([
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
    expect(bus.sentAsync(MEMBER_BUS_EVENT.REMOVED)).toEqual([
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
