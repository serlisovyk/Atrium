import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  projectAnalyticsResponseSchema,
  projectResponseSchema,
  STATUS_CATEGORY,
  statusesResponseSchema,
  taskResponseSchema,
  trashResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@task-trash-integration.test'

const MINUTE_MS = 60_000

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

function call(
  method: 'get' | 'post' | 'patch' | 'delete',
  session: Session,
  path: string,
  body?: object,
) {
  const pending = request(server)
    [method](path)
    .set('Authorization', `Bearer ${session.token}`)

  if (!body) return pending

  return pending.send(body)
}

async function createScene() {
  const team = await createTeam('Team')

  const created = await call('post', team.owner, projectPath(team), {
    name: 'Website',
    key: PROJECT_KEY,
  })

  const { id: projectId } = projectResponseSchema.parse(created.body).project

  const first = await createTask(team, 'First')
  const second = await createTask(team, 'Second')
  const third = await createTask(team, 'Third')

  return { team, projectId, first, second, third }
}

async function createTask(team: Team, title: string, parentId?: string) {
  const response = await call('post', team.owner, projectPath(team, '/WEB/tasks'), {
    title,
    parentId,
  })

  return taskResponseSchema.parse(response.body).task
}

function taskPath(team: Team, number: number, suffix = '') {
  return projectPath(team, `/WEB/tasks/${number}${suffix}`)
}

async function boardOrder(team: Team) {
  const response = await call('get', team.owner, projectPath(team, '/WEB/board'))

  return boardResponseSchema.parse(response.body).tasks.map(({ key }) => key)
}

