import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  taskDetailResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-watch-state-integration.test'

const TASK_COUNT = 5

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createScene() {
  const team = await createTeam('Team')

  await createProject(api, team)

  return {
    team,
    bob: await addMember(team, MEMBER),
    carol: await addMember(team, MEMBER),
  }
}

async function open(team: Team, number: number, actor: Session) {
  const response = await api
    .as(actor)
    .get(API_ROUTES.workspace(team.slug).project().task(number).root)

  const { isWatching, watcherCount } = taskDetailResponseSchema.parse(
    response.body,
  ).task

  return { isWatching, watcherCount }
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('isWatching and watcherCount in the task responses, on PostgreSQL', () => {
  test('tell the caller whether they watch the task and how many people do', async () => {
    const { team, bob, carol } = await createScene()

    const task = await createTask(api, team, team.owner)

    await api
      .as(bob)
      .put(API_ROUTES.workspace(team.slug).project().task(task.number).watch)

    expect(await open(team, task.number, team.owner)).toEqual({
      isWatching: true,
      watcherCount: 2,
    })
    expect(await open(team, task.number, bob)).toEqual({
      isWatching: true,
      watcherCount: 2,
    })
    expect(await open(team, task.number, carol)).toEqual({
      isWatching: false,
      watcherCount: 2,
    })
  })

  test('do not count a person who stopped watching', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner)

    await api
      .as(bob)
      .put(API_ROUTES.workspace(team.slug).project().task(task.number).watch)
    await api
      .as(bob)
      .delete(API_ROUTES.workspace(team.slug).project().task(task.number).watch)

    expect(await open(team, task.number, bob)).toEqual({
      isWatching: false,
      watcherCount: 1,
    })
  })

  test('show a new task as watched by its creator and its assignee', async () => {
    const { team, bob } = await createScene()

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().tasks(), {
        title: 'New',
        assigneeId: bob.id,
      })

    const { task } = taskResponseSchema.parse(response.body)

    expect(task).toMatchObject({ isWatching: true, watcherCount: 2 })
  })

  test('are on the task that is changed, moved or restored', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner)

    await api
      .as(bob)
      .put(API_ROUTES.workspace(team.slug).project().task(task.number).watch)

    const flagsOf = (response: { body: unknown }) => {
      const { isWatching, watcherCount } = taskResponseSchema.parse(
        response.body,
      ).task

      return { isWatching, watcherCount }
    }

    const updateResponse = await api
      .as(bob)
      .patch(API_ROUTES.workspace(team.slug).project().task(task.number).root, {
        title: 'Renamed',
      })

    const statuses = await prisma.db.status.findMany({
      where: { project: { key: PROJECT_KEY, workspaceId: team.id } },
    })

    const moveResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().task(task.number).move, {
        statusId: statuses.at(-1)?.id,
      })

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().task(task.number).root)

    const restored = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().restoreTask(task.number))

    expect(flagsOf(updateResponse)).toEqual({ isWatching: true, watcherCount: 2 })
    expect(flagsOf(moveResponse)).toEqual({ isWatching: true, watcherCount: 2 })
    expect(flagsOf(restored)).toEqual({ isWatching: true, watcherCount: 2 })
  })

  test('mark each task of a list, with two queries for the whole list', async () => {
    const { team, bob } = await createScene()

    const numbers: number[] = []

    for (let index = 0; index < TASK_COUNT; index += 1) {
      const task = await createTask(api, team, team.owner, {
        title: `Task ${index}`,
      })

      numbers.push(task.number)
    }

    const [first, , third] = numbers

    for (const number of [first, third]) {
      await api.as(bob).put(
        API_ROUTES.workspace(team.slug)
          .project()
          .task(number ?? 0).watch,
      )
    }

    const counts = vi.spyOn(prisma.db.taskWatcher, 'groupBy')

    const own = vi.spyOn(prisma.db.taskWatcher, 'findMany')

    const response = await api
      .as(bob)
      .get(API_ROUTES.workspace(team.slug).project().tasks())

    const queries = [counts.mock.calls.length, own.mock.calls.length]

    counts.mockRestore()
    own.mockRestore()

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks).toHaveLength(TASK_COUNT)
    expect(
      tasks.map(({ number, isWatching, watcherCount }) => [
        number,
        isWatching,
        watcherCount,
      ]),
    ).toEqual(
      expect.arrayContaining([
        [first, true, 2],
        [third, true, 2],
        [numbers[1], false, 1],
      ]),
    )
    expect(queries).toEqual([1, 1])
  })
})
