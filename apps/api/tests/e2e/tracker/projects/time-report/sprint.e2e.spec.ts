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
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { readTimeReport } from '@tests/support/http/time-report'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addTaskEvent } from '@tests/support/seed/tasks'
import {
  addTaskTimer,
  addTimeEntry,
  seedReportProject,
} from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const NOW = new Date('2026-12-17T10:00:00.000Z')

let app: INestApplication
let api: ApiClient

function report(userId: string, id: string, query = '', key = PROJECT_KEY) {
  return api
    .as(userId)
    .get(`${API_ROUTES.workspace().project(key).sprintTimeReport(id)}${query}`)
}

function seedActiveSprint() {
  const reportProject = seedReportProject()

  const sprint = addSprint(reportProject.project, {
    state: 'active',
    startDate: new Date('2026-12-14'),
    endDate: new Date('2026-12-18'),
  })

  return { ...reportProject, sprint }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

describe('GET /api/v1/workspaces/:slug/projects/:key/sprints/:id/time-report', () => {
  test('shows an admin every person, the team total and the estimate against the time per task', async () => {
    const { users, sprint, addReportTask } = seedActiveSprint()
    const owner = users[OWNER].id
    const admin = users[ADMIN].id
    const member = users[MEMBER].id
    const parent = addReportTask({ sprintId: sprint.id, estimateMinutes: 60 })
    const subtask = addReportTask({ sprintId: sprint.id, parentId: parent.id })
    const second = addReportTask({ sprintId: sprint.id })

    addTimeEntry(parent.id, owner, { minutes: 40, date: new Date('2026-12-15') })
    addTimeEntry(subtask.id, admin, { minutes: 20, date: new Date('2026-12-16') })
    addTimeEntry(second.id, member, { minutes: 10, date: new Date('2026-12-17') })
    addTimeEntry(parent.id, owner, { minutes: 99, date: new Date('2026-12-13') })
    addTimeEntry(parent.id, owner, { minutes: 99, date: new Date('2026-12-19') })
    addTaskTimer(parent.id, owner)

    const response = await report(admin, sprint.id)

    expect(response.status).toBe(200)

    expect(readTimeReport(response)).toEqual({
      period: { from: '2026-12-14', to: '2026-12-18', timeZone: 'UTC' },
      sprint: { id: sprint.id, number: 1, name: 'Sprint 1' },
      spentMinutes: 70,
      estimateMinutes: 60,
      tasks: [
        {
          key: 'WEB-1',
          number: 1,
          title: 'Task 1',
          estimateMinutes: 60,
          spentMinutes: 60,
          differenceMinutes: 0,
        },
        {
          key: 'WEB-3',
          number: 3,
          title: 'Task 3',
          estimateMinutes: null,
          spentMinutes: 10,
          differenceMinutes: null,
        },
      ],
      people: [
        {
          userId: owner,
          name: 'Owen',
          avatarUrl: null,
          spentMinutes: 40,
          taskCount: 1,
        },
        {
          userId: admin,
          name: 'Alice',
          avatarUrl: null,
          spentMinutes: 20,
          taskCount: 1,
        },
        {
          userId: member,
          name: 'Mia',
          avatarUrl: null,
          spentMinutes: 10,
          taskCount: 1,
        },
      ],
    })
  })

  test('shows the owner every person too', async () => {
    const { users, sprint, addReportTask } = seedActiveSprint()
    const task = addReportTask({ sprintId: sprint.id })

    addTimeEntry(task.id, users[MEMBER].id, { date: new Date('2026-12-15') })

    const { people } = readTimeReport(await report(users[OWNER].id, sprint.id))

    expect(people.map(({ userId }) => userId)).toEqual([users[MEMBER].id])
  })

  test('counts the tasks a person logged time on, a task once however many entries, never one outside the dates', async () => {
    const { users, sprint, addReportTask } = seedActiveSprint()
    const owner = users[OWNER].id
    const first = addReportTask({ sprintId: sprint.id })
    const second = addReportTask({ sprintId: sprint.id })
    const outside = addReportTask({ sprintId: sprint.id })

    addTimeEntry(first.id, owner, { minutes: 10, date: new Date('2026-12-15') })
    addTimeEntry(first.id, owner, { minutes: 20, date: new Date('2026-12-16') })
    addTimeEntry(second.id, owner, { minutes: 5, date: new Date('2026-12-17') })
    addTimeEntry(outside.id, owner, { minutes: 99, date: new Date('2026-12-19') })

    const { people } = readTimeReport(await report(owner, sprint.id))

    expect(people).toEqual([
      {
        userId: owner,
        name: 'Owen',
        avatarUrl: null,
        spentMinutes: 35,
        taskCount: 2,
      },
    ])
  })

  test('shows a member the whole task table but only the own row and the team total', async () => {
    const { users, sprint, addReportTask } = seedActiveSprint()
    const owner = users[OWNER].id
    const member = users[MEMBER].id
    const task = addReportTask({ sprintId: sprint.id, estimateMinutes: 30 })

    addTimeEntry(task.id, owner, { minutes: 40, date: new Date('2026-12-15') })
    addTimeEntry(task.id, member, { minutes: 15, date: new Date('2026-12-16') })

    const summary = readTimeReport(await report(member, sprint.id))

    expect(summary.spentMinutes).toBe(55)
    expect(summary.tasks).toHaveLength(1)
    expect(summary.tasks[0]).toMatchObject({
      spentMinutes: 55,
      differenceMinutes: 25,
    })
    expect(summary.people).toEqual([
      {
        userId: member,
        name: 'Mia',
        avatarUrl: null,
        spentMinutes: 15,
        taskCount: 1,
      },
    ])
  })

  test('shows a guest of the project the same as a member and no row without own time', async () => {
    const { users, project, sprint, addReportTask } = seedActiveSprint()
    const task = addReportTask({ sprintId: sprint.id })

    addProjectGuest(project, users[GUEST].id)
    addTimeEntry(task.id, users[OWNER].id, {
      minutes: 40,
      date: new Date('2026-12-15'),
    })

    const summary = readTimeReport(await report(users[GUEST].id, sprint.id))

    expect(summary.spentMinutes).toBe(40)
    expect(summary.tasks).toHaveLength(1)
    expect(summary.people).toEqual([])
  })

  test('lists a task of the sprint that has no time yet but not one that left it unworked', async () => {
    const { users, sprint, addReportTask } = seedActiveSprint()
    const owner = users[OWNER].id
    const planned = addReportTask({ sprintId: sprint.id, estimateMinutes: 30 })
    const left = addReportTask()

    addTaskEvent(left.id, owner, {
      type: 'sprint_changed',
      before: { sprintId: sprint.id },
      after: { sprintId: null },
    })

    const summary = readTimeReport(await report(owner, sprint.id))

    expect(summary.tasks).toEqual([
      {
        key: `WEB-${planned.number}`,
        number: planned.number,
        title: planned.title,
        estimateMinutes: 30,
        spentMinutes: 0,
        differenceMinutes: -30,
      },
    ])
    expect(summary.estimateMinutes).toBe(30)
    expect(summary.spentMinutes).toBe(0)
    expect(summary.people).toEqual([])
  })

  test('ends an active sprint without an end date today', async () => {
    const { users, project, addReportTask } = seedReportProject()
    const owner = users[OWNER].id
    const sprint = addSprint(project, {
      state: 'active',
      startDate: new Date('2026-12-14'),
    })
    const task = addReportTask({ sprintId: sprint.id })

    addTimeEntry(task.id, owner, { minutes: 5, date: new Date('2026-12-17') })
    addTimeEntry(task.id, owner, { minutes: 7, date: new Date('2026-12-18') })

    const summary = readTimeReport(await report(owner, sprint.id))

    expect(summary.period.to).toBe('2026-12-17')
    expect(summary.spentMinutes).toBe(5)
  })

  test('reads a report of an archived project and while sprints are switched off', async () => {
    const { users, project, sprint } = seedActiveSprint()

    project.archivedAt = new Date()
    project.sprintsEnabled = false

    const response = await report(users[OWNER].id, sprint.id)

    expect(response.status).toBe(200)
  })

  test('answers 409 SPRINT_STATE for a planned sprint', async () => {
    const { users, project } = seedReportProject()
    const sprint = addSprint(project)

    const response = await report(users[OWNER].id, sprint.id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('SPRINT_STATE')
  })

  test('answers 404 for an unknown sprint and one of another project', async () => {
    const { users, teamId, sprint } = seedActiveSprint()
    const elsewhere = addSprint(addProject(teamId, 'OTH'), { state: 'active' })

    const unknown = await report(users[OWNER].id, UNKNOWN_ID)
    const foreignProject = await report(users[OWNER].id, elsewhere.id)
    const otherKey = await report(users[OWNER].id, sprint.id, '', 'NOPE')

    expect(unknown.status).toBe(404)
    expect(foreignProject.status).toBe(404)
    expect(otherKey.status).toBe(404)
  })

  test('answers 404 to a user of another workspace and to a guest who was not added', async () => {
    const { users, sprint } = seedActiveSprint()
    const stranger = addUser('Stranger')
    const other = addWorkspace('other')

    join(stranger.id, other.id, OWNER)
    addProject(other.id, PROJECT_KEY)

    const foreign = await report(stranger.id, sprint.id)
    const guest = await report(users[GUEST].id, sprint.id)

    expect(foreign.status).toBe(404)
    expect(guest.status).toBe(404)
  })

  test.each(['?tz=Mars/Base', '?tz=%2B02:00'])(
    'answers 400 for %s',
    async (query) => {
      const { users, sprint } = seedActiveSprint()

      const response = await report(users[OWNER].id, sprint.id, query)

      expect(response.status).toBe(400)
      expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    },
  )

  test('answers 400 for a sprint id that is not a uuid', async () => {
    const { users } = seedActiveSprint()

    const response = await report(users[OWNER].id, 'sprint-one')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { sprint } = seedActiveSprint()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().sprintTimeReport(sprint.id),
    )

    expect(response.status).toBe(401)
  })
})
