import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  burndownResponseSchema,
  sprintResponseSchema,
  taskResponseSchema,
  velocityResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@sprint-charts-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects/WEB${suffix}`
}

function send(
  method: 'get' | 'post' | 'patch',
  { token }: Session,
  path: string,
  body?: object,
) {
  return request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

async function createSprintProject(team: Team) {
  await send('post', team.owner, `${WORKSPACES_PATH}/${team.slug}/projects`, {
    name: 'Website',
    key: PROJECT_KEY,
  })

  await send('patch', team.owner, projectPath(team), { sprintsEnabled: true })
}

async function addSprint(team: Team) {
  const response = await send('post', team.owner, projectPath(team, '/sprints'), {})

  return sprintResponseSchema.parse(response.body).sprint
}

async function addTask(team: Team, body: object) {
  const response = await send('post', team.owner, projectPath(team, '/tasks'), body)

  return taskResponseSchema.parse(response.body).task
}

async function statusIdOf(team: Team, category: string) {
  const statuses = await send('get', team.owner, projectPath(team, '/statuses'))

  const found = (statuses.body.statuses as { id: string; category: string }[]).find(
    (status) => status.category === category,
  )

  return found?.id ?? ''
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the charts of a sprint on PostgreSQL', () => {
  test('rebuilds the burndown from the history and reports the velocity', async () => {
    const team = await createTeam()

    await createSprintProject(team)

    const sprint = await addSprint(team)
    const next = await addSprint(team)
    const done = await statusIdOf(team, 'done')

    const finished = await addTask(team, {
      title: 'Finished',
      points: 5,
      sprintId: sprint.id,
    })

    await addTask(team, { title: 'Open', points: 8, sprintId: sprint.id })

    await send('post', team.owner, projectPath(team, `/sprints/${sprint.id}/start`))

    await addTask(team, { title: 'Late', points: 3, sprintId: sprint.id })

    await send('patch', team.owner, projectPath(team, `/tasks/${finished.number}`), {
      statusId: done,
    })

    const complete = await send(
      'post',
      team.owner,
      projectPath(team, `/sprints/${sprint.id}/complete`),
      { moveTo: next.id },
    )

    expect(complete.status).toBe(200)

    const burndown = await send(
      'get',
      team.owner,
      projectPath(team, `/sprints/${sprint.id}/burndown?timeZone=UTC`),
    )

    expect(burndown.status).toBe(200)

    const { days } = burndownResponseSchema.parse(burndown.body).burndown

    expect(days).toHaveLength(1)
    expect(days[0]).toMatchObject({ scope: 16, remaining: 11 })

    const velocity = await send(
      'get',
      team.owner,
      projectPath(team, '/sprints/velocity'),
    )

    expect(velocityResponseSchema.parse(velocity.body).sprints).toEqual([
      expect.objectContaining({
        id: sprint.id,
        startPoints: 13,
        completedPoints: 5,
      }),
    ])
  })

  test('answers 404 to a user of another workspace', async () => {
    const team = await createTeam()
    const stranger = await createTeam()

    await createSprintProject(team)

    const sprint = await addSprint(team)

    const response = await send(
      'get',
      stranger.owner,
      projectPath(team, `/sprints/${sprint.id}/burndown`),
    )

    const velocity = await send(
      'get',
      stranger.owner,
      projectPath(team, '/sprints/velocity'),
    )

    expect(response.status).toBe(404)
    expect(velocity.status).toBe(404)
  })
})
