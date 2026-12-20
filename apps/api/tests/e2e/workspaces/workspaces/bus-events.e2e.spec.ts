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
import { WORKSPACE_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { sendAs } from '@tests/support/http/bearer'
import { addProject } from '@tests/support/seed/projects'
import { seedTeam as seedTeamOf } from '@tests/support/seed/workspaces'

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
    const { teamId, users } = seedTeamOf(TEAM_SLUG, NAME)

    const project = addProject(teamId, PROJECT_KEY)

    const response = await remove(users[OWNER].id, { name: NAME })

    expect(response.status).toBe(204)

    expect(bus.sent(WORKSPACE_BUS_EVENT.DELETED)).toEqual([
      {
        workspaceId: teamId,
        userIds: expect.arrayContaining([users[OWNER].id, users[ADMIN].id]),
        projectIds: [project.id],
      },
    ])
  })

  test('announces nothing when the name does not match', async () => {
    const { users } = seedTeamOf(TEAM_SLUG, NAME)

    const response = await remove(users[OWNER].id, { name: 'Other' })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('announces nothing when the caller is not the owner', async () => {
    const { users } = seedTeamOf(TEAM_SLUG, NAME)

    const response = await remove(users[ADMIN].id, { name: NAME })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})
