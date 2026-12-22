import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { readTimeReport } from '@tests/support/http/time-report'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask } from '@tests/support/seed/tasks'
import { addTimeEntry, seedReportProject } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const DECEMBER = '?from=2026-12-01&to=2026-12-31'

let app: INestApplication
let api: ApiClient

function report(userId: string, query = DECEMBER, key = PROJECT_KEY) {
  return api
    .as(userId)
    .get(`${API_ROUTES.workspace().project(key).timeReport}${query}`)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => resetFakePrisma())

describe('GET /api/v1/workspaces/:slug/projects/:key/time-report', () => {
  test('adds up the time of the days of the period per task and per person, subtasks rolled into their task', async () => {
    const { users, addReportTask } = seedReportProject(false)
    const owner = users[OWNER].id
    const admin = users[ADMIN].id
    const parent = addReportTask({ estimateMinutes: 100 })
    const subtask = addReportTask({ parentId: parent.id })
    const single = addReportTask()
    const idle = addReportTask({ estimateMinutes: 500 })

    addTimeEntry(parent.id, owner, { minutes: 60, date: new Date('2026-12-01') })
    addTimeEntry(subtask.id, owner, { minutes: 30, date: new Date('2026-12-31') })
    addTimeEntry(subtask.id, admin, { minutes: 20, date: new Date('2026-12-15') })
    addTimeEntry(single.id, admin, { minutes: 5, date: new Date('2026-12-15') })
    addTimeEntry(parent.id, owner, { minutes: 99, date: new Date('2026-11-30') })
    addTimeEntry(single.id, owner, { minutes: 99, date: new Date('2027-01-01') })
    addTimeEntry(idle.id, owner, { minutes: 99, date: new Date('2026-11-01') })

    const response = await report(
      admin,
      '?from=2026-12-01&to=2026-12-31&tz=Europe/Kyiv',
    )

    expect(response.status).toBe(200)

    expect(readTimeReport(response)).toEqual({
      period: { from: '2026-12-01', to: '2026-12-31', timeZone: null },
      sprint: null,
      spentMinutes: 115,
      estimateMinutes: 100,
      tasks: [
        {
          key: 'WEB-1',
          number: 1,
          title: 'Task 1',
          estimateMinutes: 100,
          spentMinutes: 110,
          differenceMinutes: 10,
        },
        {
          key: 'WEB-3',
          number: 3,
          title: 'Task 3',
          estimateMinutes: null,
          spentMinutes: 5,
          differenceMinutes: null,
        },
      ],
      people: [
        {
          userId: owner,
          name: 'Owen',
          avatarUrl: null,
          spentMinutes: 90,
          taskCount: 1,
        },
        {
          userId: admin,
          name: 'Alice',
          avatarUrl: null,
          spentMinutes: 25,
          taskCount: 2,
        },
      ],
    })
  })

  test('leaves out the time of the tasks of another project', async () => {
    const { users, teamId, addReportTask } = seedReportProject(false)
    const owner = users[OWNER].id
    const task = addReportTask()
    const other = addProject(teamId, 'OTH')
    const [status] = addStatuses(other.id, ['started'])
    const foreign = addTask(other, status?.id ?? '', owner)

    addTimeEntry(task.id, owner, { minutes: 10, date: new Date('2026-12-02') })
    addTimeEntry(foreign.id, owner, { minutes: 5, date: new Date('2026-12-02') })

    const summary = readTimeReport(await report(owner))

    expect(summary.spentMinutes).toBe(10)
    expect(summary.tasks.map(({ key }) => key)).toEqual(['WEB-1'])
  })

  test('counts the days as stored, with sprints on and no matter the sprints', async () => {
    const { users, project, addReportTask } = seedReportProject()
    const owner = users[OWNER].id
    const sprint = addSprint(project, {
      state: 'active',
      startDate: new Date('2026-12-14'),
    })
    const task = addReportTask({ sprintId: sprint.id })

    addTimeEntry(task.id, owner, { minutes: 25, date: new Date('2026-12-02') })

    const summary = readTimeReport(await report(owner))

    expect(summary.spentMinutes).toBe(25)
    expect(summary.sprint).toBeNull()
  })

  test('shows a member the whole task table but only the own row and the team total', async () => {
    const { users, addReportTask } = seedReportProject(false)
    const owner = users[OWNER].id
    const member = users[MEMBER].id
    const task = addReportTask()

    addTimeEntry(task.id, owner, { minutes: 40, date: new Date('2026-12-02') })
    addTimeEntry(task.id, member, { minutes: 15, date: new Date('2026-12-03') })

    const summary = readTimeReport(await report(member))

    expect(summary.spentMinutes).toBe(55)
    expect(summary.tasks[0]?.spentMinutes).toBe(55)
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

  test('shows a guest of the project no row without own time', async () => {
    const { users, project, addReportTask } = seedReportProject(false)
    const task = addReportTask()

    addProjectGuest(project, users[GUEST].id)
    addTimeEntry(task.id, users[OWNER].id, {
      minutes: 40,
      date: new Date('2026-12-02'),
    })

    const summary = readTimeReport(await report(users[GUEST].id))

    expect(summary.spentMinutes).toBe(40)
    expect(summary.people).toEqual([])
  })

  test('answers zeros and empty lists for a period without time', async () => {
    const { users, addReportTask } = seedReportProject(false)

    addReportTask({ estimateMinutes: 60 })

    const summary = readTimeReport(
      await report(users[OWNER].id, '?from=2026-12-05&to=2026-12-05'),
    )

    expect(summary).toEqual({
      period: { from: '2026-12-05', to: '2026-12-05', timeZone: null },
      sprint: null,
      spentMinutes: 0,
      estimateMinutes: 0,
      tasks: [],
      people: [],
    })
  })

  test('accepts a period of 366 days and reads an archived project', async () => {
    const { users, project } = seedReportProject(false)

    project.archivedAt = new Date()

    const response = await report(users[OWNER].id, '?from=2026-01-01&to=2027-01-01')

    expect(response.status).toBe(200)
  })

  test.each([
    '',
    '?from=2026-12-01',
    '?to=2026-12-31',
    '?from=2026-12-1&to=2026-12-31',
    '?from=2026-12-01&to=soon',
    '?from=2026-12-31&to=2026-12-01',
    '?from=2026-01-01&to=2027-01-02',
  ])('answers 400 VALIDATION_FAILED for %j', async (query) => {
    const { users } = seedReportProject(false)

    const response = await report(users[OWNER].id, query)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('answers 401 without a token', async () => {
    seedReportProject(false)

    const response = await api.anonymous.get(
      `${API_ROUTES.workspace().project().timeReport}${DECEMBER}`,
    )

    expect(response.status).toBe(401)
  })

  test('answers 404 to a user of another workspace, an unlisted guest and for an unknown project', async () => {
    const { users } = seedReportProject(false)
    const stranger = addUser('Stranger')
    const other = addWorkspace('other')

    join(stranger.id, other.id, OWNER)
    addProject(other.id, PROJECT_KEY)

    const foreign = await report(stranger.id)
    const guest = await report(users[GUEST].id)
    const unknown = await report(users[OWNER].id, DECEMBER, 'NOPE')

    expect(foreign.status).toBe(404)
    expect(guest.status).toBe(404)
    expect(unknown.status).toBe(404)
  })
})
