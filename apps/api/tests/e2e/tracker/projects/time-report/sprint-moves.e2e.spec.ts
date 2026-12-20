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
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { readTimeReport } from '@tests/support/http/time-report'
import { sprintReportPath } from '@tests/support/paths/time-report'
import { addSprint } from '@tests/support/seed/sprints'
import { addTaskEvent } from '@tests/support/seed/tasks'
import { addTimeEntry, seedReportProject } from '@tests/support/seed/time'

const { OWNER } = WORKSPACE_ROLE

const NOW = new Date('2026-12-17T10:00:00.000Z')

let app: INestApplication
let jwtService: JwtService
let server: App

function report(userId: string, id: string, query = '') {
  return sendAs(server, jwtService, 'get', userId, sprintReportPath(id, query))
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

describe('GET /api/v1/workspaces/:slug/projects/:key/sprints/:id/time-report, moves between sprints', () => {
  test('counts the time of a task that moved on by the days it was in each sprint', async () => {
    const { users, project, addReportTask } = seedReportProject()
    const owner = users[OWNER].id
    const first = addSprint(project, {
      state: 'completed',
      startDate: new Date('2026-12-07'),
      endDate: new Date('2026-12-13'),
      updatedAt: new Date('2026-12-13T18:00:00.000Z'),
    })
    const second = addSprint(project, {
      state: 'active',
      startDate: new Date('2026-12-14'),
      endDate: new Date('2026-12-20'),
    })
    const task = addReportTask({ sprintId: second.id })

    addTaskEvent(
      task.id,
      owner,
      {
        type: 'sprint_changed',
        before: { sprintId: first.id },
        after: { sprintId: second.id },
      },
      new Date('2026-12-10T09:00:00.000Z'),
    )

    addTimeEntry(task.id, owner, { minutes: 30, date: new Date('2026-12-09') })
    addTimeEntry(task.id, owner, { minutes: 50, date: new Date('2026-12-12') })
    addTimeEntry(task.id, owner, { minutes: 20, date: new Date('2026-12-15') })

    const before = readTimeReport(await report(owner, first.id))
    const after = readTimeReport(await report(owner, second.id))

    expect(before.spentMinutes).toBe(30)
    expect(after.spentMinutes).toBe(20)
    expect(before.tasks.map(({ key }) => key)).toEqual(['WEB-1'])
  })

  test('puts the move into the day of the time zone', async () => {
    const { users, project, addReportTask } = seedReportProject()
    const owner = users[OWNER].id
    const first = addSprint(project, {
      state: 'completed',
      startDate: new Date('2026-12-07'),
      endDate: new Date('2026-12-13'),
      updatedAt: new Date('2026-12-13T18:00:00.000Z'),
    })
    const second = addSprint(project, {
      state: 'active',
      startDate: new Date('2026-12-10'),
    })
    const task = addReportTask({ sprintId: second.id })

    addTaskEvent(
      task.id,
      owner,
      {
        type: 'sprint_changed',
        before: { sprintId: first.id },
        after: { sprintId: second.id },
      },
      new Date('2026-12-10T22:30:00.000Z'),
    )

    addTimeEntry(task.id, owner, { minutes: 30, date: new Date('2026-12-10') })

    const utcFirst = readTimeReport(await report(owner, first.id))
    const utcSecond = readTimeReport(await report(owner, second.id))
    const kyivFirst = readTimeReport(
      await report(owner, first.id, '?tz=Europe/Kyiv'),
    )
    const kyivSecond = readTimeReport(
      await report(owner, second.id, '?tz=Europe/Kyiv'),
    )

    expect([utcFirst.spentMinutes, utcSecond.spentMinutes]).toEqual([0, 30])
    expect([kyivFirst.spentMinutes, kyivSecond.spentMinutes]).toEqual([30, 0])
  })

  test('keeps the last days of a sprint when its completion moved the open task on', async () => {
    const { users, project, addReportTask } = seedReportProject()
    const owner = users[OWNER].id
    const completedAt = new Date('2026-12-11T18:00:00.000Z')
    const first = addSprint(project, {
      state: 'completed',
      startDate: new Date('2026-12-07'),
      endDate: new Date('2026-12-11'),
      updatedAt: completedAt,
    })
    const second = addSprint(project, { state: 'planned' })
    const task = addReportTask({ sprintId: second.id, estimateMinutes: 120 })

    addTaskEvent(
      task.id,
      owner,
      {
        type: 'sprint_changed',
        before: { sprintId: first.id },
        after: { sprintId: second.id },
      },
      completedAt,
    )

    addTimeEntry(task.id, owner, { minutes: 45, date: new Date('2026-12-11') })

    const summary = readTimeReport(await report(owner, first.id))

    expect(summary.spentMinutes).toBe(45)
    expect(summary.tasks).toHaveLength(1)
    expect(summary.tasks[0]).toMatchObject({
      estimateMinutes: 120,
      differenceMinutes: -75,
    })
  })
})
