import type { INestApplication } from '@nestjs/common'
import type { App } from 'supertest/types'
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
import { savedProjectPath, savedTaskPath } from '@tests/support/domain/saved'
import { callAs } from '@tests/support/http/call-as'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@saved-flag-integration.test'

const TASK_COUNT = 5

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function workspacePath(team: Pick<Team, 'slug'>, suffix: string) {
  return `${WORKSPACES_PATH}/${team.slug}${suffix}`
}

async function seedProject(team: Team, key: string) {
  const response = await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, '/projects'),
  ).send({ name: `Project ${key}`, key })

  const { id } = (response.body as { project: { id: string } }).project

  const tasks: { id: string; number: number }[] = []

  for (let index = 0; index < TASK_COUNT; index += 1) {
    const created = await callAs(
      server,
      'post',
      team.owner,
      workspacePath(team, `/projects/${key}/tasks`),
    ).send({ title: `Task ${index}` })

    tasks.push((created.body as { task: { id: string; number: number } }).task)
  }

  return { id, key, tasks }
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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

    await callAs(server, 'put', team.owner, savedTaskPath(saved?.id ?? ''))

    const open = async (session: Team['owner'], number: number) => {
      const response = await callAs(
        server,
        'get',
        session,
        workspacePath(team, `/projects/${key}/tasks/${number}`),
      )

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
      await callAs(server, 'put', team.owner, savedTaskPath(task?.id ?? ''))
    }

    const lookup = vi.spyOn(prisma.db.savedItem, 'findMany')

    const response = await callAs(
      server,
      'get',
      team.owner,
      workspacePath(team, `/projects/${key}/tasks`),
    )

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

    await callAs(server, 'put', team.owner, savedTaskPath(task?.id ?? ''))
    await callAs(server, 'delete', team.owner, savedTaskPath(task?.id ?? ''))

    const response = await callAs(
      server,
      'get',
      team.owner,
      workspacePath(team, `/projects/${key}/tasks/${task?.number ?? 0}`),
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

    await callAs(server, 'put', team.owner, savedProjectPath(saved.id))

    const open = async (session: Team['owner']) => {
      const response = await callAs(
        server,
        'get',
        session,
        workspacePath(team, `/projects/${saved.key}`),
      )

      return projectResponseSchema.parse(response.body).project.isSaved
    }

    const list = async (session: Team['owner']) => {
      const response = await callAs(
        server,
        'get',
        session,
        workspacePath(team, '/projects'),
      )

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

    await callAs(server, 'get', team.owner, workspacePath(team, '/projects'))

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

    const taskPath = workspacePath(team, `/projects/${key}/tasks`)

    const flagOf = (response: { body: unknown }) =>
      taskResponseSchema.parse(response.body).task.isSaved

    const created = await callAs(server, 'post', team.owner, taskPath).send({
      title: 'New',
    })

    await callAs(server, 'put', team.owner, savedTaskPath(saved?.id ?? ''))

    const updated = await callAs(
      server,
      'patch',
      team.owner,
      `${taskPath}/${saved?.number ?? 0}`,
    ).send({ title: 'Renamed' })

    const statuses = await prisma.db.status.findMany({
      where: { project: { key, workspaceId: team.id } },
    })

    const moved = await callAs(
      server,
      'post',
      team.owner,
      `${taskPath}/${saved?.number ?? 0}/move`,
    ).send({ statusId: statuses.at(-1)?.id })

    await callAs(server, 'delete', team.owner, `${taskPath}/${saved?.number ?? 0}`)

    const restored = await callAs(
      server,
      'post',
      team.owner,
      `${taskPath}/${saved?.number ?? 0}/restore`,
    )

    expect(flagOf(created)).toBe(false)
    expect(flagOf(updated)).toBe(true)
    expect(flagOf(moved)).toBe(true)
    expect(flagOf(restored)).toBe(true)
  })

  test('is false on a new project and true on a saved one that is changed, archived or restored', async () => {
    const team = await createTeam('Team')

    const { id, key } = await seedProject(team, 'AAA')

    const projectPath = workspacePath(team, '/projects')

    const flagOf = (response: { body: unknown }) =>
      projectResponseSchema.parse(response.body).project.isSaved

    const created = await callAs(server, 'post', team.owner, projectPath).send({
      name: 'Other',
      key: 'BBB',
    })

    await callAs(server, 'put', team.owner, savedProjectPath(id))

    const updated = await callAs(
      server,
      'patch',
      team.owner,
      `${projectPath}/${key}`,
    ).send({ name: 'Renamed' })

    const archived = await callAs(
      server,
      'post',
      team.owner,
      `${projectPath}/${key}/archive`,
    )

    const again = await callAs(
      server,
      'post',
      team.owner,
      `${projectPath}/${key}/archive`,
    )

    const restored = await callAs(
      server,
      'post',
      team.owner,
      `${projectPath}/${key}/restore`,
    )

    expect(flagOf(created)).toBe(false)
    expect([updated, archived, again, restored].map(flagOf)).toEqual([
      true,
      true,
      true,
      true,
    ])
  })

  test('is false on the sample project', async () => {
    const team = await createTeam('Team')

    const response = await callAs(
      server,
      'post',
      team.owner,
      workspacePath(team, '/projects/sample'),
    )

    expect(projectResponseSchema.parse(response.body).project.isSaved).toBe(false)
  })
})
