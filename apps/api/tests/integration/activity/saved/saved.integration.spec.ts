import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  SAVED_KIND,
  savedResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'
import {
  listSavedAs,
  SAVED_PATH,
  savedProjectPath,
  savedTaskPath,
} from '@tests/support/domain/saved'
import { callAs } from '@tests/support/http/call-as'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@saved-integration.test'

const MISSING_ID = UNKNOWN_ID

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

async function createProject(team: Team, key: string) {
  const response = await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, '/projects'),
  ).send({ name: `Project ${key}`, key })

  return projectResponseSchema.parse(response.body).project
}

async function createTask(team: Team, projectKey: string, title = 'Fix the login') {
  const response = await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, `/projects/${projectKey}/tasks`),
  ).send({ title })

  return taskResponseSchema.parse(response.body).task
}

async function seedWorkspace(key = PROJECT_KEY) {
  const team = await createTeam('Team')

  const project = await createProject(team, key)

  const task = await createTask(team, key)

  return { team, project, task }
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('saving a task, on PostgreSQL', () => {
  test('saves it, answers the repeat the same way and lists it once', async () => {
    const { team, task } = await seedWorkspace()

    const first = await callAs(server, 'put', team.owner, savedTaskPath(task.id))

    const repeat = await callAs(server, 'put', team.owner, savedTaskPath(task.id))

    expect(first.status).toBe(204)
    expect(repeat.status).toBe(204)
    expect(await listSavedAs(server, team.owner)).toHaveLength(1)
  })

  test('lists it with its title, its key, its number, its project and its workspace', async () => {
    const { team, project, task } = await seedWorkspace()

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))

    const [item] = await listSavedAs(server, team.owner)

    expect(item).toMatchObject({
      kind: SAVED_KIND.TASK,
      task: {
        id: task.id,
        number: task.number,
        key: task.key,
        title: 'Fix the login',
        project: { id: project.id, key: PROJECT_KEY, name: 'Project WEB' },
      },
      workspace: { id: team.id, slug: team.slug, name: 'Team' },
    })
  })

  test('shows a renamed task under its new title', async () => {
    const { team, task } = await seedWorkspace()

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))
    await callAs(
      server,
      'patch',
      team.owner,
      workspacePath(team, `/projects/WEB/tasks/${task.number}`),
    ).send({ title: 'Fix the logout' })

    const [item] = await listSavedAs(server, team.owner)

    expect(item?.kind === SAVED_KIND.TASK && item.task.title).toBe('Fix the logout')
  })

  test('removes it, and removing what is not saved is the same answer', async () => {
    const { team, task } = await seedWorkspace()

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      savedTaskPath(task.id),
    )

    const again = await callAs(server, 'delete', team.owner, savedTaskPath(task.id))

    expect(removed.status).toBe(204)
    expect(again.status).toBe(204)
    expect(await listSavedAs(server, team.owner)).toEqual([])
  })

  test('answers 404 for a task that does not exist', async () => {
    const { team } = await seedWorkspace()

    const response = await callAs(
      server,
      'put',
      team.owner,
      savedTaskPath(MISSING_ID),
    )

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('answers 404 for a task of a workspace the caller is not in', async () => {
    const { task } = await seedWorkspace()

    const stranger = await createTeam('Stranger')

    const response = await callAs(
      server,
      'put',
      stranger.owner,
      savedTaskPath(task.id),
    )

    expect(response.status).toBe(404)
    expect(await listSavedAs(server, stranger.owner)).toEqual([])
  })

  test('answers 404 for a task of a project where the caller is a guest of another one', async () => {
    const { team, task } = await seedWorkspace('AAA')

    const other = await createProject(team, 'BBB')

    const guest = await addMember(team, GUEST)

    await callAs(
      server,
      'post',
      team.owner,
      workspacePath(team, `/projects/${other.key}/guests`),
    ).send({ userId: guest.id })

    const response = await callAs(server, 'put', guest, savedTaskPath(task.id))

    expect(response.status).toBe(404)
  })

  test('saves a task of a project where the caller is a guest', async () => {
    const { team, task } = await seedWorkspace()

    const guest = await addMember(team, GUEST)

    await callAs(
      server,
      'post',
      team.owner,
      workspacePath(team, '/projects/WEB/guests'),
    ).send({ userId: guest.id })

    const response = await callAs(server, 'put', guest, savedTaskPath(task.id))

    expect(response.status).toBe(204)
  })

  test('answers 404 for a task in the trash, and hides a saved one until it is restored', async () => {
    const { team, task } = await seedWorkspace()

    const trashed = await createTask(team, PROJECT_KEY, 'Old')

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))
    await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/projects/WEB/tasks/${trashed.number}`),
    )

    const refused = await callAs(
      server,
      'put',
      team.owner,
      savedTaskPath(trashed.id),
    )

    await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/projects/WEB/tasks/${task.number}`),
    )

    const hidden = await listSavedAs(server, team.owner)

    await callAs(
      server,
      'post',
      team.owner,
      workspacePath(team, `/projects/WEB/tasks/${task.number}/restore`),
    )

    expect(refused.status).toBe(404)
    expect(hidden).toEqual([])
    expect(await listSavedAs(server, team.owner)).toHaveLength(1)
  })

  test('deletes its row when the task is deleted for good', async () => {
    const { team, task } = await seedWorkspace()

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))
    await prisma.db.task.delete({ where: { id: task.id } })

    const rows = await prisma.db.savedItem.count({ where: { taskId: task.id } })

    expect(rows).toBe(0)
    expect(await listSavedAs(server, team.owner)).toEqual([])
  })
})

