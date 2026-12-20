import type { INestApplication } from '@nestjs/common'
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
import {
  AUDIT_EVENT_TYPE,
  projectGuestResponseSchema,
  projectGuestsResponseSchema,
  PROJECT_GUESTS_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { PROJECT_GUEST_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const GUESTS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB/guests`

let app: INestApplication
let jwtService: JwtService
let server: App
let bus: BusSpy

function seedProject() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY, { name: 'Website' })

  return { teamId, users, project }
}

function send(
  method: 'get' | 'post' | 'delete',
  userId: string,
  path = GUESTS_PATH,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

function guestRows() {
  return db.projectGuests.length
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

describe('POST /api/v1/workspaces/:slug/projects/:key/guests', () => {
  test.each([OWNER, ADMIN])('lets a %s add a guest', async (role) => {
    const { users } = seedProject()

    const response = await send('post', users[role].id, GUESTS_PATH, {
      userId: users[GUEST].id,
    })

    const { guest } = projectGuestResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(guest).toMatchObject({
      userId: users[GUEST].id,
      name: 'Gus',
      email: 'gus@example.com',
    })
    expect(guestRows()).toBe(1)
  })

  test('writes project_guest_added to the audit log with the guest as target', async () => {
    const { teamId, users, project } = seedProject()

    await send('post', users[OWNER].id, GUESTS_PATH, { userId: users[GUEST].id })

    expect(db.auditEvents).toHaveLength(1)
    expect(db.auditEvents[0]).toMatchObject({
      type: AUDIT_EVENT_TYPE.PROJECT_GUEST_ADDED,
      actorId: users[OWNER].id,
      targetId: users[GUEST].id,
      workspaceId: teamId,
      details: { projectId: project.id, name: 'Website', key: PROJECT_KEY },
    })
  })

  test('announces the added guest once, with who added them and when the row was made', async () => {
    const { teamId, users, project } = seedProject()

    await send('post', users[ADMIN].id, GUESTS_PATH, { userId: users[GUEST].id })

    expect(bus.sent(PROJECT_GUEST_BUS_EVENT.ADDED)).toEqual([
      {
        workspaceId: teamId,
        projectId: project.id,
        userId: users[GUEST].id,
        actorId: users[ADMIN].id,
        addedAt: db.projectGuests[0]?.createdAt.toISOString(),
      },
    ])
  })

  test('announces nothing when the guest is refused', async () => {
    const { users } = seedProject()

    await send('post', users[OWNER].id, GUESTS_PATH, { userId: users[MEMBER].id })

    expect(bus.sent(PROJECT_GUEST_BUS_EVENT.ADDED)).toEqual([])
  })

  test('announces nothing for a guest who is already in the project', async () => {
    const { users } = seedProject()

    await send('post', users[OWNER].id, GUESTS_PATH, { userId: users[GUEST].id })
    await send('post', users[OWNER].id, GUESTS_PATH, { userId: users[GUEST].id })

    expect(bus.sent(PROJECT_GUEST_BUS_EVENT.ADDED)).toHaveLength(1)
  })

  test('adds a guest to an archived project too', async () => {
    const { users, project } = seedProject()

    project.archivedAt = new Date()

    const response = await send('post', users[OWNER].id, GUESTS_PATH, {
      userId: users[GUEST].id,
    })

    expect(response.status).toBe(201)
  })

  test.each([OWNER, ADMIN, MEMBER])(
    'answers 422 NOT_A_GUEST for a %s and stores nothing',
    async (role) => {
      const { users } = seedProject()

      const response = await send('post', users[OWNER].id, GUESTS_PATH, {
        userId: users[role].id,
      })

      expect(response.status).toBe(422)
      expect(errorCodeOf(response)).toBe('NOT_A_GUEST')
      expect(guestRows()).toBe(0)
      expect(db.auditEvents).toHaveLength(0)
    },
  )

  test('answers 404 for a user who is not a member of the workspace', async () => {
    const { users } = seedProject()

    const response = await send('post', users[OWNER].id, GUESTS_PATH, {
      userId: addUser('Stan').id,
    })

    expect(response.status).toBe(404)
    expect(guestRows()).toBe(0)
  })

  test('answers 404 for a guest of another workspace', async () => {
    const { users } = seedProject()
    const { id: otherId } = addWorkspace('other')
    const stranger = addUser('Olga')

    join(stranger.id, otherId, GUEST)

    const response = await send('post', users[OWNER].id, GUESTS_PATH, {
      userId: stranger.id,
    })

    expect(response.status).toBe(404)
    expect(guestRows()).toBe(0)
  })

  test('answers 409 CONFLICT for a guest who is already in the project', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await send('post', users[OWNER].id, GUESTS_PATH, {
      userId: users[GUEST].id,
    })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('CONFLICT')
    expect(guestRows()).toBe(1)
    expect(db.auditEvents).toHaveLength(0)
  })

  test.each([{}, { userId: 'one' }])('answers 400 for the body %j', async (body) => {
    const { users } = seedProject()

    const response = await send('post', users[OWNER].id, GUESTS_PATH, body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('answers 404 for a project that does not exist and 400 for a malformed key', async () => {
    const { users } = seedProject()
    const body = { userId: users[GUEST].id }

    const missing = await send(
      'post',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/NOPE/guests`,
      body,
    )

    const malformed = await send(
      'post',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/web/guests`,
      body,
    )

    expect(missing.status).toBe(404)
    expect(malformed.status).toBe(400)
  })

  test('does not reach the project of another workspace through this slug', async () => {
    const { users } = seedProject()
    const { id: otherId } = addWorkspace('other')

    addProject(otherId, 'OTH')

    const response = await send(
      'post',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/OTH/guests`,
      { userId: users[GUEST].id },
    )

    expect(response.status).toBe(404)
    expect(guestRows()).toBe(0)
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users } = seedProject()

    const response = await send('post', users[role].id, GUESTS_PATH, {
      userId: users[GUEST].id,
    })

    expect(response.status).toBe(403)
    expect(guestRows()).toBe(0)
  })

  test('answers 404 to someone outside the workspace and 401 without a token', async () => {
    const { users } = seedProject()

    const stranger = await send('post', addUser('Stan').id, GUESTS_PATH, {
      userId: users[GUEST].id,
    })

    const anonymous = await request(server)
      .post(GUESTS_PATH)
      .send({ userId: users[GUEST].id })

    expect(stranger.status).toBe(404)
    expect(anonymous.status).toBe(401)
  })
})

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

      const response = await send('get', users[role].id)

      const { guests } = projectGuestsResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(guests.map(({ name }) => name)).toEqual(['Greta', 'Gus'])
    },
  )

  test('lists only the guests of this project', async () => {
    const { teamId, users } = seedProject()
    const other = addProject(teamId, 'API')

    addProjectGuest(other, users[GUEST].id)

    const response = await send('get', users[OWNER].id)

    expect(response.body).toEqual({ guests: [] })
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users } = seedProject()

    const response = await send('get', users[role].id)

    expect(response.status).toBe(403)
  })

  test('answers 404 for a missing project and for someone outside the workspace', async () => {
    const { users } = seedProject()

    const missing = await send(
      'get',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/NOPE/guests`,
    )

    const stranger = await send('get', addUser('Stan').id)

    expect(missing.status).toBe(404)
    expect(stranger.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedProject()

    const response = await request(server).get(GUESTS_PATH)

    expect(response.status).toBe(401)
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key/guests/:userId', () => {
  test.each([OWNER, ADMIN])('lets a %s remove a guest', async (role) => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await send(
      'delete',
      users[role].id,
      `${GUESTS_PATH}/${users[GUEST].id}`,
    )

    expect(response.status).toBe(204)
    expect(guestRows()).toBe(0)
  })

  test('writes project_guest_removed and keeps the membership', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    await send('delete', users[OWNER].id, `${GUESTS_PATH}/${users[GUEST].id}`)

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

    const response = await send(
      'delete',
      users[OWNER].id,
      `${GUESTS_PATH}/${users[GUEST].id}`,
    )

    expect(response.status).toBe(404)
    expect(guestRows()).toBe(1)
    expect(db.auditEvents).toHaveLength(0)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedProject()

    const response = await send('delete', users[OWNER].id, `${GUESTS_PATH}/one`)

    expect(response.status).toBe(400)
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await send(
      'delete',
      users[role].id,
      `${GUESTS_PATH}/${users[GUEST].id}`,
    )

    expect(response.status).toBe(403)
    expect(guestRows()).toBe(1)
  })

  test('answers 404 to someone outside the workspace and 401 without a token', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const stranger = await send(
      'delete',
      addUser('Stan').id,
      `${GUESTS_PATH}/${users[GUEST].id}`,
    )

    const anonymous = await request(server).delete(
      `${GUESTS_PATH}/${users[GUEST].id}`,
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

    const response = await send('post', users[OWNER].id, GUESTS_PATH, {
      userId: users[GUEST].id,
    })

    expect(response.status).toBe(201)
    expect(guestRows()).toBe(PROJECT_GUESTS_MAX)
  })

  test('answers 409 PROJECT_GUESTS_LIMIT at the limit and saves nothing', async () => {
    const { teamId, users, project } = seedProject()

    fill(teamId, project, PROJECT_GUESTS_MAX)

    const response = await send('post', users[OWNER].id, GUESTS_PATH, {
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

    const response = await send('post', users[OWNER].id, GUESTS_PATH, {
      userId: users[GUEST].id,
    })

    expect(response.status).toBe(201)
  })
})
