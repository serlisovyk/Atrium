import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  ERROR_CODE,
  projectResponseSchema,
  STATUS_CATEGORY,
  WORKSPACE_ROLE,
  type Language,
} from '@atrium/shared'
import { SAMPLE_KEYS } from '@modules/tracker/projects/sample/sample-project.constants'
import type { PrismaService } from '@common/prisma'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session } from '@tests/support/integration/types'

const { ADMIN, MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@sample-project-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let bus: BusSpy

const { createTeam, addMember, registerUser, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

async function setLanguage({ id }: Session, language: Language) {
  await prisma.db.user.update({ where: { id }, data: { language } })
}

async function findTasks(key: string, workspaceId: string) {
  return prisma.db.task.findMany({
    where: { project: { key, workspaceId } },
    orderBy: { number: 'asc' },
    include: { status: true, events: true, labels: true },
  })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  bus = spyOnBus(app)
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('POST /api/v1/workspaces/:slug/projects/sample on PostgreSQL', () => {
  test('lets the owner create a project with a filled board', async () => {
    const team = await createTeam()

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(project).toMatchObject({ key: 'DEMO', name: 'Приклад', archivedAt: null })

    const tasks = await findTasks('DEMO', team.id)

    expect(tasks.length).toBeGreaterThanOrEqual(8)
    expect(tasks.length).toBeLessThanOrEqual(12)
    expect(tasks.map(({ number }) => number)).toEqual(
      tasks.map((_, index) => index + 1),
    )

    const categories = new Set(tasks.map(({ status }) => status.category))

    expect([...categories].sort()).toEqual(Object.values(STATUS_CATEGORY).sort())
    expect(tasks.some(({ parentId }) => parentId)).toBe(true)
    expect(tasks.some(({ priority }) => priority !== 'none')).toBe(true)
    expect(tasks.some(({ dueDate }) => dueDate)).toBe(true)
    expect(tasks.some(({ estimateMinutes }) => estimateMinutes)).toBe(true)
    expect(tasks.some(({ labels }) => labels.length > 0)).toBe(true)
    expect(tasks.every(({ description }) => description.length > 0)).toBe(true)
    expect(
      tasks.every(({ events }) => events.some(({ type }) => type === 'created')),
    ).toBe(true)
    expect(tasks.every(({ creatorId }) => creatorId === team.owner.id)).toBe(true)
  })

  test('makes the caller the assignee and leaves the other members alone', async () => {
    const team = await createTeam()

    const admin = await addMember(team, ADMIN)

    const member = await addMember(team, MEMBER)

    await api.as(admin).post(API_ROUTES.workspace(team.slug).sampleProject, {})

    const tasks = await findTasks('DEMO', team.id)

    expect(tasks.every(({ assigneeId }) => assigneeId === admin.id)).toBe(true)
    expect(tasks.every(({ assigneeId }) => assigneeId !== member.id)).toBe(true)
    expect(await prisma.db.task.count({ where: { assigneeId: member.id } })).toBe(0)
  })

  test('writes the texts in the language of the caller', async () => {
    const team = await createTeam()

    await setLanguage(team.owner, 'en')

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    expect(projectResponseSchema.parse(response.body).project.name).toBe('Sample')

    const statuses = await prisma.db.status.findMany({
      where: { project: { key: 'DEMO', workspaceId: team.id } },
    })

    expect(statuses.map(({ name }) => name)).toContain('In progress')
  })

  test('announces the creation like an ordinary project', async () => {
    const team = await createTeam()

    bus.emitAsync.mockClear()

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    const { project } = projectResponseSchema.parse(response.body)

    expect(bus.sent(PROJECT_BUS_EVENT.CREATED)).toEqual([
      {
        workspaceId: team.id,
        project: expect.objectContaining({
          id: project.id,
          key: project.key,
          name: project.name,
        }) as unknown,
      },
    ])
  })

  test('takes the next key for every new sample', async () => {
    const team = await createTeam()

    const first = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    const second = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    const third = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    expect(
      [first, second, third].map(
        ({ body }) => projectResponseSchema.parse(body).project.key,
      ),
    ).toEqual(['DEMO', 'DEMOA', 'DEMOB'])
  })

  test('skips a key taken by a project of the workspace, archived included', async () => {
    const team = await createTeam()

    await prisma.db.project.createMany({
      data: [
        { workspaceId: team.id, key: 'DEMO', name: 'Mine' },
        { workspaceId: team.id, key: 'DEMOA', name: 'Old', archivedAt: new Date() },
      ],
    })

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    expect(projectResponseSchema.parse(response.body).project.key).toBe('DEMOB')
  })

  test('does not count the keys of other workspaces', async () => {
    const first = await createTeam()

    const second = await createTeam()

    await api
      .as(first.owner)
      .post(API_ROUTES.workspace(first.slug).sampleProject, {})

    const response = await api
      .as(second.owner)
      .post(API_ROUTES.workspace(second.slug).sampleProject, {})

    expect(projectResponseSchema.parse(response.body).project.key).toBe('DEMO')
  })

  test('takes a freed key again after the project is deleted', async () => {
    const team = await createTeam()

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).sampleProject, {})

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project('DEMO').root, { key: 'DEMO' })

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    expect(projectResponseSchema.parse(response.body).project.key).toBe('DEMO')
  })

  test('answers 409 SAMPLE_KEYS_EXHAUSTED when all the keys are taken', async () => {
    const team = await createTeam()

    await prisma.db.project.createMany({
      data: SAMPLE_KEYS.map((key) => ({
        workspaceId: team.id,
        key,
        name: key,
      })),
    })

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.SAMPLE_KEYS_EXHAUSTED)
    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      SAMPLE_KEYS.length,
    )
  })

  test('answers 403 to a member and creates nothing', async () => {
    const team = await createTeam()

    const member = await addMember(team, MEMBER)

    const response = await api
      .as(member)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    expect(response.status).toBe(403)
    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      0,
    )
  })

  test('answers 404 for the workspace of someone else', async () => {
    const team = await createTeam()

    const stranger = await registerUser()

    const response = await api
      .as(stranger)
      .post(API_ROUTES.workspace(team.slug).sampleProject, {})

    expect(response.status).toBe(404)
    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      0,
    )
  })

  test('answers 401 without a token', async () => {
    const team = await createTeam()

    const response = await api.anonymous.post(
      API_ROUTES.workspace(team.slug).sampleProject,
      {},
    )

    expect(response.status).toBe(401)
  })
})
