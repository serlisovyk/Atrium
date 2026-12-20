import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  projectAnalyticsResponseSchema,
  taskResponseSchema,
  type StatusCategory,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, workspacePath } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@analytics-integration.test'

const NOW = new Date('2026-12-11T10:00:00.000Z')

type StatusKey = StatusCategory | 'done2' | 'review'

interface Step {
  at: string
  from: StatusKey
  to: StatusKey
}

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

afterEach(() => vi.useRealTimers())

function projectPath(team: Pick<Team, 'slug'>, suffix = '') {
  return workspacePath(team, `/projects/WEB${suffix}`)
}

function send(
  method: 'get' | 'post',
  { token }: Session,
  path: string,
  body?: object,
) {
  return request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

async function createProjectWithStatuses(team: Team) {
  await createProject(server, team, PROJECT_KEY, { name: 'Website' })

  const statuses = await send('get', team.owner, projectPath(team, '/statuses'))

  const ids: Record<string, string> = {}

  for (const { id, category } of statuses.body.statuses as {
    id: string
    category: string
  }[]) {
    ids[category] ??= id
  }

  const second = await send('post', team.owner, projectPath(team, '/statuses'), {
    name: 'Released',
    category: 'done',
  })

  ids.done2 = (second.body as { status: { id: string } }).status.id

  return ids
}

async function seedTask(
  team: Team,
  ids: Record<string, string>,
  task: {
    status: StatusKey
    createdAt: string
    closedAt?: string
    parentId?: string
    steps: Step[]
  },
) {
  const created = await send('post', team.owner, projectPath(team, '/tasks'), {
    title: `Task ${task.createdAt}`,
  })

  const { id } = taskResponseSchema.parse(created.body).task

  await prisma.db.taskEvent.deleteMany({ where: { taskId: id } })

  await prisma.db.task.update({
    where: { id },
    data: {
      statusId: ids[task.status],
      createdAt: new Date(task.createdAt),
      closedAt: task.closedAt ? new Date(task.closedAt) : null,
      parentId: task.parentId ?? null,
    },
  })

  await prisma.db.taskEvent.createMany({
    data: task.steps.map(({ at, from, to }) => ({
      taskId: id,
      actorId: team.owner.id,
      type: 'status_changed' as const,
      before: { statusId: ids[from], category: from.replace('2', '') },
      after: { statusId: ids[to], category: to.replace('2', '') },
      createdAt: new Date(at),
    })),
  })

  return id
}

async function seedHistory(team: Team) {
  const ids = await createProjectWithStatuses(team)

  const seed = (
    status: StatusKey,
    createdAt: string,
    ...steps: [string, StatusKey, StatusKey][]
  ) =>
    seedTask(team, ids, {
      status,
      createdAt,
      steps: steps.map(([at, from, to]) => ({ at, from, to })),
    })

  await seed(
    'done',
    '2026-11-20T09:00:00.000Z',
    ['2026-11-24T10:00:00.000Z', 'unstarted', 'started'],
    ['2026-12-08T10:00:00.000Z', 'started', 'done'],
  )

  await seed(
    'done',
    '2026-11-25T09:00:00.000Z',
    ['2026-11-26T08:00:00.000Z', 'backlog', 'started'],
    ['2026-11-26T10:00:00.000Z', 'started', 'done'],
    ['2026-11-27T10:00:00.000Z', 'done', 'started'],
    ['2026-12-09T10:00:00.000Z', 'started', 'done'],
  )

  await seed('done', '2026-12-02T09:00:00.000Z', [
    '2026-12-03T10:00:00.000Z',
    'backlog',
    'done',
  ])

  await seed('done', '2026-12-01T10:00:00.000Z')

  await seed(
    'done2',
    '2026-12-01T09:00:00.000Z',
    ['2026-12-01T12:00:00.000Z', 'started', 'done'],
    ['2026-12-05T12:00:00.000Z', 'done', 'done2'],
  )

  await seed(
    'started',
    '2026-11-24T09:00:00.000Z',
    ['2026-11-25T10:00:00.000Z', 'backlog', 'done'],
    ['2026-11-30T10:00:00.000Z', 'done', 'started'],
  )

  await seed('done', '2026-10-01T09:00:00.000Z', [
    '2026-10-05T10:00:00.000Z',
    'backlog',
    'done',
  ])

  await seed(
    'done',
    '2026-11-23T09:00:00.000Z',
    ['2026-11-24T09:00:00.000Z', 'backlog', 'started'],
    ['2026-11-25T15:00:00.000Z', 'started', 'done'],
  )

  await seed('done', '2026-12-06T20:00:00.000Z', [
    '2026-12-06T23:30:00.000Z',
    'backlog',
    'done',
  ])
}

async function analytics(team: Team, query: string) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)

  const response = await send(
    'get',
    team.owner,
    projectPath(team, `/analytics${query}`),
  )

  vi.useRealTimers()

  expect(response.status).toBe(200)

  return projectAnalyticsResponseSchema.parse(response.body).analytics
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the analytics of a project on PostgreSQL', () => {
  test('counts the completions per week and the cycle time from the history', async () => {
    const team = await createTeam()

    await seedHistory(team)

    const { throughput, cycleTime, tasks } = await analytics(team, '?weeks=3')

    expect(throughput).toEqual([
      { weekStart: '2026-11-23', completed: 1 },
      { weekStart: '2026-11-30', completed: 4 },
      { weekStart: '2026-12-07', completed: 2 },
    ])

    expect(cycleTime).toEqual({
      tasks: 4,
      averageMinutes: 10245,
      medianMinutes: 10320,
    })

    expect(tasks.total).toBe(9)
    expect(tasks.byCategory.find(({ category }) => category === 'done')?.count).toBe(
      8,
    )
    expect(
      tasks.byCategory.find(({ category }) => category === 'started')?.count,
    ).toBe(1)
  })

  test('moves the completion to the next week for a zone ahead of UTC', async () => {
    const team = await createTeam()

    await seedHistory(team)

    const { throughput, period } = await analytics(team, '?weeks=3&tz=Europe/Kyiv')

    expect(period.timeZone).toBe('Europe/Kyiv')
    expect(throughput.map(({ completed }) => completed)).toEqual([1, 3, 3])
  })

  test('dates a completion by the close time when the status became done later', async () => {
    const team = await createTeam()

    const ids = await createProjectWithStatuses(team)

    const review = await send('post', team.owner, projectPath(team, '/statuses'), {
      name: 'Review',
      category: 'started',
    })

    ids.review = (review.body as { status: { id: string } }).status.id

    await seedTask(team, ids, {
      status: 'review',
      createdAt: '2026-12-01T09:00:00.000Z',
      closedAt: '2026-12-09T10:00:00.000Z',
      steps: [{ at: '2026-12-02T10:00:00.000Z', from: 'backlog', to: 'started' }],
    })

    await prisma.db.status.update({
      where: { id: ids.review },
      data: { category: 'done' },
    })

    const { throughput, cycleTime } = await analytics(team, '?weeks=3')

    expect(throughput.map(({ completed }) => completed)).toEqual([0, 0, 1])
    expect(cycleTime).toEqual({
      tasks: 1,
      averageMinutes: 10080,
      medianMinutes: 10080,
    })
  })

  test('counts only top-level tasks in the throughput and the cycle time', async () => {
    const team = await createTeam()

    const ids = await createProjectWithStatuses(team)

    const steps: Step[] = [
      { at: '2026-12-08T08:00:00.000Z', from: 'backlog', to: 'started' },
      { at: '2026-12-08T10:00:00.000Z', from: 'started', to: 'done' },
    ]

    const parentId = await seedTask(team, ids, {
      status: 'done',
      createdAt: '2026-12-07T09:00:00.000Z',
      steps,
    })

    for (const createdAt of [
      '2026-12-07T09:10:00.000Z',
      '2026-12-07T09:20:00.000Z',
    ]) {
      await seedTask(team, ids, { status: 'done', createdAt, parentId, steps })
    }

    const { throughput, cycleTime, tasks } = await analytics(team, '?weeks=1')

    expect(throughput).toEqual([{ weekStart: '2026-12-07', completed: 1 }])
    expect(cycleTime).toEqual({ tasks: 1, averageMinutes: 120, medianMinutes: 120 })
    expect(tasks.total).toBe(3)
  })

  test('answers an empty history with zeros and no cycle', async () => {
    const team = await createTeam()

    await createProjectWithStatuses(team)

    const { throughput, cycleTime } = await analytics(team, '?weeks=2')

    expect(throughput.map(({ completed }) => completed)).toEqual([0, 0])
    expect(cycleTime).toEqual({
      tasks: 0,
      averageMinutes: null,
      medianMinutes: null,
    })
  })

  test('answers 404 to a user of another workspace', async () => {
    const team = await createTeam()
    const stranger = await createTeam()

    await createProjectWithStatuses(team)

    const response = await send(
      'get',
      stranger.owner,
      projectPath(team, '/analytics'),
    )

    expect(response.status).toBe(404)
  })
})
