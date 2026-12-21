import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  projectResponseSchema,
  statusesResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  BACKLOG,
  CANCELED,
  DEFAULT_NAMES,
  DONE,
  IN_PROGRESS,
  statusNamesOf,
  postProject,
  REVIEW,
  TODO,
  WEBSITE,
} from '@tests/support/domain/statuses'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@statuses-default-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let queries: QueryCounter

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  queries = await startQueryCounter()
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

describe('the statuses of a project on PostgreSQL', () => {
  test('a new project has the six default statuses in order', async () => {
    const team = await createTeam()

    await postProject(api, team.owner, team)

    const response = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().statuses())

    const { statuses } = statusesResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(statuses.map(({ name }) => name)).toEqual(DEFAULT_NAMES)
    expect(statuses.map(({ category }) => category)).toEqual([
      'backlog',
      'unstarted',
      'started',
      'started',
      'done',
      'canceled',
    ])
  })

  test('the rank column sorts in byte order, upper case before lower case', async () => {
    const team = await createTeam()

    const createResponse = await postProject(api, team.owner, team)

    const { project } = projectResponseSchema.parse(createResponse.body)

    await prisma.db.status.deleteMany({ where: { projectId: project.id } })

    await prisma.db.status.createMany({
      data: ['a', 'B', 'V', '5'].map((rank) => ({
        projectId: project.id,
        name: `rank ${rank}`,
        color: 'gray',
        category: 'started',
        rank,
      })),
    })

    expect(
      await statusNamesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      ),
    ).toEqual(['rank 5', 'rank B', 'rank V', 'rank a'])
  })

  test('two equal ranks are ordered by the id', async () => {
    const team = await createTeam()

    const createResponse = await postProject(api, team.owner, team)

    const { project } = projectResponseSchema.parse(createResponse.body)

    await prisma.db.status.deleteMany({ where: { projectId: project.id } })

    await prisma.db.status.createMany({
      data: [
        { id: '0195d6c0-0000-7000-8000-000000000002', name: 'second' },
        { id: '0195d6c0-0000-7000-8000-000000000001', name: 'first' },
      ].map((status) => ({
        ...status,
        projectId: project.id,
        color: 'gray',
        category: 'started',
        rank: 'V',
      })),
    })

    expect(
      await statusNamesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      ),
    ).toEqual(['first', 'second'])
  })

  test('copies the statuses of an archived project, in order', async () => {
    const team = await createTeam()

    const source = await postProject(api, team.owner, team, {
      name: 'Old',
      key: 'OLD',
    })

    const { project } = projectResponseSchema.parse(source.body)

    await prisma.db.status.update({
      where: {
        id: (
          await prisma.db.status.findFirstOrThrow({
            where: { projectId: project.id, name: REVIEW },
          })
        ).id,
      },
      data: { name: 'QA', color: 'pink' },
    })

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const copied = await postProject(api, team.owner, team, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    expect(copied.status).toBe(201)
    expect(
      await statusNamesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      ),
    ).toEqual([BACKLOG, TODO, IN_PROGRESS, 'QA', DONE, CANCELED])
  })

  test('answers 400 and stores no project for the key of a project of another workspace', async () => {
    const first = await createTeam()
    const second = await createTeam()

    await postProject(api, second.owner, second, { name: 'Old', key: 'OLD' })

    const response = await postProject(api, first.owner, first, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      copyStatusesFrom: 'INVALID',
    })
    expect(await prisma.db.project.count({ where: { workspaceId: first.id } })).toBe(
      0,
    )
  })

  test('are deleted with their project and with their workspace', async () => {
    const team = await createTeam()
    const otherTeam = await createTeam()

    const createResponse = await postProject(api, team.owner, team)
    const otherCreated = await postProject(api, otherTeam.owner, otherTeam)

    const { project } = projectResponseSchema.parse(createResponse.body)
    const { project: otherProject } = projectResponseSchema.parse(otherCreated.body)

    await prisma.db.project.delete({ where: { id: project.id } })
    await prisma.db.workspace.delete({ where: { id: otherTeam.id } })

    expect(await prisma.db.status.count({ where: { projectId: project.id } })).toBe(
      0,
    )
    expect(
      await prisma.db.status.count({ where: { projectId: otherProject.id } }),
    ).toBe(0)
  })

  test('shows a member and a guest added to the project the list, any other guest and a stranger a 404', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)
    const otherGuest = await addMember(team, GUEST)
    const stranger = await registerUser()

    await postProject(api, team.owner, team)

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().guests(), { userId: guest.id })

    const memberNames = await statusNamesOf(
      api,
      member,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )
    const guestNames = await statusNamesOf(
      api,
      guest,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )
    const otherGuestResponse = await api
      .as(otherGuest)
      .get(API_ROUTES.workspace(team.slug).project().statuses())
    const strangerResponse = await api
      .as(stranger)
      .get(API_ROUTES.workspace(team.slug).project().statuses())

    expect(memberNames).toEqual(DEFAULT_NAMES)
    expect(guestNames).toEqual(DEFAULT_NAMES)
    expect(otherGuestResponse.status).toBe(404)
    expect(strangerResponse.status).toBe(404)
  })
})
