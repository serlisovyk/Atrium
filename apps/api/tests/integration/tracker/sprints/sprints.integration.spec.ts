import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  sprintResponseSchema,
  sprintsResponseSchema,
  statusesResponseSchema,
  taskFeedResponseSchema,
  taskResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@sprints-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createSprintProject(team: Team) {
  const createResponse = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).projects, {
      name: 'Website',
      key: PROJECT_KEY,
    })

  expect(createResponse.status).toBe(201)

  const enabled = await api
    .as(team.owner)
    .patch(API_ROUTES.workspace(team.slug).project().root, {
      sprintsEnabled: true,
    })

  expect(enabled.status).toBe(200)
}

async function addSprint(team: Team, body: object = {}) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().sprints(), body)

  expect(response.status).toBe(201)

  return sprintResponseSchema.parse(response.body).sprint
}

async function addTask(team: Team, title: string) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().tasks(), {
      title,
    })

  return taskResponseSchema.parse(response.body).task
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the sprints of a project on PostgreSQL', () => {
  test('numbers the sprints, lists them by number and keeps the numbers after a delete', async () => {
    const team = await createTeam()

    await createSprintProject(team)

    const first = await addSprint(team)
    const second = await addSprint(team, { name: 'Launch', goal: 'Ship it' })

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().sprints(second.id))

    const third = await addSprint(team, { startDate: '2026-12-14' })

    const list = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().sprints())

    const { sprints } = sprintsResponseSchema.parse(list.body)

    expect([first.number, second.number, third.number]).toEqual([1, 2, 3])
    expect(sprints.map(({ number, name }) => [number, name])).toEqual([
      [1, 'Sprint 1'],
      [3, 'Sprint 3'],
    ])
    expect(sprints[1]?.startDate).toBe('2026-12-14')
  })

  test('changes a planned sprint and refuses an end before the stored start', async () => {
    const team = await createTeam()

    await createSprintProject(team)

    const sprint = await addSprint(team, { startDate: '2026-12-14' })

    const changed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().sprints(sprint.id), {
        name: 'Renamed',
        endDate: '2026-12-28',
      })

    expect(sprintResponseSchema.parse(changed.body).sprint).toMatchObject({
      name: 'Renamed',
      startDate: '2026-12-14',
      endDate: '2026-12-28',
    })

    const refused = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().sprints(sprint.id), {
        endDate: '2026-12-01',
      })

    expect(refused.status).toBe(400)
  })

  test('deleting a sprint puts its tasks back in the backlog and writes their history', async () => {
    const team = await createTeam()

    await createSprintProject(team)

    const sprint = await addSprint(team)
    const task = await addTask(team, 'Planned')

    await prisma.db.task.update({
      where: { id: task.id },
      data: { sprintId: sprint.id },
    })

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().sprints(sprint.id))

    expect(removeResponse.status).toBe(204)

    const storedTask = await prisma.db.task.findUniqueOrThrow({
      where: { id: task.id },
    })

    expect(storedTask.sprintId).toBeNull()

    const feed = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().task(task.number).feed)

    expect(taskFeedResponseSchema.parse(feed.body).items[0]).toMatchObject({
      type: 'sprint_changed',
      before: { sprintId: sprint.id, sprint: null },
      after: { sprintId: null, sprint: null },
    })
  })

  test('refuses sprints while the project has them switched off, 409 SPRINTS_DISABLED', async () => {
    const team = await createTeam()

    await createSprintProject(team)
    await api.as(team.owner).patch(API_ROUTES.workspace(team.slug).project().root, {
      sprintsEnabled: false,
    })

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().sprints(), {})

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('SPRINTS_DISABLED')
  })

  test('answers 404 to a user of another workspace', async () => {
    const team = await createTeam()
    const stranger = await createTeam()

    await createSprintProject(team)

    const sprint = await addSprint(team)

    const response = await api
      .as(stranger.owner)
      .delete(API_ROUTES.workspace(team.slug).project().sprints(sprint.id))

    expect(response.status).toBe(404)
  })
})

describe('starting and completing sprints on PostgreSQL', () => {
  test('runs a sprint: start, one active at a time, complete into the next sprint', async () => {
    const team = await createTeam()

    await createSprintProject(team)

    const statuses = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().statuses())
    const done = statusesResponseSchema
      .parse(statuses.body)
      .statuses.find(({ category }) => category === 'done')

    const first = await addSprint(team)
    const second = await addSprint(team)

    const finished = await addTask(team, 'Finished')
    const open = await addTask(team, 'Open')

    await prisma.db.task.update({
      where: { id: finished.id },
      data: { sprintId: first.id, points: 5, statusId: done?.id },
    })
    await prisma.db.task.update({
      where: { id: open.id },
      data: { sprintId: first.id, points: 8 },
    })

    const started = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().sprintStart(first.id))

    expect(sprintResponseSchema.parse(started.body).sprint).toMatchObject({
      state: 'active',
      startPoints: 13,
    })

    const refused = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().sprintStart(second.id))

    expect(refused.status).toBe(409)
    expect(errorCodeOf(refused)).toBe('SPRINT_ALREADY_ACTIVE')

    const completed = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().sprintComplete(first.id), {
        moveTo: second.id,
      })

    expect(sprintResponseSchema.parse(completed.body).sprint).toMatchObject({
      state: 'completed',
      completedPoints: 5,
    })

    const storedTasks = await prisma.db.task.findMany({
      where: { id: { in: [finished.id, open.id] } },
      orderBy: { number: 'asc' },
      select: { sprintId: true },
    })

    expect(storedTasks.map(({ sprintId }) => sprintId)).toEqual([
      first.id,
      second.id,
    ])

    const next = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().sprintStart(second.id))

    expect(next.status).toBe(200)
  })

  test('the partial unique index refuses a second active sprint, even past the check', async () => {
    const team = await createTeam()

    await createSprintProject(team)

    const first = await addSprint(team)
    const second = await addSprint(team)

    await prisma.db.sprint.update({
      where: { id: first.id },
      data: { state: 'active' },
    })

    await expect(
      prisma.db.sprint.update({
        where: { id: second.id },
        data: { state: 'active' },
      }),
    ).rejects.toThrow()
  })
})