describe('saving a project, on PostgreSQL', () => {
  test('saves it, answers the repeat the same way and lists it with its workspace', async () => {
    const { team, project } = await seedWorkspace()

    const first = await callAs(
      server,
      'put',
      team.owner,
      savedProjectPath(project.id),
    )

    const repeat = await callAs(
      server,
      'put',
      team.owner,
      savedProjectPath(project.id),
    )

    const items = await listSavedAs(server, team.owner)

    expect(first.status).toBe(204)
    expect(repeat.status).toBe(204)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      kind: SAVED_KIND.PROJECT,
      project: { id: project.id, key: PROJECT_KEY, name: 'Project WEB' },
      workspace: { id: team.id, slug: team.slug, name: 'Team' },
    })
  })

  test('removes it, and removing what is not saved is the same answer', async () => {
    const { team, project } = await seedWorkspace()

    await callAs(server, 'put', team.owner, savedProjectPath(project.id))

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      savedProjectPath(project.id),
    )

    const again = await callAs(
      server,
      'delete',
      team.owner,
      savedProjectPath(project.id),
    )

    expect(removed.status).toBe(204)
    expect(again.status).toBe(204)
    expect(await listSavedAs(server, team.owner)).toEqual([])
  })

  test('answers 404 for a project that does not exist, of another workspace or of a guest of other projects', async () => {
    const { team, project } = await seedWorkspace('AAA')

    const other = await createProject(team, 'BBB')

    const guest = await addMember(team, GUEST)

    await callAs(
      server,
      'post',
      team.owner,
      workspacePath(team, `/projects/${other.key}/guests`),
    ).send({ userId: guest.id })

    const stranger = await createTeam('Stranger')

    const missing = await callAs(
      server,
      'put',
      team.owner,
      savedProjectPath(MISSING_ID),
    )

    const foreign = await callAs(
      server,
      'put',
      stranger.owner,
      savedProjectPath(project.id),
    )

    const hidden = await callAs(server, 'put', guest, savedProjectPath(project.id))

    expect([missing.status, foreign.status, hidden.status]).toEqual([404, 404, 404])
  })

  test('deletes its row when the project is deleted', async () => {
    const { team, project } = await seedWorkspace()

    await callAs(server, 'put', team.owner, savedProjectPath(project.id))
    await prisma.db.project.delete({ where: { id: project.id } })

    expect(await listSavedAs(server, team.owner)).toEqual([])
  })
})

