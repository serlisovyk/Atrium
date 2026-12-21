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
  AUDIT_EVENT_TYPE,
  projectGuestsResponseSchema,
  PROJECT_GUESTS_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { guestRows, seedProject } from '@tests/support/domain/guest-project'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { join } from '@tests/support/seed/workspaces'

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

describe('GET /api/v1/workspaces/:slug/projects/:key/guests', () => {
  test.each([OWNER, ADMIN])(
    'lists the guests of the project to a %s',
    async (role) => {
      const { teamId, users, project } = seedProject()
      const second = addUser('Greta')

      join(second.id, teamId, GUEST)
      addProject(teamId, 'API')
      addProjectGuest(project, second.id)
      addProjectGuest(project, users[GUEST].id)

      const response = await api
        .as(users[role].id)
        .get(API_ROUTES.workspace().project().guests())

      const { guests } = projectGuestsResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(guests.map(({ name }) => name)).toEqual(['Greta', 'Gus'])
    },
  )

  test('lists only the guests of this project', async () => {
    const { teamId, users } = seedProject()
    const other = addProject(teamId, 'API')

    addProjectGuest(other, users[GUEST].id)

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().guests())

    expect(response.body).toEqual({ guests: [] })
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users } = seedProject()

    const response = await api
      .as(users[role].id)
      .get(API_ROUTES.workspace().project().guests())

    expect(response.status).toBe(403)
  })

  test('answers 404 for a missing project and for someone outside the workspace', async () => {
    const { users } = seedProject()

    const missing = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project('NOPE').guests())

    const stranger = await api
      .as(addUser('Stan').id)
      .get(API_ROUTES.workspace().project().guests())

    expect(missing.status).toBe(404)
    expect(stranger.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedProject()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().guests(),
    )

    expect(response.status).toBe(401)
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key/guests/:userId', () => {
  test.each([OWNER, ADMIN])('lets a %s remove a guest', async (role) => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[role].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(204)
    expect(guestRows()).toBe(0)
  })

  test('writes project_guest_removed and keeps the membership', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(db.auditEvents[0]).toMatchObject({
      type: AUDIT_EVENT_TYPE.PROJECT_GUEST_REMOVED,
      actorId: users[OWNER].id,
      targetId: users[GUEST].id,
      details: { projectId: project.id, name: 'Website', key: PROJECT_KEY },
    })
    expect(db.memberships.some(({ userId }) => userId === users[GUEST].id)).toBe(
      true,
    )
  })

  test('answers 404 for a guest who is not in this project, and keeps the other project', async () => {
    const { teamId, users } = seedProject()
    const other = addProject(teamId, 'API')

    addProjectGuest(other, users[GUEST].id)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(404)
    expect(guestRows()).toBe(1)
    expect(db.auditEvents).toHaveLength(0)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedProject()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().guests('one'))

    expect(response.status).toBe(400)
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[role].id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    expect(response.status).toBe(403)
    expect(guestRows()).toBe(1)
  })

  test('answers 404 to someone outside the workspace and 401 without a token', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const stranger = await api
      .as(addUser('Stan').id)
      .delete(API_ROUTES.workspace().project().guests(users[GUEST].id))

    const anonymous = await api.anonymous.delete(
      API_ROUTES.workspace().project().guests(users[GUEST].id),
    )

    expect(stranger.status).toBe(404)
    expect(anonymous.status).toBe(401)
    expect(guestRows()).toBe(1)
  })
})

describe('POST /api/v1/workspaces/:slug/projects/:key/guests over the limit', () => {
  function fill(
    workspaceId: string,
    project: ReturnType<typeof seedProject>['project'],
    count: number,
  ) {
    Array.from({ length: count }, (_value, index) => {
      const guest = addUser(`Guest ${project.key}${index}`)

      join(guest.id, workspaceId, GUEST)

      return addProjectGuest(project, guest.id)
    })
  }

  test('takes the last guest under the limit', async () => {
    const { teamId, users, project } = seedProject()

    fill(teamId, project, PROJECT_GUESTS_MAX - 1)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().guests(), {
        userId: users[GUEST].id,
      })

    expect(response.status).toBe(201)
    expect(guestRows()).toBe(PROJECT_GUESTS_MAX)
  })

  test('answers 409 PROJECT_GUESTS_LIMIT at the limit and saves nothing', async () => {
    const { teamId, users, project } = seedProject()

    fill(teamId, project, PROJECT_GUESTS_MAX)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().guests(), {
        userId: users[GUEST].id,
      })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_GUESTS_LIMIT')
    expect(guestRows()).toBe(PROJECT_GUESTS_MAX)
    expect(db.auditEvents).toHaveLength(0)
    expect(bus.sent(PROJECT_GUEST_BUS_EVENT.ADDED)).toEqual([])
  })

  test('does not count the guests of another project', async () => {
    const { teamId, users } = seedProject()

    fill(teamId, addProject(teamId, 'OTH'), PROJECT_GUESTS_MAX)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().guests(), {
        userId: users[GUEST].id,
      })

    expect(response.status).toBe(201)
  })
})
