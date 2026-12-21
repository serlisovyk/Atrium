import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  burndownResponseSchema,
  sprintResponseSchema,
  statusesResponseSchema,
  taskResponseSchema,
  velocityResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@sprint-charts-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createSprintProject(team: Team) {
  await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, {
    name: 'Website',
    key: PROJECT_KEY,
  })

  await api
    .as(team.owner)
    .patch(API_ROUTES.workspace(team.slug).project().root, { sprintsEnabled: true })
}

async function addSprint(team: Team) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().sprints(), {})

  return sprintResponseSchema.parse(response.body).sprint
}

async function addTask(team: Team, body: object) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().tasks(), body)

  return taskResponseSchema.parse(response.body).task
}

async function statusIdOf(team: Team, category: string) {
  const statuses = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project().statuses())

  const matchingStatus = statusesResponseSchema
    .parse(statuses.body)
    .statuses.find((status) => status.category === category)

  return matchingStatus?.id ?? ''
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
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

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().sprintStart(sprint.id))

    await addTask(team, { title: 'Late', points: 3, sprintId: sprint.id })

    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().tasks(finished.number), {
        statusId: done,
      })

    const complete = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().sprintComplete(sprint.id), {
        moveTo: next.id,
      })

    expect(complete.status).toBe(200)

    const burndown = await api
      .as(team.owner)
      .get(
        `${API_ROUTES.workspace(team.slug).project().sprintBurndown(sprint.id)}?timeZone=UTC`,
      )

    expect(burndown.status).toBe(200)

    const { days } = burndownResponseSchema.parse(burndown.body).burndown

    expect(days).toHaveLength(1)
    expect(days[0]).toMatchObject({ scope: 16, remaining: 11 })

    const velocity = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().sprintVelocity)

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

    const response = await api
      .as(stranger.owner)
      .get(API_ROUTES.workspace(team.slug).project().sprintBurndown(sprint.id))

    const velocity = await api
      .as(stranger.owner)
      .get(API_ROUTES.workspace(team.slug).project().sprintVelocity)

    expect(response.status).toBe(404)
    expect(velocity.status).toBe(404)
  })
})
