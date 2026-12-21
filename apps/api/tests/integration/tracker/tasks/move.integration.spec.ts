import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@move-integration.test'

const SHARED_RANK = 'V'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let queries: QueryCounter

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createTasks(team: Team, titles: string[]) {
  const ids: string[] = []

  for (const title of titles) {
    const task = await createTask(api, team, team.owner, { title })

    ids.push(task.id)
  }

  return ids
}

async function columnOf(projectId: string) {
  const rows = await prisma.db.task.findMany({
    where: { projectId },
    select: { id: true, rank: true },
    orderBy: [{ rank: 'asc' }, { id: 'asc' }],
  })

  return rows
}

async function createProjectId(team: Team) {
  const project = await createProject(api, team, PROJECT_KEY, {
    name: 'Website',
  })

  return project.id
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  queries = await startQueryCounter()
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

async function moveBelow(team: Team, taskId: string, beforeId: string | undefined) {
  const { number, statusId } = await prisma.db.task.findUniqueOrThrow({
    where: { id: taskId },
    select: { number: true, statusId: true },
  })

  return api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().task(number).move, {
      statusId,
      beforeId,
      afterId: null,
    })
}

async function shareOneRank(projectId: string) {
  await prisma.db.task.updateMany({
    where: { projectId },
    data: { rank: SHARED_RANK },
  })

  return (await columnOf(projectId)).map(({ id }) => id)
}

describe('moving a task on PostgreSQL', () => {
  test('renumbers a column whose tasks share a rank, keeping the order', async () => {
    const team = await createTeam()

    const projectId = await createProjectId(team)

    await createTasks(team, ['A', 'B', 'C', 'D'])

    const [first, second, third, fourth] = await shareOneRank(projectId)

    const response = await moveBelow(team, first ?? '', second)

    const after = await columnOf(projectId)

    expect(response.status).toBe(200)
    expect(after.map(({ id }) => id)).toEqual([second, first, third, fourth])
    expect(new Set(after.map(({ rank }) => rank)).size).toBe(4)
  })

  test('renumbers in the same number of queries whatever the size of the column', async () => {
    const team = await createTeam()

    const projectId = await createProjectId(team)

    async function measureMove(titles: string[]) {
      await createTasks(team, titles)

      const [first, second] = await shareOneRank(projectId)

      queries.reset()

      const response = await moveBelow(team, first ?? '', second)

      expect(response.status).toBe(200)

      return queries.count()
    }

    const small = await measureMove(['A', 'B', 'C'])

    const large = await measureMove(['D', 'E', 'F', 'G', 'H'])

    expect(large).toBe(small)
  })
})
