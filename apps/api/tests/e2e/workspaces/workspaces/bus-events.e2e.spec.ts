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
import { WORKSPACE_ROLE } from '@atrium/shared'
import { WORKSPACE_BUS_EVENT } from '@modules/workspaces/workspaces'
import { spyOnBus, type BusSpy } from '../../../support/bus-events'
import { resetFakePrisma } from '../../../support/fake-prisma'
import { sendAs } from '../../../support/requests'
import { addProject, seedTeam as seedTeamOf } from '../../../support/seed'
import { createTestApp } from '../../../support/test-app'

const { OWNER, ADMIN } = WORKSPACE_ROLE

const NAME = 'Our Team'

const WORKSPACE_PATH = '/api/v1/workspaces/team'

let app: INestApplication
let jwtService: JwtService
let server: App
let bus: BusSpy

function remove(userId: string, body: object) {
  return sendAs(server, jwtService, 'delete', userId, WORKSPACE_PATH, body)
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

describe('workspace events on the bus', () => {
  test('a deletion names every member and project and waits for the listeners', async () => {
    const { teamId, users } = seedTeamOf('team', NAME)

    const project = addProject(teamId, 'WEB')

    const response = await remove(users[OWNER].id, { name: NAME })

    expect(response.status).toBe(204)

    expect(bus.sentAsync(WORKSPACE_BUS_EVENT.DELETED)).toEqual([
      {
        workspaceId: teamId,
        userIds: expect.arrayContaining([users[OWNER].id, users[ADMIN].id]),
        projectIds: [project.id],
      },
    ])
  })

  test('announces nothing when the name does not match', async () => {
    const { users } = seedTeamOf('team', NAME)

    const response = await remove(users[OWNER].id, { name: 'Other' })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('announces nothing when the caller is not the owner', async () => {
    const { users } = seedTeamOf('team', NAME)

    const response = await remove(users[ADMIN].id, { name: NAME })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})