describe('the list of the saved items, on PostgreSQL', () => {
  test('is the whole list, the newest first, and `kind` narrows it', async () => {
    const { team, project, task } = await seedWorkspace()

    const second = await createTask(team, PROJECT_KEY, 'Second')

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))
    await callAs(server, 'put', team.owner, savedProjectPath(project.id))
    await callAs(server, 'put', team.owner, savedTaskPath(second.id))

    const all = await listSavedAs(server, team.owner)

    const tasks = await listSavedAs(server, team.owner, SAVED_KIND.TASK)

    const projects = await listSavedAs(server, team.owner, SAVED_KIND.PROJECT)

    expect(all.map(({ kind }) => kind)).toEqual(['task', 'project', 'task'])
    expect(tasks).toHaveLength(2)
    expect(projects).toHaveLength(1)
    expect(tasks.map((item) => item.kind === 'task' && item.task.id)).toEqual([
      second.id,
      task.id,
    ])
  })

  test('cuts the list into pages, the newest first, and counts them all', async () => {
    const { team, project } = await seedWorkspace()

    const total = 5

    const taskIds: string[] = []

    for (let index = 0; index < total; index += 1) {
      const task = await createTask(team, project.key, `Task ${index}`)

      taskIds.push(task.id)

      await callAs(server, 'put', team.owner, savedTaskPath(task.id))
    }

    const second = await callAs(
      server,
      'get',
      team.owner,
      `${SAVED_PATH}?page=2&pageSize=2`,
    )

    const page = savedResponseSchema.parse(second.body)

    expect(second.status).toBe(200)
    expect(page).toMatchObject({ total, page: 2, pageSize: 2 })
    expect(page.items.map((item) => item.kind === 'task' && item.task.id)).toEqual([
      taskIds[2],
      taskIds[1],
    ])
  })

  test('answers an empty page past the end, and the page size narrows with kind', async () => {
    const { team, project, task } = await seedWorkspace()

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))
    await callAs(server, 'put', team.owner, savedProjectPath(project.id))

    const past = await callAs(server, 'get', team.owner, `${SAVED_PATH}?page=9`)

    const projects = await callAs(
      server,
      'get',
      team.owner,
      `${SAVED_PATH}?kind=project&pageSize=1`,
    )

    expect(savedResponseSchema.parse(past.body)).toMatchObject({
      items: [],
      total: 2,
      page: 9,
    })
    expect(savedResponseSchema.parse(projects.body)).toMatchObject({
      total: 1,
      pageSize: 1,
    })
  })

  test('never shows the items of another person', async () => {
    const { team, project, task } = await seedWorkspace()

    const colleague = await addMember(team, MEMBER)

    await callAs(server, 'put', team.owner, savedTaskPath(task.id))
    await callAs(server, 'put', team.owner, savedProjectPath(project.id))

    expect(await listSavedAs(server, colleague)).toEqual([])

    await callAs(server, 'put', colleague, savedTaskPath(task.id))
    await callAs(server, 'delete', colleague, savedProjectPath(project.id))

    expect(await listSavedAs(server, team.owner)).toHaveLength(2)
    expect(await listSavedAs(server, colleague)).toHaveLength(1)
  })

  test('is empty for a person who saved nothing', async () => {
    const { team } = await seedWorkspace()

    const response = await callAs(server, 'get', team.owner, SAVED_PATH)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ items: [], total: 0, page: 1, pageSize: 50 })
  })
})

describe('the validation and the token, on PostgreSQL', () => {
  test.each([
    ['put', '/tasks/not-a-uuid'],
    ['delete', '/tasks/not-a-uuid'],
    ['put', '/projects/WEB'],
    ['delete', '/projects/WEB'],
    ['get', '?kind=document'],
    ['get', '?kind='],
    ['get', '?page=0'],
    ['get', '?page=x'],
    ['get', '?pageSize=0'],
    ['get', '?pageSize=101'],
  ] as const)('answers 400 to %s %s', async (method, suffix) => {
    const { team } = await seedWorkspace()

    const response = await callAs(server, method, team.owner, SAVED_PATH + suffix)

    expect(response.status).toBe(400)
  })

  test.each([
    ['get', SAVED_PATH],
    ['put', savedTaskPath(MISSING_ID)],
    ['delete', savedTaskPath(MISSING_ID)],
    ['put', savedProjectPath(MISSING_ID)],
    ['delete', savedProjectPath(MISSING_ID)],
  ] as const)('answers 401 to %s %s without a token', async (method, path) => {
    const response = await request(server)[method](path)

    expect(response.status).toBe(401)
  })
})

describe('the table of the saved items, on PostgreSQL', () => {
  test('refuses a row with both objects and a row with none', async () => {
    const { team, project, task } = await seedWorkspace()

    const userId = team.owner.id

    await expect(
      prisma.db.savedItem.create({
        data: { userId, taskId: task.id, projectId: project.id },
      }),
    ).rejects.toThrow()
    await expect(prisma.db.savedItem.create({ data: { userId } })).rejects.toThrow()
  })

  test('keeps one row per person and object', async () => {
    const { team, task } = await seedWorkspace()

    const data = { userId: team.owner.id, taskId: task.id }

    await prisma.db.savedItem.create({ data })

    await expect(prisma.db.savedItem.create({ data })).rejects.toThrow()
  })
})
