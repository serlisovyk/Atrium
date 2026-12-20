import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  tasksResponseSchema,
  WORKSPACE_ROLE,
  type TaskPriority,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addLabel, addProjectGuest } from '@tests/support/seed/projects'
import { addTask, addTaskLabel, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const TODAY = 'today=2026-12-09'

let app: INestApplication
let jwtService: JwtService
let server: App

function seed() {
  const seeded = seedTaskProject()

  const [backlog, unstarted, started, done, canceled] = seeded.statuses.map(
    ({ id }) => id,
  ) as [string, string, string, string, string]

  const add = (statusId: string, changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(seeded.project, statusId, seeded.users[OWNER].id, changes)

  return { ...seeded, backlog, unstarted, started, done, canceled, add }
}

async function numbers(userId: string, query: string) {
  const response = await sendAs(
    server,
    jwtService,
    'get',
    userId,
    `${tasksPath()}?${query}`,
  )

  expect(response.status).toBe(200)

  const { tasks, total } = tasksResponseSchema.parse(response.body)

  return { numbers: tasks.map(({ number }) => number), total }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET .../tasks filters', () => {
  test('answers every task and the total without a parameter', async () => {
    const { users, add, backlog, done } = seed()

    add(backlog)
    add(done)

    expect(await numbers(users[OWNER].id, '')).toEqual({ numbers: [1, 2], total: 2 })
  })

  test('filters by status, any of several', async () => {
    const { users, add, backlog, started, done } = seed()

    add(backlog)
    add(started)
    add(done)

    expect(await numbers(users[OWNER].id, `statusId=${started}`)).toMatchObject({
      numbers: [2],
    })
    expect(
      await numbers(users[OWNER].id, `statusId=${started},${done}`),
    ).toMatchObject({ numbers: [2, 3], total: 2 })
  })

  test('filters by status category', async () => {
    const { users, add, backlog, done, canceled } = seed()

    add(backlog)
    add(done)
    add(canceled)

    expect(await numbers(users[OWNER].id, 'category=done,canceled')).toMatchObject({
      numbers: [2, 3],
    })
  })

  test('narrows a status and a category to the tasks that fit both', async () => {
    const { users, add, backlog, done } = seed()

    add(backlog)
    add(done)

    expect(
      await numbers(users[OWNER].id, `statusId=${backlog}&category=done`),
    ).toMatchObject({ numbers: [], total: 0 })
  })

  test('filters by assignee: a person, me and nobody', async () => {
    const { users, add, backlog } = seed()

    add(backlog, { assigneeId: users[MEMBER].id })
    add(backlog, { assigneeId: users[OWNER].id })
    add(backlog)

    expect(
      await numbers(users[OWNER].id, `assignee=${users[MEMBER].id}`),
    ).toMatchObject({ numbers: [1] })
    expect(await numbers(users[OWNER].id, 'assignee=me')).toMatchObject({
      numbers: [2],
    })
    expect(await numbers(users[MEMBER].id, 'assignee=me')).toMatchObject({
      numbers: [1],
    })
    expect(await numbers(users[OWNER].id, 'assignee=none')).toMatchObject({
      numbers: [3],
    })
    expect(await numbers(users[OWNER].id, 'assignee=me,none')).toMatchObject({
      numbers: [2, 3],
    })
  })

  test('filters by label, a task with any of them', async () => {
    const { users, add, backlog, project } = seed()

    const bug = addLabel(project.id, 'Bug')

    const chore = addLabel(project.id, 'Chore')

    addTaskLabel(add(backlog).id, bug.id)
    addTaskLabel(add(backlog).id, chore.id)
    add(backlog)

    expect(await numbers(users[OWNER].id, `labelId=${bug.id}`)).toMatchObject({
      numbers: [1],
    })
    expect(
      await numbers(users[OWNER].id, `labelId=${bug.id},${chore.id}`),
    ).toMatchObject({ numbers: [1, 2], total: 2 })
  })

  test('filters by priority', async () => {
    const { users, add, backlog } = seed()

    const priorities: TaskPriority[] = ['none', 'low', 'high', 'urgent']

    for (const priority of priorities) add(backlog, { priority })

    expect(await numbers(users[OWNER].id, 'priority=high,urgent')).toMatchObject({
      numbers: [3, 4],
    })
  })

  test('filters the overdue tasks, leaving out those that are closed', async () => {
    const { users, add, backlog, done } = seed()

    add(backlog, { dueDate: new Date('2026-12-08') })
    add(backlog, { dueDate: new Date('2026-12-09') })
    add(backlog)
    add(done, { dueDate: new Date('2026-12-01'), closedAt: new Date() })

    expect(
      await numbers(users[OWNER].id, `deadline=overdue&${TODAY}`),
    ).toMatchObject({
      numbers: [1],
    })
  })

  test('filters the tasks due this week, Monday to Sunday', async () => {
    const { users, add, backlog } = seed()

    for (const day of ['06', '07', '09', '13', '14']) {
      add(backlog, { dueDate: new Date(`2026-12-${day}`) })
    }

    add(backlog)

    expect(
      await numbers(users[OWNER].id, `deadline=thisWeek&${TODAY}`),
    ).toMatchObject({
      numbers: [2, 3, 4],
    })
  })

  test('filters the tasks without a deadline, with no today', async () => {
    const { users, add, backlog } = seed()

    add(backlog, { dueDate: new Date('2026-12-09') })
    add(backlog)

    expect(await numbers(users[OWNER].id, 'deadline=none')).toMatchObject({
      numbers: [2],
    })
  })

  test('joins several deadline filters as alternatives', async () => {
    const { users, add, backlog } = seed()

    add(backlog, { dueDate: new Date('2026-12-01') })
    add(backlog, { dueDate: new Date('2026-12-10') })
    add(backlog, { dueDate: new Date('2027-01-10') })
    add(backlog)

    expect(
      await numbers(users[OWNER].id, `deadline=overdue,none&${TODAY}`),
    ).toMatchObject({ numbers: [1, 4] })
  })

  test('searches the title without regard to case', async () => {
    const { users, add, backlog } = seed()

    add(backlog, { title: 'Fix the Login form' })
    add(backlog, { title: 'Write docs' })

    expect(await numbers(users[OWNER].id, 'search=LOGIN')).toMatchObject({
      numbers: [1],
    })
    expect(await numbers(users[OWNER].id, 'search=nothing')).toMatchObject({
      numbers: [],
      total: 0,
    })
  })

  test.each(['WEB-2', 'web-2', '2'])(
    'finds the task numbered by %s',
    async (search) => {
      const { users, add, backlog } = seed()

      add(backlog, { title: 'First' })
      add(backlog, { title: 'Second' })
      add(backlog, { title: 'Third' })

      expect(await numbers(users[OWNER].id, `search=${search}`)).toMatchObject({
        numbers: [2],
      })
    },
  )

  test('finds a number and a title that contains it together', async () => {
    const { users, add, backlog } = seed()

    add(backlog, { title: 'Release 2' })
    add(backlog, { title: 'Second' })

    expect(await numbers(users[OWNER].id, 'search=2')).toMatchObject({
      numbers: [1, 2],
    })
  })

  test('does not find a number by the key of another project', async () => {
    const { users, add, backlog } = seed()

    add(backlog)

    expect(await numbers(users[OWNER].id, 'search=API-1')).toMatchObject({
      numbers: [],
    })
  })

  test('lists a subtask as a row of its own', async () => {
    const { users, add, backlog, done } = seed()

    const parent = add(backlog)

    add(done, { parentId: parent.id })

    expect(await numbers(users[OWNER].id, `statusId=${done}`)).toMatchObject({
      numbers: [2],
    })
  })

  test('combines every filter: mine, high, overdue, by deadline', async () => {
    const { users, add, backlog, started, done } = seed()

    const mine = { assigneeId: users[OWNER].id, priority: 'high' } as const

    add(started, { ...mine, dueDate: new Date('2026-12-05') })
    add(backlog, { ...mine, dueDate: new Date('2026-12-02') })
    add(backlog, { ...mine, dueDate: new Date('2026-12-20') })
    add(backlog, { ...mine, priority: 'low', dueDate: new Date('2026-12-01') })
    add(backlog, { priority: 'high', dueDate: new Date('2026-12-01') })
    add(done, { ...mine, dueDate: new Date('2026-12-01'), closedAt: new Date() })

    expect(
      await numbers(
        users[OWNER].id,
        `assignee=me&priority=high&deadline=overdue&${TODAY}&sort=dueDate`,
      ),
    ).toEqual({ numbers: [2, 1], total: 2 })
  })

  test('answers the same filters to a guest of the project', async () => {
    const { users, add, backlog, project } = seed()

    add(backlog, { priority: 'high' })

    addProjectGuest(project, users[GUEST].id)

    expect(await numbers(users[GUEST].id, 'priority=high')).toMatchObject({
      numbers: [1],
    })
  })
})
