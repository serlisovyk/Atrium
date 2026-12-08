import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { projectResponseSchema, taskResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import {
  createIntegrationApp,
  createIntegrationHelpers,
  type Session,
  type Team,
} from '../support/integration'
import { WORKSPACES_PATH } from '../support/requests'

const EMAIL_DOMAIN = '@tasks-integration.test'

const WEBSITE = { name: 'Website', key: 'WEB' }

const PARALLEL_CREATES = 12

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectsPath(team: Pick<Team, 'slug'>) {
  return `${WORKSPACES_PATH}/${team.slug}/projects`
}

function tasksPath(team: Pick<Team, 'slug'>, key = 'WEB') {
  return `${projectsPath(team)}/${key}/tasks`
}

async function createProject({ token }: Session, team: Pick<Team, 'slug'>) {
  const response = await request(server)
    .post(projectsPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send(WEBSITE)

  return projectResponseSchema.parse(response.body).project
}

function createTask({ token }: Session, team: Pick<Team, 'slug'>, title: string) {
  return request(server)
    .post(tasksPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send({ title })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the tasks of a project on PostgreSQL', () => {
  test('two tasks created at the same moment never get the same number', async () => {
    const team = await createTeam()

    const project = await createProject(team.owner, team)

    const responses = await Promise.all(
      Array.from({ length: PARALLEL_CREATES }, (_, index) =>
        createTask(team.owner, team, `Task ${index}`),
      ),
    )

    const numbers = responses.map(
      ({ body }) => taskResponseSchema.parse(body).task.number,
    )

    const ranks = (
      await prisma.task.findMany({
        where: { projectId: project.id },
        select: { rank: true },
      })
    ).map(({ rank }) => rank)

    expect(responses.map(({ status }) => status)).toEqual(
      Array.from({ length: PARALLEL_CREATES }, () => 201),
    )
    expect(numbers.toSorted((first, second) => first - second)).toEqual(
      Array.from({ length: PARALLEL_CREATES }, (_, index) => index + 1),
    )
    expect(new Set(ranks).size).toBe(PARALLEL_CREATES)
  })

  test('the numbers of two projects are counted apart', async () => {
    const team = await createTeam()

    await createProject(team.owner, team)

    await request(server)
      .post(projectsPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ name: 'Mobile', key: 'MOB' })

    await createTask(team.owner, team, 'First')

    const response = await request(server)
      .post(tasksPath(team, 'MOB'))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'In another project' })

    expect(taskResponseSchema.parse(response.body).task.key).toBe('MOB-1')
  })
})
