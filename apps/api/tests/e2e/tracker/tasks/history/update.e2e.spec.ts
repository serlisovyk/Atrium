import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seed(changes = {}) {
  const seeded = seedTaskProject()

  addProjectGuest(seeded.project, seeded.users[GUEST].id)

  const task = addTask(
    seeded.project,
    seeded.statuses[1]?.id ?? '',
    seeded.users[OWNER].id,
    changes,
  )

  return { ...seeded, task }
}

function update(userId: string, body: object, number = 1) {
  return sendAs(
    server,
    jwtService,
    'patch',
    userId,
    tasksPath(PROJECT_KEY, TEAM_SLUG, `/${number}`),
    body,
  )
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the history of a changed task', () => {
  test('holds the status with its category before and after', async () => {
    const { users, statuses, task } = seed()

    const response = await update(users[MEMBER].id, { statusId: statuses[3]?.id })

    expect(response.status).toBe(200)
    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'status_changed',
        actorId: users[MEMBER].id,
        before: { statusId: statuses[1]?.id, category: 'unstarted' },
        after: { statusId: statuses[3]?.id, category: 'done' },
      },
    ])
  })

  test('holds the assignee, set and then cleared', async () => {
    const { users, task } = seed()

    await update(users[ADMIN].id, { assigneeId: users[MEMBER].id })
    await update(users[ADMIN].id, { assigneeId: null })

    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'assignee_changed',
        actorId: users[ADMIN].id,
        before: { assigneeId: null },
        after: { assigneeId: users[MEMBER].id },
      },
      {
        type: 'assignee_changed',
        actorId: users[ADMIN].id,
        before: { assigneeId: users[MEMBER].id },
        after: { assigneeId: null },
      },
    ])
  })

  test('holds the priority, the due date, the estimate and the title', async () => {
    const { users, task } = seed({
      dueDate: new Date('2026-12-31'),
      estimateMinutes: 60,
      priority: 'low',
    })

    await update(users[OWNER].id, { priority: 'urgent' })
    await update(users[OWNER].id, { dueDate: '2027-01-15' })
    await update(users[OWNER].id, { estimateMinutes: null })
    await update(users[OWNER].id, { title: '  Renamed  ' })

    const actorId = users[OWNER].id

    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'priority_changed',
        actorId,
        before: { priority: 'low' },
        after: { priority: 'urgent' },
      },
      {
        type: 'due_date_changed',
        actorId,
        before: { dueDate: '2026-12-31' },
        after: { dueDate: '2027-01-15' },
      },
      {
        type: 'estimate_changed',
        actorId,
        before: { estimateMinutes: 60 },
        after: { estimateMinutes: null },
      },
      {
        type: 'title_changed',
        actorId,
        before: { title: 'Task 1' },
        after: { title: 'Renamed' },
      },
    ])
  })

  test('holds the description without its text', async () => {
    const { users, task } = seed({ description: 'Old text' })

    await update(users[OWNER].id, { description: 'New text' })

    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'description_changed',
        actorId: users[OWNER].id,
        before: null,
        after: null,
      },
    ])
  })

  test('holds the parent, made and then removed', async () => {
    const { users, project, statuses, task } = seed()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    await update(users[OWNER].id, { parentId: parent.id })
    await update(users[OWNER].id, { parentId: null })

    expect(
      taskEventsOf(task.id).map(({ before, after }) => [before, after]),
    ).toEqual([
      [{ parentId: null }, { parentId: parent.id }],
      [{ parentId: parent.id }, { parentId: null }],
    ])
    expect(taskEventsOf(parent.id)).toEqual([])
  })

  test('is two events when the title and the priority change together', async () => {
    const { users, task } = seed()

    const response = await update(users[OWNER].id, {
      title: 'Renamed',
      priority: 'high',
    })

    expect(response.status).toBe(200)
    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual([
      'priority_changed',
      'title_changed',
    ])
  })

  test('is only the fields that differ when a body repeats some values', async () => {
    const { users, task } = seed({ title: 'Plan', priority: 'high' })

    await update(users[OWNER].id, { title: 'Plan', priority: 'low' })

    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual([
      'priority_changed',
    ])
  })

  test('is empty when a change alters nothing', async () => {
    const { users, statuses } = seed({
      title: 'Plan',
      description: 'Text',
      priority: 'high',
      estimateMinutes: 30,
      dueDate: new Date('2026-12-31'),
      assigneeId: null,
    })

    const response = await update(users[OWNER].id, {
      title: '  Plan ',
      description: 'Text',
      statusId: statuses[1]?.id,
      assigneeId: null,
      priority: 'high',
      estimateMinutes: 30,
      dueDate: '2026-12-31',
      parentId: null,
    })

    expect(response.status).toBe(200)
    expect(db.taskEvents).toEqual([])
  })

  test('has a guest as the actor of the status change of their own task', async () => {
    const { users, project, statuses } = seed()

    const own = addTask(project, statuses[1]?.id ?? '', users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    await update(users[GUEST].id, { statusId: statuses[2]?.id }, own.number)

    expect(taskEventsOf(own.id)).toEqual([
      {
        type: 'status_changed',
        actorId: users[GUEST].id,
        before: { statusId: statuses[1]?.id, category: 'unstarted' },
        after: { statusId: statuses[2]?.id, category: 'started' },
      },
    ])
  })

  test.each([
    [
      'a status of no project',
      { statusId: UNKNOWN_ID, title: 'Renamed' },
      400,
      OWNER,
    ],
    ['a parent that does not exist', { parentId: UNKNOWN_ID }, 422, OWNER],
    [
      'an assignee who cannot see the project',
      { assigneeId: UNKNOWN_ID },
      422,
      OWNER,
    ],
    ['an empty body', {}, 400, OWNER],
    ['a guest who changes more than the status', { title: 'Mine' }, 403, GUEST],
  ])('is empty after %s', async (_label, body, status, role) => {
    const { users } = seed()

    const response = await update(users[role].id, body)

    expect(response.status).toBe(status)
    expect(db.taskEvents).toEqual([])
  })

  test('is empty after a change of a task that does not exist', async () => {
    const { users } = seed()

    const response = await update(users[OWNER].id, { title: 'Renamed' }, 9)

    expect(response.status).toBe(404)
    expect(db.taskEvents).toEqual([])
  })
})
