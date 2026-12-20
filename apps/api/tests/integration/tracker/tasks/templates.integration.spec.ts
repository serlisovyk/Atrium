import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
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
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@task-templates-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectPath(team: Pick<Team, 'slug'>, key: string, suffix: string) {
  return `${WORKSPACES_PATH}/${team.slug}/projects/${key}${suffix}`
}

function send(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  return request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

async function createProject(team: Team, key: string, body: object = {}) {
  const response = await send(
    'post',
    team.owner,
    `${WORKSPACES_PATH}/${team.slug}/projects`,
    {
      name: `Project ${key}`,
      key,
      ...body,
    },
  )

  expect(response.status).toBe(201)
}

async function addLabel(team: Team, name: string) {
  const response = await send(
    'post',
    team.owner,
    projectPath(team, PROJECT_KEY, '/labels'),
    {
      name,
    },
  )

  return labelResponseSchema.parse(response.body).label
}

async function listTemplates(team: Team, key = PROJECT_KEY) {
  const response = await send(
    'get',
    team.owner,
    projectPath(team, key, '/task-templates'),
  )

  return taskTemplatesResponseSchema.parse(response.body).templates
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the task templates of a project on PostgreSQL', () => {
  test('creates, lists, changes and deletes a template with its labels', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const ui = await addLabel(team, 'ui')

    const created = await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, '/task-templates'),
      {
        name: 'Bug',
        titlePrefix: 'Bug:',
        priority: 'high',
        labelIds: [ui.id, bug.id],
      },
    )

    const { template } = taskTemplateResponseSchema.parse(created.body)

    expect(created.status).toBe(201)
    expect(template.labelIds).toEqual([bug.id, ui.id].toSorted())

    const changed = await send(
      'patch',
      team.owner,
      projectPath(team, PROJECT_KEY, `/task-templates/${template.id}`),
      { name: 'Defect', labelIds: [ui.id], points: 5 },
    )

    expect(taskTemplateResponseSchema.parse(changed.body).template).toMatchObject({
      name: 'Defect',
      labelIds: [ui.id],
      points: 5,
      priority: 'high',
    })

    const removed = await send(
      'delete',
      team.owner,
      projectPath(team, PROJECT_KEY, `/task-templates/${template.id}`),
    )

    expect(removed.status).toBe(204)
    expect(await listTemplates(team)).toEqual([])
    expect(
      await prisma.db.label.count({ where: { project: { workspaceId: team.id } } }),
    ).toBe(2)
  })

  test('the unique index refuses a name that differs by case, 409 NAME_TAKEN', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)
    await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, '/task-templates'),
      {
        name: 'Bug',
      },
    )

    const response = await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, '/task-templates'),
      { name: 'bUG' },
    )

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      name: 'NAME_TAKEN',
    })
    expect(await listTemplates(team)).toHaveLength(1)
  })

  test('a deleted label disappears from the template, and the template stays', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const ui = await addLabel(team, 'ui')

    await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, '/task-templates'),
      {
        name: 'Bug',
        labelIds: [bug.id, ui.id],
      },
    )

    const removed = await send(
      'delete',
      team.owner,
      projectPath(team, PROJECT_KEY, `/labels/${bug.id}`),
    )

    expect(removed.status).toBe(204)
    expect((await listTemplates(team))[0]?.labelIds).toEqual([ui.id])
  })

  test('deleting a project deletes its templates and their label rows', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')

    await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, '/task-templates'),
      {
        name: 'Bug',
        labelIds: [bug.id],
      },
    )

    const removed = await send(
      'delete',
      team.owner,
      projectPath(team, PROJECT_KEY, ''),
      {
        key: PROJECT_KEY,
      },
    )

    expect(removed.status).toBe(204)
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

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')

    const created = await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, '/task-templates'),
      {
        name: 'Bug',
        titlePrefix: 'Bug:',
        priority: 'high',
        description: 'Steps',
        labelIds: [bug.id],
      },
    )

    const { template } = taskTemplateResponseSchema.parse(created.body)

    const made = await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, `/task-templates/${template.id}/tasks`),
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

    const opened = await send(
      'get',
      team.owner,
      projectPath(team, PROJECT_KEY, '/tasks/1'),
    )

    expect(taskResponseSchema.parse(opened.body).task.labelIds).toEqual([bug.id])
  })

  test('a template is not copied with the settings of another project', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)
    await send(
      'post',
      team.owner,
      projectPath(team, PROJECT_KEY, '/task-templates'),
      {
        name: 'Bug',
      },
    )
    await createProject(team, 'NEW', { copyStatusesFrom: PROJECT_KEY })

    expect(await listTemplates(team, 'NEW')).toEqual([])
    expect(await listTemplates(team, PROJECT_KEY)).toHaveLength(1)
  })
})
