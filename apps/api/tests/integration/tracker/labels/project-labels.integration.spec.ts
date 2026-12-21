import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  labelResponseSchema,
  labelsResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { labelNamesOf } from '@tests/support/domain/project-labels'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'

const EMAIL_DOMAIN = '@labels-project-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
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

describe('the labels of a project on PostgreSQL', () => {
  test('creates, lists by name, renames and deletes a label', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), {
        name: 'bug',
        color: 'red',
      })
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), { name: 'Design' })
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), { name: 'api' })

    expect(bug.status).toBe(201)
    expect(await labelNamesOf(api, team)).toEqual(['api', 'bug', 'Design'])

    const { label } = labelResponseSchema.parse(bug.body)

    const renamed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().labels(label.id), {
        name: 'Defect',
        color: 'orange',
      })

    expect(renamed.status).toBe(200)
    expect(await labelNamesOf(api, team)).toEqual(['api', 'Defect', 'Design'])

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().labels(label.id))

    expect(removeResponse.status).toBe(204)
    expect(await labelNamesOf(api, team)).toEqual(['api', 'Design'])
  })

  test('the unique index refuses a name that differs by case, 409 NAME_TAKEN', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), { name: 'Bug' })

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), {
        name: 'bUG',
      })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      name: 'NAME_TAKEN',
    })
    expect(await labelNamesOf(api, team)).toEqual(['Bug'])
  })

  test('refuses a rename to the name of another label, and keeps another project free to use it', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await createProject(api, team, 'OTH')

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), { name: 'bug' })

    const design = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), {
        name: 'design',
      })

    const { label } = labelResponseSchema.parse(design.body)

    const clash = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().labels(label.id), {
        name: 'BUG',
      })

    const other = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project('OTH').labels(), {
        name: 'bug',
      })

    expect(clash.status).toBe(409)
    expect(other.status).toBe(201)
    expect(await labelNamesOf(api, team)).toEqual(['bug', 'design'])
  })

  test('a project created from another gets its labels, and the source keeps its own', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), {
        name: 'bug',
        color: 'red',
      })
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), {
        name: 'Design',
        color: 'purple',
      })

    await createProject(api, team, 'NEW', { copyStatusesFrom: PROJECT_KEY })
    await createProject(api, team, 'BLK')

    const copied = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project('NEW').labels())

    expect(labelsResponseSchema.parse(copied.body).labels).toMatchObject([
      { name: 'bug', color: 'red' },
      { name: 'Design', color: 'purple' },
    ])
    expect(await labelNamesOf(api, team, PROJECT_KEY)).toEqual(['bug', 'Design'])
    expect(await labelNamesOf(api, team, 'BLK')).toEqual([])
  })
})
