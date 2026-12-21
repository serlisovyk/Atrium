import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  labelResponseSchema,
  taskResponseSchema,
  taskTemplateResponseSchema,
  taskTemplatesResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@task-templates-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function addLabel(team: Team, name: string) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().labels(), {
      name,
    })

  return labelResponseSchema.parse(response.body).label
}

async function listTemplates(team: Team, key = PROJECT_KEY) {
  const response = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project(key).taskTemplates())

  return taskTemplatesResponseSchema.parse(response.body).templates
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the task templates of a project on PostgreSQL', () => {
  test('creates, lists, changes and deletes a template with its labels', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const ui = await addLabel(team, 'ui')

    const createResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().taskTemplates(), {
        name: 'Bug',
        titlePrefix: 'Bug:',
        priority: 'high',
        labelIds: [ui.id, bug.id],
      })

    const { template } = taskTemplateResponseSchema.parse(createResponse.body)

    expect(createResponse.status).toBe(201)
    expect(template.labelIds).toEqual([bug.id, ui.id].toSorted())

    const changed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().taskTemplates(template.id), {
        name: 'Defect',
        labelIds: [ui.id],
        points: 5,
      })

    expect(taskTemplateResponseSchema.parse(changed.body).template).toMatchObject({
      name: 'Defect',
      labelIds: [ui.id],
      points: 5,
      priority: 'high',
    })

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().taskTemplates(template.id))

    expect(removeResponse.status).toBe(204)
    expect(await listTemplates(team)).toEqual([])
    expect(
      await prisma.db.label.count({ where: { project: { workspaceId: team.id } } }),
    ).toBe(2)
  })

  test('the unique index refuses a name that differs by case, 409 NAME_TAKEN', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().taskTemplates(), {
        name: 'Bug',
      })

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().taskTemplates(), {
        name: 'bUG',
      })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      name: 'NAME_TAKEN',
    })
    expect(await listTemplates(team)).toHaveLength(1)
  })

  test('a deleted label disappears from the template, and the template stays', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const ui = await addLabel(team, 'ui')

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().taskTemplates(), {
        name: 'Bug',
        labelIds: [bug.id, ui.id],
      })

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().labels(bug.id))

    expect(removeResponse.status).toBe(204)
    expect((await listTemplates(team))[0]?.labelIds).toEqual([ui.id])
  })

  test('deleting a project deletes its templates and their label rows', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().taskTemplates(), {
        name: 'Bug',
        labelIds: [bug.id],
      })

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().root, {
        key: PROJECT_KEY,
      })

    expect(removeResponse.status).toBe(204)
    expect(
      await prisma.db.taskTemplate.count({
        where: { project: { workspaceId: team.id } },
      }),
    ).toBe(0)
    expect(
      await prisma.db.taskTemplateLabel.count({ where: { labelId: bug.id } }),
    ).toBe(0)
  })

  test('makes a task from a template in one request', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')

    const createResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().taskTemplates(), {
        name: 'Bug',
        titlePrefix: 'Bug:',
        priority: 'high',
        description: 'Steps',
        labelIds: [bug.id],
      })

    const { template } = taskTemplateResponseSchema.parse(createResponse.body)

    const made = await api
      .as(team.owner)
      .post(
        API_ROUTES.workspace(team.slug).project().taskFromTemplate(template.id),
        { title: 'Login fails' },
      )

    const { task } = taskResponseSchema.parse(made.body)

    expect(made.status).toBe(201)
    expect(task).toMatchObject({
      key: 'WEB-1',
      title: 'Bug: Login fails',
      priority: 'high',
      description: 'Steps',
      labelIds: [bug.id],
    })

    const opened = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().tasks(1))

    expect(taskResponseSchema.parse(opened.body).task.labelIds).toEqual([bug.id])
  })

  test('a template is not copied with the settings of another project', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().taskTemplates(), {
        name: 'Bug',
      })
    await createProject(api, team, 'NEW', { copyStatusesFrom: PROJECT_KEY })

    expect(await listTemplates(team, 'NEW')).toEqual([])
    expect(await listTemplates(team, PROJECT_KEY)).toHaveLength(1)
  })
})
