import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  DEFAULT_LANGUAGE,
  DEFAULT_STATUSES,
  tasksResponseSchema,
  type TaskPriority,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@tasks-list-integration.test'

const TODAY = '2026-12-09'

const DEFAULT_SET = DEFAULT_STATUSES[DEFAULT_LANGUAGE]

const BACKLOG: string = DEFAULT_SET[0].name
const TODO: string = DEFAULT_SET[1].name
const IN_PROGRESS: string = DEFAULT_SET[2].name
const DONE: string = DEFAULT_SET[4].name

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

interface Seed {
  title?: string
  statusName?: string
  priority?: TaskPriority
  dueDate?: string
  estimateMinutes?: number
  assigneeId?: string
  closed?: boolean
  labelId?: string
  parentNumber?: number
}

async function createProjectId({ token }: Session, team: Pick<Team, 'slug'>) {
  const response = await request(server)
    .post(`${WORKSPACES_PATH}/${team.slug}/projects`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Website', key: PROJECT_KEY })

  return (response.body as { project: { id: string } }).project.id
}

async function seedProject(creator: Session, team: Team, tasks: Seed[]) {
  const projectId = await createProjectId(creator, team)

  const statuses = await prisma.db.status.findMany({
    where: { projectId },
    select: { id: true, name: true },
  })

  const label = await prisma.db.label.create({
    data: { projectId, name: 'Bug', nameKey: 'bug', color: 'red' },
  })

  const ids = new Map<number, string>()

  for (const [index, seed] of tasks.entries()) {
    const statusId = statuses.find(
      ({ name }) => name === (seed.statusName ?? BACKLOG),
    )

    const created = await prisma.db.task.create({
      data: {
        projectId,
        number: index + 1,
        title: seed.title ?? `Task ${index + 1}`,
        statusId: statusId?.id ?? '',
        creatorId: creator.id,
        parentId: seed.parentNumber ? ids.get(seed.parentNumber) : null,
        assigneeId: seed.assigneeId ?? null,
        priority: seed.priority ?? 'none',
        dueDate: seed.dueDate ? new Date(seed.dueDate) : null,
        estimateMinutes: seed.estimateMinutes ?? null,
        closedAt: seed.closed ? new Date() : null,
        rank: String(index).padStart(3, '0'),
        ...(seed.labelId === 'label'
          ? { labels: { create: { labelId: label.id } } }
          : {}),
      },
    })

    ids.set(index + 1, created.id)
  }

  return { projectId, labelId: label.id }
}

async function list({ token }: Session, team: Pick<Team, 'slug'>, query: string) {
  const response = await request(server)
    .get(`${WORKSPACES_PATH}/${team.slug}/projects/WEB/tasks?${query}`)
    .set('Authorization', `Bearer ${token}`)

  expect(response.status).toBe(200)

  const { tasks, total } = tasksResponseSchema.parse(response.body)

  return {
    numbers: tasks.map(({ number }) => number),
    parentKeys: tasks.map(({ parentKey }) => parentKey),
    total,
  }
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the task list on PostgreSQL', () => {
  test('answers the example of the issue: mine, high, overdue, by deadline', async () => {
    const team = await createTeam()

    const me = team.owner.id

    await seedProject(team.owner, team, [
      { assigneeId: me, priority: 'high', dueDate: '2026-12-05' },
      { assigneeId: me, priority: 'high', dueDate: '2026-12-02' },
      { assigneeId: me, priority: 'high', dueDate: '2026-12-20' },
      { assigneeId: me, priority: 'low', dueDate: '2026-12-01' },
      { priority: 'high', dueDate: '2026-12-01' },
      { assigneeId: me, priority: 'high', dueDate: '2026-12-01', closed: true },
      { assigneeId: me, priority: 'high', dueDate: '2026-12-09' },
    ])

    expect(
      await list(
        team.owner,
        team,
        `assignee=me&priority=high&deadline=overdue&today=${TODAY}&sort=dueDate`,
      ),
    ).toMatchObject({ numbers: [2, 1], total: 2 })
  })

  test('sorts by priority weight, by board status and by deadline with empty ones last', async () => {
    const team = await createTeam()

    await seedProject(team.owner, team, [
      { priority: 'high', statusName: DONE, dueDate: '2026-12-10' },
      { priority: 'none', statusName: BACKLOG },
      { priority: 'urgent', statusName: IN_PROGRESS, dueDate: '2026-12-01' },
      { priority: 'low', statusName: BACKLOG },
      { priority: 'high', statusName: TODO },
    ])

    const sorted = (query: string) =>
      list(team.owner, team, query).then(({ numbers }) => numbers)

    expect(await sorted('sort=priority')).toEqual([2, 4, 1, 5, 3])
    expect(await sorted('sort=priority&direction=desc')).toEqual([3, 1, 5, 4, 2])
    expect(await sorted('sort=status')).toEqual([2, 4, 5, 3, 1])
    expect(await sorted('sort=status&direction=desc')).toEqual([1, 3, 5, 2, 4])
    expect(await sorted('sort=dueDate')).toEqual([3, 1, 2, 4, 5])
    expect(await sorted('sort=dueDate&direction=desc')).toEqual([1, 3, 2, 4, 5])
  })

  test('puts an empty estimate last in either direction', async () => {
    const team = await createTeam()

    await seedProject(team.owner, team, [
      { estimateMinutes: 90 },
      {},
      { estimateMinutes: 30 },
    ])

    expect((await list(team.owner, team, 'sort=estimate')).numbers).toEqual([
      3, 1, 2,
    ])
    expect(
      (await list(team.owner, team, 'sort=estimate&direction=desc')).numbers,
    ).toEqual([1, 3, 2])
  })

  test('pages a sorted list stably and counts the matches', async () => {
    const team = await createTeam()

    await seedProject(
      team.owner,
      team,
      Array.from({ length: 7 }, () => ({ priority: 'high' as const })),
    )

    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) =>
        list(
          team.owner,
          team,
          `priority=high&sort=priority&page=${page}&pageSize=3`,
        ),
      ),
    )

    expect(pages.map(({ numbers }) => numbers)).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7],
      [],
    ])
    expect(pages.map(({ total }) => total)).toEqual([7, 7, 7, 7])
  })

  test('answers the key of the parent for a subtask on a page without its parent', async () => {
    const team = await createTeam()

    await seedProject(team.owner, team, [{}, {}, { parentNumber: 1 }])

    expect(await list(team.owner, team, 'page=2&pageSize=2')).toEqual({
      numbers: [3],
      parentKeys: ['WEB-1'],
      total: 3,
    })
    expect((await list(team.owner, team, '')).parentKeys).toEqual([
      null,
      null,
      'WEB-1',
    ])
  })

  test('limits the week from Monday to Sunday and keeps a week of another year apart', async () => {
    const team = await createTeam()

    await seedProject(
      team.owner,
      team,
      ['2026-12-06', '2026-12-07', '2026-12-13', '2026-12-14', '2027-12-09'].map(
        (dueDate) => ({ dueDate }),
      ),
    )

    expect(
      (await list(team.owner, team, `deadline=thisWeek&today=${TODAY}`)).numbers,
    ).toEqual([2, 3])
    expect(
      (await list(team.owner, team, 'deadline=thisWeek&today=2027-01-03')).numbers,
    ).toEqual([])
  })

  test('searches a title without case and reads % and _ literally', async () => {
    const team = await createTeam()

    await seedProject(team.owner, team, [
      { title: 'Fix the LOGIN form' },
      { title: 'Grow by 50% this year' },
      { title: 'snake_case names' },
      { title: 'snakeXcase names' },
    ])

    const found = (search: string) =>
      list(team.owner, team, `search=${encodeURIComponent(search)}`).then(
        ({ numbers }) => numbers,
      )

    expect(await found('login')).toEqual([1])
    expect(await found('%')).toEqual([2])
    expect(await found('_case')).toEqual([3])
  })

  test('finds a task by its number or its key', async () => {
    const team = await createTeam()

    await seedProject(team.owner, team, [{}, {}, {}])

    expect((await list(team.owner, team, 'search=WEB-3')).numbers).toEqual([3])
    expect((await list(team.owner, team, 'search=2')).numbers).toEqual([2])
    expect((await list(team.owner, team, 'search=API-2')).numbers).toEqual([])
  })

  test('filters by label and by category together', async () => {
    const team = await createTeam()

    const { labelId } = await seedProject(team.owner, team, [
      { labelId: 'label' },
      { labelId: 'label', statusName: DONE },
      {},
    ])

    expect(
      (await list(team.owner, team, `labelId=${labelId}&category=backlog`)).numbers,
    ).toEqual([1])
  })

  test('answers 404 to another workspace, whatever the filters', async () => {
    const team = await createTeam()

    const stranger = await createTeam()

    await seedProject(team.owner, team, [{ priority: 'high' }])

    const response = await request(server)
      .get(`${WORKSPACES_PATH}/${team.slug}/projects/WEB/tasks?priority=high`)
      .set('Authorization', `Bearer ${stranger.owner.token}`)

    expect(response.status).toBe(404)
  })
})
