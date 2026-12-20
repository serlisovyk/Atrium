import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskTemplateResponseSchema,
  TASK_TEMPLATES_PER_PROJECT_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { taskTemplatesPath } from '@tests/support/paths/task-templates'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTaskTemplate } from '@tests/support/seed/task-templates'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const BUG = { name: 'Bug', titlePrefix: 'Bug:', priority: 'high' }

let app: INestApplication
let jwtService: JwtService
let server: App

function seedProject() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY)

  return { teamId, users, project }
}

function create(userId: string, body: object = BUG, path = taskTemplatesPath()) {
  return sendAs(server, jwtService, 'post', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/task-templates', () => {
  test.each([OWNER, ADMIN])('lets the %s add a template', async (role) => {
    const { users, project } = seedProject()

    const response = await create(users[role].id)

    const { template } = taskTemplateResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(template).toMatchObject({
      name: 'Bug',
      titlePrefix: 'Bug:',
      priority: 'high',
      description: '',
      labelIds: [],
      estimateMinutes: null,
      points: null,
    })
    expect(db.taskTemplates).toHaveLength(1)
    expect(db.taskTemplates[0]).toMatchObject({
      id: template.id,
      projectId: project.id,
      nameKey: 'bug',
    })
  })

  test('stores every field and the labels', async () => {
    const { users, project } = seedProject()

    const bug = addLabel(project.id, 'bug')
    const ui = addLabel(project.id, 'ui')

    const response = await create(users[OWNER].id, {
      name: '  Bug  ',
      titlePrefix: ' Bug: ',
      description: '# Steps',
      labelIds: [ui.id, bug.id, ui.id],
      priority: 'urgent',
      estimateMinutes: 90,
      points: 5,
    })

    const { template } = taskTemplateResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(template).toMatchObject({
      name: 'Bug',
      titlePrefix: 'Bug:',
      description: '# Steps',
      priority: 'urgent',
      estimateMinutes: 90,
      points: 5,
    })
    expect(template.labelIds).toEqual([bug.id, ui.id].toSorted())
    expect(db.taskTemplateLabels).toHaveLength(2)
  })

  test('answers 409 NAME_TAKEN for a name used in the project, in any case', async () => {
    const { users, project } = seedProject()

    addTaskTemplate(project.id, 'bug')

    const response = await create(users[OWNER].id, { name: ' BUG ' })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ name: 'NAME_TAKEN' })
    expect(db.taskTemplates).toHaveLength(1)
  })

  test('lets another project use the same name', async () => {
    const { teamId, users } = seedProject()

    const other = addProject(teamId, 'OTH')

    addTaskTemplate(other.id, 'Bug')

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(201)
  })

  test('answers 400 labelIds INVALID for a label of another project, and stores nothing', async () => {
    const { teamId, users } = seedProject()

    const foreign = addLabel(addProject(teamId, 'OTH').id, 'bug')

    const response = await create(users[OWNER].id, {
      ...BUG,
      labelIds: [foreign.id],
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual({ labelIds: 'INVALID' })
    expect(db.taskTemplates).toHaveLength(0)
    expect(db.taskTemplateLabels).toHaveLength(0)
  })

  test('answers 400 labelIds INVALID for a label that does not exist', async () => {
    const { users } = seedProject()

    const response = await create(users[OWNER].id, {
      ...BUG,
      labelIds: [UNKNOWN_ID],
    })

    expect(response.status).toBe(400)
    expect(db.taskTemplates).toHaveLength(0)
  })

  test('ignores an id, a name key and a project sent by the client', async () => {
    const { teamId, users, project } = seedProject()

    const other = addProject(teamId, 'OTH')

    const response = await create(users[OWNER].id, {
      ...BUG,
      id: UNKNOWN_ID,
      nameKey: 'other',
      projectId: other.id,
    })

    const { template } = taskTemplateResponseSchema.parse(response.body)

    expect(template.id).not.toBe(UNKNOWN_ID)
    expect(db.taskTemplates[0]).toMatchObject({
      projectId: project.id,
      nameKey: 'bug',
    })
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (role) => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await create(users[role].id)

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(db.taskTemplates).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedProject()

    const response = await create(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(db.taskTemplates).toHaveLength(0)
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedProject()

    const response = await create(
      users[OWNER].id,
      BUG,
      taskTemplatesPath('', 'NOPE'),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace', async () => {
    const { users } = seedProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, 'FOR')

    const response = await create(users[OWNER].id, BUG, taskTemplatesPath('', 'FOR'))

    expect(response.status).toBe(404)
    expect(db.taskTemplates).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    seedProject()

    const response = await request(server).post(taskTemplatesPath()).send(BUG)

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and stores nothing', async () => {
    const { teamId, users } = seedProject()

    addProject(teamId, 'OLD', { archivedAt: new Date() })

    const response = await create(users[OWNER].id, BUG, taskTemplatesPath('', 'OLD'))

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.taskTemplates).toHaveLength(0)
  })

  test.each([
    ['a missing name', {}, { name: 'REQUIRED' }],
    ['a blank name', { name: '  ' }, { name: 'REQUIRED' }],
    ['a name over 60 characters', { name: 'n'.repeat(61) }, { name: 'TOO_LONG' }],
    [
      'a prefix over 50 characters',
      { name: 'Bug', titlePrefix: 'p'.repeat(51) },
      { titlePrefix: 'TOO_LONG' },
    ],
    [
      'an unknown priority',
      { name: 'Bug', priority: 'critical' },
      { priority: 'INVALID' },
    ],
    ['points off the scale', { name: 'Bug', points: 4 }, { points: 'INVALID' }],
  ])('answers 400 for %s, and stores nothing', async (_label, body, details) => {
    const { users } = seedProject()

    const response = await create(users[OWNER].id, body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toMatchObject(details)
    expect(db.taskTemplates).toHaveLength(0)
  })
})

describe('POST /api/v1/workspaces/:slug/projects/:key/task-templates over the limit', () => {
  function fill(projectId: string, count: number) {
    Array.from({ length: count }, (_value, index) =>
      addTaskTemplate(projectId, `template ${index}`),
    )
  }

  test('takes the last template under the limit', async () => {
    const { users, project } = seedProject()

    fill(project.id, TASK_TEMPLATES_PER_PROJECT_MAX - 1)

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(201)
    expect(db.taskTemplates).toHaveLength(TASK_TEMPLATES_PER_PROJECT_MAX)
  })

  test('answers 409 TASK_TEMPLATES_LIMIT at the limit and saves nothing', async () => {
    const { users, project } = seedProject()

    fill(project.id, TASK_TEMPLATES_PER_PROJECT_MAX)

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'TASK_TEMPLATES_LIMIT',
    )
    expect(db.taskTemplates).toHaveLength(TASK_TEMPLATES_PER_PROJECT_MAX)
  })

  test('does not count the templates of another project', async () => {
    const { teamId, users } = seedProject()

    fill(addProject(teamId, 'OTH').id, TASK_TEMPLATES_PER_PROJECT_MAX)

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(201)
  })
})
