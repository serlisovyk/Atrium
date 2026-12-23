import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  searchResponseSchema,
  taskFeedResponseSchema,
  timeEntriesResponseSchema,
  trashResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addMembership,
  deleteAccount,
  readTask,
  registerAccount,
} from '@tests/support/integration/account-deletion'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@account-delete-readers-integration.test'

const DAY = '2026-12-22'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
const { uniqueEmail, createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

function projectRoutes({ slug }: Team) {
  return API_ROUTES.workspace(slug).project(PROJECT_KEY)
}

async function seedLeftWork() {
  const team = await createTeam()
  const account = await registerAccount(api, uniqueEmail())

  await addMembership(prisma, team, account.id, 'admin')
  await createProject(api, team)

  const task = await createTask(api, team, account, { title: 'Survivor' })
  const trashed = await createTask(api, team, account)

  const routes = projectRoutes(team)
  const caller = api.as(account)

  await caller.post(routes.task(task.number).comments(), { body: 'Remember me' })
  await caller.post(routes.task(task.number).timeEntries(), {
    date: DAY,
    minutes: 30,
  })
  await caller.delete(routes.tasks(trashed.number))
  await deleteAccount(api, account)

  return { team, taskNumber: task.number, trashedNumber: trashed.number }
}

describe('the reads after an account deletion on PostgreSQL', () => {
  let work: Awaited<ReturnType<typeof seedLeftWork>>

  beforeAll(async () => {
    work = await seedLeftWork()
  })

  function read(path: string) {
    return api.as(work.team.owner).get(path)
  }

  test('answer the task without a creator', async () => {
    const { team, taskNumber } = work

    const task = await readTask(api, team, taskNumber, PROJECT_KEY)

    expect(task.creatorId).toBeNull()
  })

  test('answer the feed without the person', async () => {
    const response = await read(projectRoutes(work.team).task(work.taskNumber).feed)

    const { items } = taskFeedResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(items.length).toBeGreaterThan(1)
    expect(JSON.stringify(items)).toContain('Remember me')
  })

  test('answer the time entries without the author', async () => {
    const response = await read(
      projectRoutes(work.team).task(work.taskNumber).timeEntries(),
    )

    const { entries } = timeEntriesResponseSchema.parse(response.body)

    expect(entries).toMatchObject([{ author: null, minutes: 30 }])
  })

  test('answer the trash without the person', async () => {
    const response = await read(projectRoutes(work.team).trash())

    const { tasks } = trashResponseSchema.parse(response.body)

    expect(tasks).toMatchObject([
      { number: work.trashedNumber, creatorId: null, deletedBy: null },
    ])
  })

  test('find the comment without its author', async () => {
    const response = await read(
      `${API_ROUTES.workspace(work.team.slug).search}?searchTerm=Remember`,
    )

    const { comments } = searchResponseSchema.parse(response.body)

    expect(comments).toMatchObject([{ author: null }])
  })

  test.each([
    ['analytics', (team: Team) => projectRoutes(team).analytics],
    ['workload', (team: Team) => projectRoutes(team).workload],
    [
      'time report',
      (team: Team) => `${projectRoutes(team).timeReport}?from=${DAY}&to=${DAY}`,
    ],
    ['audit log', (team: Team) => API_ROUTES.workspace(team.slug).audit],
    ['members', (team: Team) => API_ROUTES.workspace(team.slug).members()],
    ['board', (team: Team) => projectRoutes(team).board],
  ])('answer the %s', async (_name, path) => {
    const response = await read(path(work.team))

    expect(response.status).toBe(200)
  })
})
