import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  projectResponseSchema,
  projectsResponseSchema,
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
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@saved-flag-integration.test'

const TASK_COUNT = 5

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function seedProject(team: Team, key: string) {
  const { id } = await createProject(api, team, key)

  const tasks: { id: string; number: number }[] = []

  for (let index = 0; index < TASK_COUNT; index += 1) {
    const createdTask = await createTask(
      api,
      team,
      team.owner,
      { title: `Task ${index}` },
      key,
    )

    tasks.push(createdTask)
  }

  return { id, key, tasks }
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('isSaved in the task responses, on PostgreSQL', () => {
  test('is true on the task the caller saved, false on the others and false for another person', async () => {
    const team = await createTeam('Team')

    const { key, tasks } = await seedProject(team, PROJECT_KEY)

    const [saved, plain] = tasks

    const colleague = await addMember(team, WORKSPACE_ROLE.MEMBER)

    await api.as(team.owner).put(API_ROUTES.saved.task(saved?.id ?? ''))

    const open = async (session: Team['owner'], number: number) => {
      const response = await api
        .as(session)
        .get(API_ROUTES.workspace(team.slug).project(key).tasks(number))

      return taskDetailResponseSchema.parse(response.body).task.isSaved
    }

    expect(await open(team.owner, saved?.number ?? 0)).toBe(true)
    expect(await open(team.owner, plain?.number ?? 0)).toBe(false)
    expect(await open(colleague, saved?.number ?? 0)).toBe(false)
  })

  test('marks each task of a list, with one query for the whole list', async () => {
    const team = await createTeam('Team')

    const { key, tasks } = await seedProject(team, PROJECT_KEY)

    const [first, , third] = tasks

    for (const task of [first, third]) {
      await api.as(team.owner).put(API_ROUTES.saved.task(task?.id ?? ''))
    }

    const lookup = vi.spyOn(prisma.db.savedItem, 'findMany')

    const response = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project(key).tasks())

    const calls = lookup.mock.calls.length

    lookup.mockRestore()

    const { tasks: listed } = tasksResponseSchema.parse(response.body)

    expect(listed).toHaveLength(TASK_COUNT)
    expect(listed.filter(({ isSaved }) => isSaved).map(({ id }) => id)).toEqual(
      expect.arrayContaining([first?.id, third?.id]),
    )
    expect(listed.filter(({ isSaved }) => isSaved)).toHaveLength(2)
    expect(calls).toBe(1)
  })

  test('is false again once the task is removed from the saved items', async () => {
    const team = await createTeam('Team')

    const { key, tasks } = await seedProject(team, PROJECT_KEY)

    const [task] = tasks

    await api.as(team.owner).put(API_ROUTES.saved.task(task?.id ?? ''))
    await api.as(team.owner).delete(API_ROUTES.saved.task(task?.id ?? ''))

    const response = await api.as(team.owner).get(
      API_ROUTES.workspace(team.slug)
        .project(key)
        .tasks(task?.number ?? 0),
    )

    expect(taskDetailResponseSchema.parse(response.body).task.isSaved).toBe(false)
  })
})

describe('isSaved in the project responses, on PostgreSQL', () => {
  test('is true on the project the caller saved, in the project and in the list', async () => {
    const team = await createTeam('Team')

    const saved = await seedProject(team, 'AAA')

    await seedProject(team, 'BBB')

    const colleague = await addMember(team, WORKSPACE_ROLE.MEMBER)

    await api.as(team.owner).put(API_ROUTES.saved.project(saved.id))

    const open = async (session: Team['owner']) => {
      const response = await api
        .as(session)
        .get(API_ROUTES.workspace(team.slug).project(saved.key).root)

      return projectResponseSchema.parse(response.body).project.isSaved
    }

    const list = async (session: Team['owner']) => {
      const response = await api
        .as(session)
        .get(API_ROUTES.workspace(team.slug).projects)

      return projectsResponseSchema
        .parse(response.body)
        .projects.map(({ key, isSaved }) => [key, isSaved])
    }

    expect(await open(team.owner)).toBe(true)
    expect(await open(colleague)).toBe(false)
    expect(await list(team.owner)).toEqual([
      ['AAA', true],
      ['BBB', false],
    ])
    expect(await list(colleague)).toEqual([
      ['AAA', false],
      ['BBB', false],
    ])
  })

  test('asks for the whole list of projects in one query', async () => {
    const team = await createTeam('Team')

    await seedProject(team, 'AAA')
    await seedProject(team, 'BBB')

    const lookup = vi.spyOn(prisma.db.savedItem, 'findMany')

    await api.as(team.owner).get(API_ROUTES.workspace(team.slug).projects)

    const calls = lookup.mock.calls.length

    lookup.mockRestore()

    expect(calls).toBe(1)
  })
})

describe('isSaved in the answers that change a task or a project, on PostgreSQL', () => {
  test('is false on a new task and true on a saved one that is changed, moved or restored', async () => {
    const team = await createTeam('Team')

    const { key, tasks } = await seedProject(team, PROJECT_KEY)

    const [saved] = tasks

    const route = API_ROUTES.workspace(team.slug).project(key)

    const flagOf = (response: { body: unknown }) =>
      taskResponseSchema.parse(response.body).task.isSaved

    const createResponse = await api.as(team.owner).post(route.tasks(), {
      title: 'New',
    })

    await api.as(team.owner).put(API_ROUTES.saved.task(saved?.id ?? ''))

    const updateResponse = await api
      .as(team.owner)
      .patch(route.tasks(saved?.number ?? 0), { title: 'Renamed' })

    const statuses = await prisma.db.status.findMany({
      where: { project: { key, workspaceId: team.id } },
    })

    const moveResponse = await api
      .as(team.owner)
      .post(route.task(saved?.number ?? 0).move, {
        statusId: statuses.at(-1)?.id,
      })

    await api.as(team.owner).delete(route.tasks(saved?.number ?? 0))

    const restored = await api
      .as(team.owner)
      .post(route.restoreTask(saved?.number ?? 0))

    expect(flagOf(createResponse)).toBe(false)
    expect(flagOf(updateResponse)).toBe(true)
    expect(flagOf(moveResponse)).toBe(true)
    expect(flagOf(restored)).toBe(true)
  })

  test('is false on a new project and true on a saved one that is changed, archived or restored', async () => {
    const team = await createTeam('Team')

    const { id, key } = await seedProject(team, 'AAA')

    const workspace = API_ROUTES.workspace(team.slug)

    const flagOf = (response: { body: unknown }) =>
      projectResponseSchema.parse(response.body).project.isSaved

    const createResponse = await api.as(team.owner).post(workspace.projects, {
      name: 'Other',
      key: 'BBB',
    })

    await api.as(team.owner).put(API_ROUTES.saved.project(id))

    const updateResponse = await api
      .as(team.owner)
      .patch(workspace.project(key).root, { name: 'Renamed' })

    const archiveResponse = await api
      .as(team.owner)
      .post(workspace.project(key).archive)

    const again = await api.as(team.owner).post(workspace.project(key).archive)

    const restored = await api.as(team.owner).post(workspace.project(key).restore)

    expect(flagOf(createResponse)).toBe(false)
    expect([updateResponse, archiveResponse, again, restored].map(flagOf)).toEqual([
      true,
      true,
      true,
      true,
    ])
  })

  test('is false on the sample project', async () => {
    const team = await createTeam('Team')

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject)

    expect(projectResponseSchema.parse(response.body).project.isSaved).toBe(false)
  })
})
