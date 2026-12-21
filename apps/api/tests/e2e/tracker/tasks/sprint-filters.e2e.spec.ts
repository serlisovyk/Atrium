import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seed() {
  const taskProject = seedTaskProject()

  taskProject.project.sprintsEnabled = true

  const statusId = taskProject.statuses[1]?.id ?? ''

  const planned = addSprint(taskProject.project)
  const active = addSprint(taskProject.project, { state: 'active' })

  const { project, users } = taskProject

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

  return { ...taskProject, planned, active, inPlanned, inActive, subOfActive, loose }
}

async function listNumbers(userId: string, query: string) {
  const response = await api
    .as(userId)
    .get(`${API_ROUTES.workspace().project().tasks()}?${query}`)

  expect(response.status).toBe(200)

  return tasksResponseSchema.parse(response.body).tasks.map(({ number }) => number)
}

async function boardNumbers(userId: string, query = '') {
  const path = `${API_ROUTES.workspace().project().board}${query}`

  const response = await api.as(userId).get(path)

  expect(response.status).toBe(200)

  return boardResponseSchema.parse(response.body).tasks.map(({ number }) => number)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks, the sprint filter', () => {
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

    const response = await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().project().tasks()}?sprint=current`)

    expect(response.status).toBe(400)
  })
})

describe('GET /api/v1/workspaces/:slug/projects/:key/board, the sprint filter', () => {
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
