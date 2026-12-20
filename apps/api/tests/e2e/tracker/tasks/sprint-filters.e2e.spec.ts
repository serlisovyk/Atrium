import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seed() {
  const seeded = seedTaskProject()

  seeded.project.sprintsEnabled = true

  const statusId = seeded.statuses[1]?.id ?? ''

  const planned = addSprint(seeded.project)
  const active = addSprint(seeded.project, { state: 'active' })

  const { project, users } = seeded

  const inPlanned = addTask(project, statusId, users[OWNER].id, {
    sprintId: planned.id,
  })
  const inActive = addTask(project, statusId, users[OWNER].id, {
    sprintId: active.id,
  })
  const subOfActive = addTask(project, statusId, users[OWNER].id, {
    sprintId: active.id,
    parentId: inActive.id,
  })
  const loose = addTask(project, statusId, users[OWNER].id)

  return { ...seeded, planned, active, inPlanned, inActive, subOfActive, loose }
}

async function listNumbers(userId: string, query: string) {
  const response = await sendAs(
    server,
    jwtService,
    'get',
    userId,
    `${tasksPath()}?${query}`,
  )

  expect(response.status).toBe(200)

  return tasksResponseSchema.parse(response.body).tasks.map(({ number }) => number)
}

async function boardNumbers(userId: string, query = '') {
  const path = `${tasksPath().replace(/\/tasks$/, '/board')}${query}`

  const response = await sendAs(server, jwtService, 'get', userId, path)

  expect(response.status).toBe(200)

  return boardResponseSchema.parse(response.body).tasks.map(({ number }) => number)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the sprint filter of the task list', () => {
  test('without it, every task is listed', async () => {
    const { users } = seed()

    expect(await listNumbers(users[OWNER].id, '')).toEqual([1, 2, 3, 4])
  })

  test('takes the id of a sprint, or a comma list of them', async () => {
    const { users, planned, active } = seed()

    expect(await listNumbers(users[OWNER].id, `sprint=${planned.id}`)).toEqual([1])
    expect(
      await listNumbers(users[OWNER].id, `sprint=${planned.id},${active.id}`),
    ).toEqual([1, 2, 3])
  })

  test('takes none for the backlog and active for the active sprint', async () => {
    const { users, planned } = seed()

    expect(await listNumbers(users[OWNER].id, 'sprint=none')).toEqual([4])
    expect(await listNumbers(users[OWNER].id, 'sprint=active')).toEqual([2, 3])
    expect(await listNumbers(users[OWNER].id, `sprint=none,${planned.id}`)).toEqual([
      1, 4,
    ])
  })

  test('takes all for every task', async () => {
    const { users } = seed()

    expect(await listNumbers(users[OWNER].id, 'sprint=all')).toEqual([1, 2, 3, 4])
  })

  test('refuses a value that is not an id or a keyword, 400', async () => {
    const { users } = seed()

    const response = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      `${tasksPath()}?sprint=current`,
    )

    expect(response.status).toBe(400)
  })
})

describe('the sprint filter of the board', () => {
  test('shows the active sprint by default while sprints are switched on', async () => {
    const { users } = seed()

    expect(await boardNumbers(users[OWNER].id)).toEqual([2, 3])
  })

  test('shows every task when sprints are on but none is active', async () => {
    const { users, active } = seed()

    active.state = 'completed'

    expect(await boardNumbers(users[OWNER].id)).toEqual([1, 2, 3, 4])
  })

  test('shows every task while sprints are switched off', async () => {
    const { users, project } = seed()

    project.sprintsEnabled = false

    expect(await boardNumbers(users[OWNER].id)).toEqual([1, 2, 3, 4])
  })

  test('takes the same sprint filter as the list, all included', async () => {
    const { users, planned } = seed()

    expect(await boardNumbers(users[OWNER].id, '?sprint=all')).toEqual([1, 2, 3, 4])
    expect(await boardNumbers(users[OWNER].id, `?sprint=${planned.id}`)).toEqual([1])
    expect(await boardNumbers(users[OWNER].id, '?sprint=none')).toEqual([4])
  })
})
