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
import { WORKSPACE_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addIconFile, giveWorkspaceIcon } from '@tests/support/seed/files'
import { addProject } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN } = WORKSPACE_ROLE

const NAME = 'Our Team'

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

describe('workspace events on the bus', () => {
  test('a deletion names every member and project and waits for the listeners', async () => {
    const { teamId, users } = seedTeam(TEAM_SLUG, NAME)

    const project = addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().root, { name: NAME })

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
    const { users } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().root, { name: 'Other' })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('announces nothing when the caller is not the owner', async () => {
    const { users } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(users[ADMIN].id)
      .delete(API_ROUTES.workspace().root, { name: NAME })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})

describe('workspace updates on the bus', () => {
  const path = () => API_ROUTES.workspace()

  const updated = (teamId: string, fields: object) => ({
    workspaceId: teamId,
    workspace: {
      id: teamId,
      name: NAME,
      slug: TEAM_SLUG,
      iconUrl: null,
      createdAt: expect.any(String),
      ...fields,
    },
  })

  test.each([
    ['name', { name: 'Renamed' }],
    ['slug', { slug: 'renamed' }],
  ])('announces a new %s without the role of the caller', async (_, changes) => {
    const { teamId, users } = seedTeam(TEAM_SLUG, NAME)

    const response = await api.as(users[ADMIN].id).patch(path().root, changes)

    expect(response.status).toBe(200)

    expect(bus.sent(WORKSPACE_BUS_EVENT.UPDATED)).toStrictEqual([
      updated(teamId, changes),
    ])
  })

  test('announces nothing when the settings stay the same', async () => {
    const { users } = seedTeam(TEAM_SLUG, NAME)

    const response = await api
      .as(users[OWNER].id)
      .patch(path().root, { name: NAME, slug: TEAM_SLUG })

    expect(response.status).toBe(200)
    expect(bus.isSilent()).toBe(true)
  })

  test('announces a new icon once', async () => {
    const { teamId, users } = seedTeam(TEAM_SLUG, NAME)

    const file = addIconFile(teamId, { uploadedById: users[OWNER].id })

    await api.as(users[OWNER].id).put(path().icon, { fileId: file.id })
    await api.as(users[OWNER].id).put(path().icon, { fileId: file.id })

    expect(bus.sent(WORKSPACE_BUS_EVENT.UPDATED)).toStrictEqual([
      updated(teamId, { iconUrl: expect.stringContaining(file.key) }),
    ])
  })

  test('announces a removed icon', async () => {
    const { teamId, users } = seedTeam(TEAM_SLUG, NAME)

    giveWorkspaceIcon(teamId)

    const response = await api.as(users[OWNER].id).delete(path().icon)

    expect(response.status).toBe(204)
    expect(bus.sent(WORKSPACE_BUS_EVENT.UPDATED)).toStrictEqual([
      updated(teamId, {}),
    ])
  })

  test('announces nothing when there is no icon to remove', async () => {
    const { users } = seedTeam(TEAM_SLUG, NAME)

    await api.as(users[OWNER].id).delete(path().icon)

    expect(bus.isSilent()).toBe(true)
  })
})
