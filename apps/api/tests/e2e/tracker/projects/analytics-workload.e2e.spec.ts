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
  errorResponseSchema,
  projectWorkloadResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const NOW = new Date('2026-12-11T10:00:00.000Z')

let app: INestApplication
let jwtService: JwtService
let server: App

function workloadPath(query = '', key = PROJECT_KEY, slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/projects/${key}/analytics/workload${query}`
}

function summaryPath() {
  return `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB/analytics`
}

function workload(userId: string, query = '', key = PROJECT_KEY, slug = TEAM_SLUG) {
  return sendAs(server, jwtService, 'get', userId, workloadPath(query, key, slug))
}

function read(response: request.Response) {
  return projectWorkloadResponseSchema.parse(response.body).workload
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

describe('GET /api/v1/workspaces/:slug/projects/:key/analytics/workload', () => {
  test('answers no people and a zero unassigned row for an empty project', async () => {
    const { users } = seedTaskProject()

    const response = await workload(users[OWNER].id)

    expect(response.status).toBe(200)

    const result = read(response)

    expect(result.period).toEqual({
      from: '2026-10-19',
      to: '2026-12-11',
      weeks: 8,
      timeZone: 'UTC',
    })
    expect(result.people).toEqual([])
    expect(result.unassigned).toEqual({
      openTasks: 0,
      openEstimateMinutes: 0,
      overdueTasks: 0,
      closedTasks: 0,
    })
  })

  test('answers a row per person with the open, overdue and closed tasks, the estimates and the logged time', async () => {
    const { users, project, statuses } = seedTaskProject()
    const owner = users[OWNER].id
    const mia = users[MEMBER].id
    const alice = users[ADMIN].id
    const [, , started, done] = statuses.map(({ id }) => id)

    addTask(project, started ?? '', owner, {
      assigneeId: mia,
      estimateMinutes: 60,
      dueDate: new Date('2026-12-10'),
    })
    const second = addTask(project, started ?? '', owner, {
      assigneeId: mia,
      estimateMinutes: 90,
      dueDate: new Date('2026-12-11'),
    })
    addTask(project, started ?? '', owner, { assigneeId: mia })
    addTask(project, started ?? '', owner, {
      assigneeId: alice,
      estimateMinutes: 15,
    })
    addTask(project, done ?? '', owner, {
      assigneeId: mia,
      closedAt: new Date('2026-12-02T09:00:00.000Z'),
    })
    addTask(project, done ?? '', owner, {
      assigneeId: mia,
      closedAt: new Date('2026-09-01T09:00:00.000Z'),
    })
    addTask(project, started ?? '', owner, { estimateMinutes: 45 })
    addTask(project, done ?? '', owner, {
      closedAt: new Date('2026-12-10T09:00:00.000Z'),
    })

    addTimeEntry(second.id, mia, { minutes: 120, date: new Date('2026-12-09') })
    addTimeEntry(second.id, alice, { minutes: 30, date: new Date('2026-12-09') })
    addTimeEntry(second.id, mia, { minutes: 500, date: new Date('2026-10-18') })

    const { people, unassigned } = read(await workload(owner))

    expect(people).toEqual([
      {
        userId: mia,
        name: 'Mia',
        openTasks: 3,
        openEstimateMinutes: 150,
        overdueTasks: 1,
        closedTasks: 1,
        loggedMinutes: 120,
      },
      {
        userId: alice,
        name: 'Alice',
        openTasks: 1,
        openEstimateMinutes: 15,
        overdueTasks: 0,
        closedTasks: 0,
        loggedMinutes: 30,
      },
    ])
    expect(unassigned).toEqual({
      openTasks: 1,
      openEstimateMinutes: 45,
      overdueTasks: 0,
      closedTasks: 1,
    })
  })

  test('lists a person who only logged time and leaves out the tasks of another project', async () => {
    const { users, teamId, project, statuses } = seedTaskProject()
    const owner = users[OWNER].id
    const other = addProject(teamId, 'OTH')

    const foreign = addTask(other, statuses[2]?.id ?? '', owner, {
      assigneeId: users[MEMBER].id,
    })
    const own = addTask(project, statuses[2]?.id ?? '', owner)

    addTimeEntry(foreign.id, users[MEMBER].id, { minutes: 70 })
    addTimeEntry(own.id, users[ADMIN].id, { minutes: 20 })

    const { people } = read(await workload(owner))

    expect(people).toHaveLength(1)
    expect(people[0]).toMatchObject({
      userId: users[ADMIN].id,
      openTasks: 0,
      loggedMinutes: 20,
    })
  })

  test('uses the weeks and the time zone of the summary for the closed tasks', async () => {
    const { users, project, statuses } = seedTaskProject()
    const owner = users[OWNER].id
    const assigneeId = users[MEMBER].id

    addTask(project, statuses[3]?.id ?? '', owner, {
      assigneeId,
      closedAt: new Date('2026-12-06T22:30:00.000Z'),
    })
    addTask(project, statuses[3]?.id ?? '', owner, {
      assigneeId,
      closedAt: new Date('2026-12-06T21:30:00.000Z'),
    })

    const utc = read(await workload(owner, '?weeks=1'))
    const kyiv = read(await workload(owner, '?weeks=1&tz=Europe/Kyiv'))

    expect(utc.period).toMatchObject({ from: '2026-12-07', weeks: 1 })
    expect(utc.people).toEqual([])
    expect(kyiv.period).toMatchObject({
      from: '2026-12-07',
      timeZone: 'Europe/Kyiv',
    })
    expect(kyiv.people[0]?.closedTasks).toBe(1)
  })

  test('answers the same to an admin and reads an archived project', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[2]?.id ?? '', users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })
    project.archivedAt = new Date('2026-12-01')

    const response = await workload(users[ADMIN].id)

    expect(response.status).toBe(200)
    expect(read(response).people).toHaveLength(1)
  })

  test('does not run a query per person', async () => {
    const { users, project, statuses } = seedTaskProject()

    for (const role of [OWNER, ADMIN, MEMBER, GUEST]) {
      addTask(project, statuses[2]?.id ?? '', users[OWNER].id, {
        assigneeId: users[role].id,
      })
    }

    fakePrisma.task.groupBy.mockClear()
    fakePrisma.user.findMany.mockClear()

    await workload(users[OWNER].id)

    expect(fakePrisma.task.groupBy).toHaveBeenCalledTimes(3)
    expect(fakePrisma.user.findMany).toHaveBeenCalledTimes(1)
  })

  test.each([MEMBER, GUEST])(
    'answers 404 to a %s, who can open the project and read its summary',
    async (role) => {
      const { users, project } = seedTaskProject()

      addProjectGuest(project, users[GUEST].id)

      const summary = await sendAs(
        server,
        jwtService,
        'get',
        users[role].id,
        summaryPath(),
      )

      const response = await workload(users[role].id)

      expect(summary.status).toBe(200)
      expect(response.status).toBe(404)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    },
  )

  test.each([
    '?weeks=0',
    '?weeks=27',
    '?weeks=1.5',
    '?weeks=abc',
    '?tz=Nope/Zone',
    '?tz=%2B02:00',
  ])('answers 400 for %s', async (query) => {
    const { users } = seedTaskProject()

    const response = await workload(users[OWNER].id, query)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
  })

  test('answers 400 for a malformed key', async () => {
    const { users } = seedTaskProject()

    const response = await workload(users[OWNER].id, '', 'web')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await request(server).get(workloadPath())

    expect(response.status).toBe(401)
  })

  test('answers 404 to a user of another workspace and for an unknown project', async () => {
    const { users } = seedTaskProject()

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')

    join(stranger.id, other.id, OWNER)
    addProject(other.id, PROJECT_KEY)

    const foreign = await workload(stranger.id)
    const unknown = await workload(users[OWNER].id, '', 'NOPE')

    expect(foreign.status).toBe(404)
    expect(unknown.status).toBe(404)
  })
})
