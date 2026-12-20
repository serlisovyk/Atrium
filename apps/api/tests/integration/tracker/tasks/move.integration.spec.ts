import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { projectResponseSchema, taskResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@move-integration.test'

const SHARED_RANK = 'V'

let app: INestApplication
let prisma: PrismaService
let server: App
let queries: QueryCounter

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function callAs({ token }: Session, path: string, body: object) {
  return request(server)
    .post(path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function projectPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects/WEB${suffix}`
}

async function createTasks(team: Team, titles: string[]) {
  const ids: string[] = []

  for (const title of titles) {
    const response = await callAs(team.owner, projectPath(team, '/tasks'), { title })

    ids.push(taskResponseSchema.parse(response.body).task.id)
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

async function createProject(team: Team) {
  const response = await callAs(
    team.owner,
    `${WORKSPACES_PATH}/${team.slug}/projects`,
    { name: 'Website', key: PROJECT_KEY },
  )

  return projectResponseSchema.parse(response.body).project.id
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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

  return callAs(team.owner, projectPath(team, `/tasks/${number}/move`), {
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

    const projectId = await createProject(team)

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

    const projectId = await createProject(team)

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
