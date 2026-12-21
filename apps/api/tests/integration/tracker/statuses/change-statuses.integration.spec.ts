import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  statusResponseSchema,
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
  statusesOf,
  TODO,
} from '@tests/support/domain/statuses'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@statuses-change-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let queries: QueryCounter

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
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

describe('changing the statuses of a project on PostgreSQL', () => {
  test('adds a status last, renames it and deletes it', async () => {
    const team = await createTeam()

    await postProject(api, team.owner, team)

    const createResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().statuses(), {
        name: 'QA',
        category: 'started',
        color: 'pink',
      })

    const { status } = statusResponseSchema.parse(createResponse.body)

    const renamed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().statuses(status.id), {
        name: 'Testing',
      })

    expect(createResponse.status).toBe(201)
    expect(renamed.status).toBe(200)
    expect(
      (
        await statusNamesOf(
          api,
          team.owner,
          API_ROUTES.workspace(team.slug).project().statuses(),
        )
      ).at(-1),
    ).toBe('Testing')

    const deleteResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().statuses(status.id))

    expect(deleteResponse.status).toBe(204)
    expect(
      await statusNamesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      ),
    ).toEqual(DEFAULT_NAMES)
  })

  test('refuses to delete or reclassify the last done status and the last open one', async () => {
    const team = await createTeam()

    await postProject(api, team.owner, team)

    const statuses = await statusesOf(
      api,
      team.owner,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )

    const removable = [BACKLOG, TODO, IN_PROGRESS, CANCELED]

    for (const { id } of statuses.filter(({ name }) => removable.includes(name))) {
      await api
        .as(team.owner)
        .delete(API_ROUTES.workspace(team.slug).project().statuses(id))
    }

    const [review, done] = await statusesOf(
      api,
      team.owner,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )

    const lastOpen = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().statuses(review?.id))
    const lastDone = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().statuses(done?.id))

    const reclassified = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().statuses(done?.id), {
        category: 'canceled',
      })

    expect(lastOpen.status).toBe(409)
    expect(errorCodeOf(lastOpen)).toBe('STATUS_REQUIRED')
    expect(lastDone.status).toBe(409)
    expect(reclassified.status).toBe(409)
    expect(
      await statusNamesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      ),
    ).toEqual([REVIEW, DONE])
  })

  test('answers 409 PROJECT_ARCHIVED to every write on an archived project', async () => {
    const team = await createTeam()

    const createResponse = await postProject(api, team.owner, team)

    const { project } = projectResponseSchema.parse(createResponse.body)

    const [first] = await statusesOf(
      api,
      team.owner,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const responses = await Promise.all([
      api.as(team.owner).post(API_ROUTES.workspace(team.slug).project().statuses(), {
        name: 'QA',
        category: 'started',
      }),
      api
        .as(team.owner)
        .patch(API_ROUTES.workspace(team.slug).project().statuses(first?.id), {
          name: 'X',
        }),
      api
        .as(team.owner)
        .delete(API_ROUTES.workspace(team.slug).project().statuses(first?.id)),
    ])

    expect(responses.map(({ status }) => status)).toEqual([409, 409, 409])
    expect(
      await statusNamesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      ),
    ).toEqual(DEFAULT_NAMES)
  })

  test('answers 404 for a status of another workspace and 403 to a member', async () => {
    const team = await createTeam()
    const otherTeam = await createTeam()
    const member = await addMember(team, MEMBER)

    await postProject(api, team.owner, team)
    await postProject(api, otherTeam.owner, otherTeam)

    const [foreign] = await statusesOf(
      api,
      otherTeam.owner,
      API_ROUTES.workspace(otherTeam.slug).project().statuses(),
    )

    const crossed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().statuses(foreign?.id), {
        name: 'Taken',
      })

    const forbidden = await api
      .as(member)
      .post(API_ROUTES.workspace(team.slug).project().statuses(), {
        name: 'QA',
        category: 'started',
      })

    expect(crossed.status).toBe(404)
    expect(forbidden.status).toBe(403)
    expect(
      (
        await statusesOf(
          api,
          otherTeam.owner,
          API_ROUTES.workspace(otherTeam.slug).project().statuses(),
        )
      )[0]?.name,
    ).toBe(BACKLOG)
  })
})