async function trashOf(team: Team) {
  const response = await call('get', team.owner, projectPath(team, '/WEB/trash'))

  return trashResponseSchema.parse(response.body).tasks
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the task trash on PostgreSQL', () => {
  test('a deleted task leaves the board, is in the trash, and comes back to the same place', async () => {
    const { team, second } = await createScene()

    const deleted = await call('delete', team.owner, taskPath(team, second.number))

    const hidden = await boardOrder(team)

    const trash = await trashOf(team)

    const restored = await call(
      'post',
      team.owner,
      taskPath(team, second.number, '/restore'),
    )

    expect(deleted.status).toBe(204)
    expect(hidden).toEqual(['WEB-1', 'WEB-3'])
    expect(trash).toMatchObject([{ key: 'WEB-2', subtaskCount: 0 }])
    expect(restored.status).toBe(200)
    expect(await boardOrder(team)).toEqual(['WEB-1', 'WEB-2', 'WEB-3'])
    expect(await trashOf(team)).toEqual([])
  })

  test('a parent takes its subtasks along and brings them back, but not the one deleted before', async () => {
    const { team, first } = await createScene()

    const child = await createTask(team, 'Child', first.id)

    const earlier = await createTask(team, 'Earlier', first.id)

    await call('delete', team.owner, taskPath(team, earlier.number))

    await new Promise((resolve) => setTimeout(resolve, 5))

    await call('delete', team.owner, taskPath(team, first.number))

    const refused = await call(
      'post',
      team.owner,
      taskPath(team, earlier.number, '/restore'),
    )

    const trash = await trashOf(team)

    await call('post', team.owner, taskPath(team, first.number, '/restore'))

    const rows = await prisma.db.task.findMany({
      where: { id: { in: [first.id, child.id, earlier.id] } },
      select: { id: true, deletedAt: true },
    })

    expect(refused.status).toBe(409)
    expect(refused.body).toMatchObject({ error: { code: 'PARENT_IN_TRASH' } })
    expect(
      trash.map(({ key, subtaskCount, parentKey }) => [
        key,
        subtaskCount,
        parentKey,
      ]),
    ).toEqual([
      ['WEB-1', 1, null],
      ['WEB-5', 0, 'WEB-1'],
    ])
    expect(
      rows
        .filter(({ deletedAt }) => deletedAt === null)
        .map(({ id }) => id)
        .toSorted(),
    ).toEqual([first.id, child.id].toSorted())
  })

  test('deleting for good removes the task, its subtasks and its history from the database', async () => {
    const { team, first } = await createScene()

    const child = await createTask(team, 'Child', first.id)

    await call('delete', team.owner, taskPath(team, first.number))

    const forgone = await call(
      'delete',
      team.owner,
      projectPath(team, `/WEB/trash/${first.number}`),
    )

    const left = await prisma.db.task.count({
      where: { id: { in: [first.id, child.id] } },
    })

    const events = await prisma.db.taskEvent.count({
      where: { taskId: { in: [first.id, child.id] } },
    })

    expect(forgone.status).toBe(204)
    expect(left).toBe(0)
    expect(events).toBe(0)
  })

  test('emptying the trash removes only the deleted tasks', async () => {
    const { team, first, second } = await createScene()

    await call('delete', team.owner, taskPath(team, first.number))
    await call('delete', team.owner, taskPath(team, second.number))

    const emptied = await call('delete', team.owner, projectPath(team, '/WEB/trash'))

    expect(emptied.status).toBe(204)
    expect(await trashOf(team)).toEqual([])
    expect(await boardOrder(team)).toEqual(['WEB-3'])
  })

  test('a status that only a deleted task holds is deleted with the task moved along', async () => {
    const { team, projectId, first } = await createScene()

    const statuses = statusesResponseSchema.parse(
      (await call('get', team.owner, projectPath(team, '/WEB/statuses'))).body,
    ).statuses

    const [target, source] = statuses.filter(({ category }) => category !== 'done')

    await call('patch', team.owner, taskPath(team, first.number), {
      statusId: source?.id,
    })
    await call('delete', team.owner, taskPath(team, first.number))

    const refused = await call(
      'delete',
      team.owner,
      projectPath(team, `/WEB/statuses/${source?.id}`),
    )

    const removed = await call(
      'delete',
      team.owner,
      projectPath(team, `/WEB/statuses/${source?.id}?moveTo=${target?.id}`),
    )

    const row = await prisma.db.task.findFirst({
      where: { id: first.id, projectId },
      select: { statusId: true, deletedAt: true },
    })

    expect(refused.status).toBe(400)
    expect(removed.status).toBe(204)
    expect(row?.statusId).toBe(target?.id)
    expect(row?.deletedAt).not.toBeNull()
  })

  test('a running timer stops into an entry when its task is deleted', async () => {
    const { team, first } = await createScene()

    await call('post', team.owner, taskPath(team, first.number, '/timer'), {
      date: '2026-12-15',
    })

    await prisma.db.taskTimer.update({
      where: { userId: team.owner.id },
      data: { startedAt: new Date(Date.now() - 5 * MINUTE_MS - 5000) },
    })

    await call('delete', team.owner, taskPath(team, first.number))

    const timers = await prisma.db.taskTimer.count({ where: { taskId: first.id } })

    const entries = await prisma.db.timeEntry.findMany({
      where: { taskId: first.id },
      select: { minutes: true, authorId: true },
    })

    expect(timers).toBe(0)
    expect(entries).toEqual([{ minutes: 5, authorId: team.owner.id }])
  })

  test('the analytics do not count a deleted done task, and count it again once restored', async () => {
    const { team, first, second } = await createScene()

    const statuses = statusesResponseSchema.parse(
      (await call('get', team.owner, projectPath(team, '/WEB/statuses'))).body,
    ).statuses

    const done = statuses.find(({ category }) => category === STATUS_CATEGORY.DONE)

    for (const task of [first, second]) {
      await call('patch', team.owner, taskPath(team, task.number), {
        statusId: done?.id,
      })
    }

    async function read() {
      const response = await call(
        'get',
        team.owner,
        projectPath(team, '/WEB/analytics?weeks=2'),
      )

      const { analytics } = projectAnalyticsResponseSchema.parse(response.body)

      const completed = analytics.throughput.reduce(
        (sum, week) => sum + week.completed,
        0,
      )

      return { total: analytics.tasks.total, completed }
    }

    const before = await read()

    await call('delete', team.owner, taskPath(team, first.number))

    const during = await read()

    await call('post', team.owner, taskPath(team, first.number, '/restore'))

    const after = await read()

    expect(before).toEqual({ total: 3, completed: 2 })
    expect(during).toEqual({ total: 2, completed: 1 })
    expect(after).toEqual(before)
  })
})
