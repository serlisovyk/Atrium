import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { SAVED_KIND, savedResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'
import { createSavedHarness } from '@tests/support/domain/saved'
import { listSavedAs } from '@tests/support/domain/saved'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createTask } from '@tests/support/integration/tracker'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@saved-list-integration.test'

const MISSING_ID = UNKNOWN_ID

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { addMember, deleteTestData, seedWorkspace } = createSavedHarness(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the list of the saved items, on PostgreSQL', () => {
  test('is the whole list, the newest first, and `kind` narrows it', async () => {
    const { team, project, task } = await seedWorkspace()

    const second = await createTask(
      api,
      team,
      team.owner,
      { title: 'Second' },
      PROJECT_KEY,
    )

    await api.as(team.owner).put(API_ROUTES.saved.task(task.id))
    await api.as(team.owner).put(API_ROUTES.saved.project(project.id))
    await api.as(team.owner).put(API_ROUTES.saved.task(second.id))

    const all = await listSavedAs(api, team.owner)

    const tasks = await listSavedAs(api, team.owner, SAVED_KIND.TASK)

    const projects = await listSavedAs(api, team.owner, SAVED_KIND.PROJECT)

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
      const task = await createTask(
        api,
        team,
        team.owner,
        { title: `Task ${index}` },
        project.key,
      )

      taskIds.push(task.id)

      await api.as(team.owner).put(API_ROUTES.saved.task(task.id))
    }

    const second = await api
      .as(team.owner)
      .get(`${API_ROUTES.saved.root}?page=2&pageSize=2`)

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

    await api.as(team.owner).put(API_ROUTES.saved.task(task.id))
    await api.as(team.owner).put(API_ROUTES.saved.project(project.id))

    const past = await api.as(team.owner).get(`${API_ROUTES.saved.root}?page=9`)

    const projects = await api
      .as(team.owner)
      .get(`${API_ROUTES.saved.root}?kind=project&pageSize=1`)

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

    await api.as(team.owner).put(API_ROUTES.saved.task(task.id))
    await api.as(team.owner).put(API_ROUTES.saved.project(project.id))

    expect(await listSavedAs(api, colleague)).toEqual([])

    await api.as(colleague).put(API_ROUTES.saved.task(task.id))
    await api.as(colleague).delete(API_ROUTES.saved.project(project.id))

    expect(await listSavedAs(api, team.owner)).toHaveLength(2)
    expect(await listSavedAs(api, colleague)).toHaveLength(1)
  })

  test('is empty for a person who saved nothing', async () => {
    const { team } = await seedWorkspace()

    const response = await api.as(team.owner).get(API_ROUTES.saved.root)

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

    const response = await api.as(team.owner)[method](API_ROUTES.saved.root + suffix)

    expect(response.status).toBe(400)
  })

  test.each([
    ['get', API_ROUTES.saved.root],
    ['put', API_ROUTES.saved.task(MISSING_ID)],
    ['delete', API_ROUTES.saved.task(MISSING_ID)],
    ['put', API_ROUTES.saved.project(MISSING_ID)],
    ['delete', API_ROUTES.saved.project(MISSING_ID)],
  ] as const)('answers 401 to %s %s without a token', async (method, path) => {
    const response = await api.anonymous[method](path)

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
