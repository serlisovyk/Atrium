import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  boardResponseSchema,
  projectAnalyticsResponseSchema,
  STATUS_CATEGORY,
  statusesResponseSchema,
  trashResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@task-trash-integration.test'

const MINUTE_MS = 60_000

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createScene() {
  const team = await createTeam('Team')

  const { id: projectId } = await createProject(api, team, PROJECT_KEY, {
    name: 'Website',
  })

  const first = await createTask(api, team, team.owner, { title: 'First' })
  const second = await createTask(api, team, team.owner, { title: 'Second' })
  const third = await createTask(api, team, team.owner, { title: 'Third' })

  return { team, projectId, first, second, third }
}

async function boardOrder(team: Team) {
  const response = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project().board)

  return boardResponseSchema.parse(response.body).tasks.map(({ key }) => key)
}

async function trashOf(team: Team) {
  const response = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project().trash())

  return trashResponseSchema.parse(response.body).tasks
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the task trash on PostgreSQL', () => {
  test('a deleted task leaves the board, is in the trash, and comes back to the same place', async () => {
    const { team, second } = await createScene()

    const deleteResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(second.number).root)

    const hidden = await boardOrder(team)

    const trash = await trashOf(team)

    const restored = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().restoreTask(second.number))

    expect(deleteResponse.status).toBe(204)
    expect(hidden).toEqual(['WEB-1', 'WEB-3'])
    expect(trash).toMatchObject([{ key: 'WEB-2', subtaskCount: 0 }])
    expect(restored.status).toBe(200)
    expect(await boardOrder(team)).toEqual(['WEB-1', 'WEB-2', 'WEB-3'])
    expect(await trashOf(team)).toEqual([])
  })

  test('a parent takes its subtasks along and brings them back, but not the one deleted before', async () => {
    const { team, first } = await createScene()

    const child = await createTask(api, team, team.owner, {
      title: 'Child',
      parentId: first.id,
    })

    const earlier = await createTask(api, team, team.owner, {
      title: 'Earlier',
      parentId: first.id,
    })

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(earlier.number).root)

    const { deletedAt: earlierDeletedAt } = await prisma.db.task.findUniqueOrThrow({
      where: { id: earlier.id },
      select: { deletedAt: true },
    })

    await vi.waitFor(() =>
      expect(Date.now()).toBeGreaterThan(earlierDeletedAt?.getTime() ?? 0),
    )

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(first.number).root)

    const refused = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().restoreTask(earlier.number))

    const trash = await trashOf(team)

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().restoreTask(first.number))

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

    const child = await createTask(api, team, team.owner, {
      title: 'Child',
      parentId: first.id,
    })

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(first.number).root)

    const forgone = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().trash(first.number))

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

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(first.number).root)
    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(second.number).root)

    const emptied = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().trash())

    expect(emptied.status).toBe(204)
    expect(await trashOf(team)).toEqual([])
    expect(await boardOrder(team)).toEqual(['WEB-3'])
  })

  test('a status that only a deleted task holds is deleted with the task moved along', async () => {
    const { team, projectId, first } = await createScene()

    const statuses = statusesResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .get(API_ROUTES.workspace(team.slug).project().statuses())
      ).body,
    ).statuses

    const [target, source] = statuses.filter(({ category }) => category !== 'done')

    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().task(first.number).root, {
        statusId: source?.id,
      })
    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(first.number).root)

    const refused = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().statuses(source?.id))

    const removeResponse = await api
      .as(team.owner)
      .delete(
        `${API_ROUTES.workspace(team.slug).project().statuses(source?.id)}?moveTo=${target?.id}`,
      )

    const row = await prisma.db.task.findFirst({
      where: { id: first.id, projectId },
      select: { statusId: true, deletedAt: true },
    })

    expect(refused.status).toBe(400)
    expect(removeResponse.status).toBe(204)
    expect(row?.statusId).toBe(target?.id)
    expect(row?.deletedAt).not.toBeNull()
  })

  test('a running timer stops into an entry when its task is deleted', async () => {
    const { team, first } = await createScene()

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().task(first.number).timer, {
        date: '2026-12-15',
      })

    await prisma.db.taskTimer.update({
      where: { userId: team.owner.id },
      data: { startedAt: new Date(Date.now() - 5 * MINUTE_MS - 5000) },
    })

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(first.number).root)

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
      (
        await api
          .as(team.owner)
          .get(API_ROUTES.workspace(team.slug).project().statuses())
      ).body,
    ).statuses

    const done = statuses.find(({ category }) => category === STATUS_CATEGORY.DONE)

    for (const task of [first, second]) {
      await api
        .as(team.owner)
        .patch(API_ROUTES.workspace(team.slug).project().task(task.number).root, {
          statusId: done?.id,
        })
    }

    async function read() {
      const response = await api
        .as(team.owner)
        .get(`${API_ROUTES.workspace(team.slug).project().analytics}?weeks=2`)

      const { analytics } = projectAnalyticsResponseSchema.parse(response.body)

      const completed = analytics.throughput.reduce(
        (sum, week) => sum + week.completed,
        0,
      )

      return { total: analytics.tasks.total, completed }
    }

    const before = await read()

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(first.number).root)

    const during = await read()

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().restoreTask(first.number))

    const after = await read()

    expect(before).toEqual({ total: 3, completed: 2 })
    expect(during).toEqual({ total: 2, completed: 1 })
    expect(after).toEqual(before)
  })
})
