import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  sprintResponseSchema,
  sprintsResponseSchema,
  taskFeedResponseSchema,
  taskResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@sprints-integration.test'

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
  method: 'get' | 'post' | 'patch' | 'delete',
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
  const created = await send(
    'post',
    team.owner,
    `${WORKSPACES_PATH}/${team.slug}/projects`,
    {
      name: 'Website',
      key: PROJECT_KEY,
    },
  )

  expect(created.status).toBe(201)

  const enabled = await send('patch', team.owner, projectPath(team), {
    sprintsEnabled: true,
  })

  expect(enabled.status).toBe(200)
}

async function addSprint(team: Team, body: object = {}) {
  const response = await send(
    'post',
    team.owner,
    projectPath(team, '/sprints'),
    body,
  )

  expect(response.status).toBe(201)

  return sprintResponseSchema.parse(response.body).sprint
}

async function addTask(team: Team, title: string) {
  const response = await send('post', team.owner, projectPath(team, '/tasks'), {
    title,
  })

  return taskResponseSchema.parse(response.body).task
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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

    await send('delete', team.owner, projectPath(team, `/sprints/${second.id}`))

    const third = await addSprint(team, { startDate: '2026-12-14' })

    const list = await send('get', team.owner, projectPath(team, '/sprints'))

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

    const changed = await send(
      'patch',
      team.owner,
      projectPath(team, `/sprints/${sprint.id}`),
      {
        name: 'Renamed',
        endDate: '2026-12-28',
      },
    )

    expect(sprintResponseSchema.parse(changed.body).sprint).toMatchObject({
      name: 'Renamed',
      startDate: '2026-12-14',
      endDate: '2026-12-28',
    })

    const refused = await send(
      'patch',
      team.owner,
      projectPath(team, `/sprints/${sprint.id}`),
      {
        endDate: '2026-12-01',
      },
    )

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

    const removed = await send(
      'delete',
      team.owner,
      projectPath(team, `/sprints/${sprint.id}`),
    )

    expect(removed.status).toBe(204)

    const stored = await prisma.db.task.findUniqueOrThrow({ where: { id: task.id } })

    expect(stored.sprintId).toBeNull()

    const feed = await send(
      'get',
      team.owner,
      projectPath(team, `/tasks/${task.number}/feed`),
    )

    expect(taskFeedResponseSchema.parse(feed.body).items[0]).toMatchObject({
      type: 'sprint_changed',
      before: { sprintId: sprint.id, sprint: null },
      after: { sprintId: null, sprint: null },
    })
  })

  test('refuses sprints while the project has them switched off, 409 SPRINTS_DISABLED', async () => {
    const team = await createTeam()

    await createSprintProject(team)
    await send('patch', team.owner, projectPath(team), { sprintsEnabled: false })

    const response = await send(
      'post',
      team.owner,
      projectPath(team, '/sprints'),
      {},
    )

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'SPRINTS_DISABLED',
    )
  })

  test('answers 404 to a user of another workspace', async () => {
    const team = await createTeam()
    const stranger = await createTeam()

    await createSprintProject(team)

    const sprint = await addSprint(team)

    const response = await send(
      'delete',
      stranger.owner,
      projectPath(team, `/sprints/${sprint.id}`),
    )

    expect(response.status).toBe(404)
  })
})

describe('starting and completing sprints on PostgreSQL', () => {
  test('runs a sprint: start, one active at a time, complete into the next sprint', async () => {
    const team = await createTeam()

    await createSprintProject(team)

    const statuses = await send('get', team.owner, projectPath(team, '/statuses'))
    const done = (statuses.body.statuses as { id: string; category: string }[]).find(
      ({ category }) => category === 'done',
    )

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

    const started = await send(
      'post',
      team.owner,
      projectPath(team, `/sprints/${first.id}/start`),
    )

    expect(sprintResponseSchema.parse(started.body).sprint).toMatchObject({
      state: 'active',
      startPoints: 13,
    })

    const refused = await send(
      'post',
      team.owner,
      projectPath(team, `/sprints/${second.id}/start`),
    )

    expect(refused.status).toBe(409)
    expect(errorResponseSchema.parse(refused.body).error.code).toBe(
      'SPRINT_ALREADY_ACTIVE',
    )

    const completed = await send(
      'post',
      team.owner,
      projectPath(team, `/sprints/${first.id}/complete`),
      { moveTo: second.id },
    )

    expect(sprintResponseSchema.parse(completed.body).sprint).toMatchObject({
      state: 'completed',
      completedPoints: 5,
    })

    const stored = await prisma.db.task.findMany({
      where: { id: { in: [finished.id, open.id] } },
      orderBy: { number: 'asc' },
      select: { sprintId: true },
    })

    expect(stored.map(({ sprintId }) => sprintId)).toEqual([first.id, second.id])

    const next = await send(
      'post',
      team.owner,
      projectPath(team, `/sprints/${second.id}/start`),
    )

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
