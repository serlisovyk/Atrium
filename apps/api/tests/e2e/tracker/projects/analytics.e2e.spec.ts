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
  projectAnalyticsResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const NOW = new Date('2026-12-11T10:00:00.000Z')

let app: INestApplication
let jwtService: JwtService
let server: App

function analyticsPath(query = '', key = PROJECT_KEY) {
  return `/api/v1/workspaces/${TEAM_SLUG}/projects/${key}/analytics${query}`
}

function analytics(userId: string, query = '', key = PROJECT_KEY) {
  return sendAs(server, jwtService, 'get', userId, analyticsPath(query, key))
}

function read(response: request.Response) {
  return projectAnalyticsResponseSchema.parse(response.body).analytics
}

function answerWith(weeks: object[], cycle: object[]) {
  fakePrisma.$queryRaw.mockImplementation((query) => {
    const { strings } = query as { strings: string[] }

    const isCycle = strings.join('').includes('percentile_cont')

    return Promise.resolve(isCycle ? cycle : weeks)
  })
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

describe('GET /api/v1/workspaces/:slug/projects/:key/analytics', () => {
  test('answers zeros for an empty project, eight weeks by default', async () => {
    const { users } = seedTaskProject()

    const response = await analytics(users[OWNER].id)

    expect(response.status).toBe(200)

    const summary = read(response)

    expect(summary.period).toEqual({
      from: '2026-10-19',
      to: '2026-12-11',
      weeks: 8,
      timeZone: 'UTC',
    })

    expect(summary.tasks.total).toBe(0)
    expect(summary.tasks.overdue).toBe(0)
    expect(summary.tasks.byCategory.map(({ count }) => count)).toEqual([
      0, 0, 0, 0, 0,
    ])
    expect(summary.tasks.byPriority.map(({ count }) => count)).toEqual([
      0, 0, 0, 0, 0,
    ])
    expect(summary.throughput).toHaveLength(8)
    expect(summary.throughput.every(({ completed }) => completed === 0)).toBe(true)
    expect(summary.cycleTime).toEqual({
      tasks: 0,
      averageMinutes: null,
      medianMinutes: null,
    })
    expect(summary.spentMinutes).toBe(0)
    expect(summary.sprints).toBeNull()
  })

  test('counts the tasks by category and priority, subtasks included, and the overdue ones', async () => {
    const { users, teamId, project, statuses } = seedTaskProject()
    const owner = users[OWNER].id
    const [backlog, , started, done, canceled] = statuses.map(({ id }) => id)

    const parent = addTask(project, started ?? '', owner, { priority: 'high' })

    addTask(project, started ?? '', owner, { parentId: parent.id })
    addTask(project, backlog ?? '', owner, {
      priority: 'urgent',
      dueDate: new Date('2026-12-10'),
    })
    addTask(project, done ?? '', owner, {
      dueDate: new Date('2026-12-01'),
      closedAt: new Date('2026-12-02'),
    })
    addTask(project, canceled ?? '', owner, {
      dueDate: new Date('2026-12-01'),
      closedAt: new Date('2026-12-02'),
    })
    addTask(project, started ?? '', owner, { dueDate: new Date('2026-12-11') })

    const other = addProject(teamId, 'OTH')

    addTask(other, started ?? '', owner)

    const { tasks } = read(await analytics(owner))

    expect(tasks.total).toBe(6)
    expect(tasks.overdue).toBe(1)
    expect(tasks.byCategory).toEqual([
      { category: 'backlog', count: 1 },
      { category: 'unstarted', count: 0 },
      { category: 'started', count: 3 },
      { category: 'done', count: 1 },
      { category: 'canceled', count: 1 },
    ])
    expect(tasks.byPriority).toEqual([
      { priority: 'none', count: 4 },
      { priority: 'low', count: 0 },
      { priority: 'medium', count: 0 },
      { priority: 'high', count: 1 },
      { priority: 'urgent', count: 1 },
    ])
  })

  test('puts the completions into the weeks of the period and turns the cycle into minutes', async () => {
    const { users } = seedTaskProject()

    answerWith(
      [
        { weekStart: '2026-11-02', completed: 4 },
        { weekStart: '2026-12-07', completed: 2 },
      ],
      [{ tasks: 6, averageSeconds: 5430, medianSeconds: 3600 }],
    )

    const summary = read(await analytics(users[OWNER].id, '?weeks=3'))

    expect(summary.throughput).toEqual([
      { weekStart: '2026-11-23', completed: 0 },
      { weekStart: '2026-11-30', completed: 0 },
      { weekStart: '2026-12-07', completed: 2 },
    ])
    expect(summary.cycleTime).toEqual({
      tasks: 6,
      averageMinutes: 91,
      medianMinutes: 60,
    })
  })

  test('starts the weeks on Monday in the time zone', async () => {
    const { users } = seedTaskProject()

    vi.setSystemTime(new Date('2026-12-13T22:30:00.000Z'))

    const summary = read(await analytics(users[OWNER].id, '?weeks=2&tz=Europe/Kyiv'))

    expect(summary.period).toEqual({
      from: '2026-12-07',
      to: '2026-12-14',
      weeks: 2,
      timeZone: 'Europe/Kyiv',
    })
    expect(summary.throughput.map(({ weekStart }) => weekStart)).toEqual([
      '2026-12-07',
      '2026-12-14',
    ])
  })

  test('answers one week for weeks=1 and twenty-six for weeks=26', async () => {
    const { users } = seedTaskProject()

    const one = read(await analytics(users[OWNER].id, '?weeks=1'))
    const most = read(await analytics(users[OWNER].id, '?weeks=26'))

    expect(one.throughput).toHaveLength(1)
    expect(one.period.from).toBe('2026-12-07')
    expect(most.throughput).toHaveLength(26)
    expect(most.period.from).toBe('2026-06-15')
  })

  test('adds up the time of the days of the period, of the tasks of the project only', async () => {
    const { users, teamId, project, statuses } = seedTaskProject()
    const owner = users[OWNER].id
    const status = statuses[0]?.id ?? ''
    const task = addTask(project, status, owner)
    const other = addTask(addProject(teamId, 'OTH'), status, owner)

    addTimeEntry(task.id, owner, { minutes: 60, date: new Date('2026-10-19') })
    addTimeEntry(task.id, owner, { minutes: 30, date: new Date('2026-12-11') })
    addTimeEntry(task.id, owner, { minutes: 5, date: new Date('2026-10-18') })
    addTimeEntry(task.id, owner, { minutes: 7, date: new Date('2026-12-12') })
    addTimeEntry(other.id, owner, { minutes: 99, date: new Date('2026-12-10') })

    const summary = read(await analytics(owner))

    expect(summary.spentMinutes).toBe(90)
  })

  test('answers null for the sprints while they are switched off', async () => {
    const { users, project } = seedTaskProject()

    addSprint(project, { state: 'active' })

    const summary = read(await analytics(users[OWNER].id))

    expect(summary.sprints).toBeNull()
  })

  test('answers the velocity and the burndown of the active sprint when they are on', async () => {
    const { users, project } = seedTaskProject()

    project.sprintsEnabled = true

    const completed = addSprint(project, {
      state: 'completed',
      startPoints: 13,
      completedPoints: 8,
    })

    const active = addSprint(project, {
      state: 'active',
      startDate: new Date('2026-12-10'),
      endDate: new Date('2026-12-12'),
      startPoints: 5,
    })

    const { sprints } = read(await analytics(users[OWNER].id))

    expect(sprints?.velocity).toEqual([
      {
        id: completed.id,
        number: 1,
        name: 'Sprint 1',
        startPoints: 13,
        completedPoints: 8,
      },
    ])
    expect(sprints?.active).toMatchObject({
      id: active.id,
      number: 2,
      name: 'Sprint 2',
    })
    expect(sprints?.active?.burndown.sprintId).toBe(active.id)
    expect(sprints?.active?.burndown.days.map(({ date }) => date)).toEqual([
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ])
  })

  test('answers the velocity and no active sprint when there is none', async () => {
    const { users, project } = seedTaskProject()

    project.sprintsEnabled = true

    const { sprints } = read(await analytics(users[OWNER].id))

    expect(sprints).toEqual({ velocity: [], active: null })
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'lets the %s read, a guest of the project included',
    async (role) => {
      const { users, project } = seedTaskProject()

      addProjectGuest(project, users[GUEST].id)

      const response = await analytics(users[role].id)

      expect(response.status).toBe(200)
    },
  )

  test('reads an archived project', async () => {
    const { users, project } = seedTaskProject()

    project.archivedAt = new Date()

    const response = await analytics(users[OWNER].id)

    expect(response.status).toBe(200)
  })

  test.each([
    '?weeks=0',
    '?weeks=27',
    '?weeks=1.5',
    '?weeks=many',
    '?tz=Mars/Base',
    '?tz=%2B02:00',
    '?tz=-0530',
  ])('answers 400 VALIDATION_FAILED for %s', async (query) => {
    const { users } = seedTaskProject()

    const response = await analytics(users[OWNER].id, query)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
  })

  test('answers 400 for a malformed key', async () => {
    const { users } = seedTaskProject()

    const response = await analytics(users[OWNER].id, '', 'web')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await request(server).get(analyticsPath())

    expect(response.status).toBe(401)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users } = seedTaskProject()

    const response = await analytics(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to a user of another workspace and for an unknown project', async () => {
    const { users } = seedTaskProject()

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')

    join(stranger.id, other.id, OWNER)
    addProject(other.id, PROJECT_KEY)

    const foreign = await analytics(stranger.id)
    const unknown = await analytics(users[OWNER].id, '', 'NOPE')

    expect(foreign.status).toBe(404)
    expect(unknown.status).toBe(404)
  })
})
