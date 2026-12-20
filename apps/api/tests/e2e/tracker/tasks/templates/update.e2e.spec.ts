import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskTemplateResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { taskTemplatesPath } from '@tests/support/paths/task-templates'
import { addLabel, addProject } from '@tests/support/seed/projects'
import {
  addTaskTemplate,
  addTaskTemplateLabel,
} from '@tests/support/seed/task-templates'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seedTemplate() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY)

  const template = addTaskTemplate(project.id, 'Bug', {
    titlePrefix: 'Bug:',
    description: 'Steps',
    priority: 'high',
    estimateMinutes: 60,
    points: 3,
  })

  return { teamId, users, project, template }
}

function update(userId: string, id: string, body: object, key = PROJECT_KEY) {
  const path = taskTemplatesPath(`/${id}`, key)

  return sendAs(server, jwtService, 'patch', userId, path, body)
}

function templateOf(body: unknown) {
  return taskTemplateResponseSchema.parse(body).template
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/task-templates/:id', () => {
  test.each([OWNER, ADMIN])('lets the %s change a template', async (role) => {
    const { users, template } = seedTemplate()

    const response = await update(users[role].id, template.id, {
      name: 'Defect',
      priority: 'low',
    })

    expect(response.status).toBe(200)
    expect(templateOf(response.body)).toMatchObject({
      id: template.id,
      name: 'Defect',
      priority: 'low',
      titlePrefix: 'Bug:',
      points: 3,
    })
    expect(db.taskTemplates[0]).toMatchObject({ nameKey: 'defect' })
  })

  test('clears the estimate and the points with null, and the prefix with an empty string', async () => {
    const { users, template } = seedTemplate()

    const response = await update(users[OWNER].id, template.id, {
      estimateMinutes: null,
      points: null,
      titlePrefix: '',
    })

    expect(templateOf(response.body)).toMatchObject({
      estimateMinutes: null,
      points: null,
      titlePrefix: '',
    })
  })

  test('replaces the whole set of labels', async () => {
    const { users, project, template } = seedTemplate()

    const old = addLabel(project.id, 'old')
    const fresh = addLabel(project.id, 'fresh')

    addTaskTemplateLabel(template.id, old.id)

    const response = await update(users[OWNER].id, template.id, {
      labelIds: [fresh.id, fresh.id],
    })

    expect(templateOf(response.body).labelIds).toEqual([fresh.id])
    expect(db.taskTemplateLabels).toEqual([
      { templateId: template.id, labelId: fresh.id },
    ])
  })

  test('removes every label with an empty list', async () => {
    const { users, project, template } = seedTemplate()

    addTaskTemplateLabel(template.id, addLabel(project.id, 'old').id)

    const response = await update(users[OWNER].id, template.id, { labelIds: [] })

    expect(templateOf(response.body).labelIds).toEqual([])
    expect(db.taskTemplateLabels).toHaveLength(0)
  })

  test('keeps the labels when the body has no labelIds', async () => {
    const { users, project, template } = seedTemplate()

    addTaskTemplateLabel(template.id, addLabel(project.id, 'old').id)

    await update(users[OWNER].id, template.id, { name: 'Defect' })

    expect(db.taskTemplateLabels).toHaveLength(1)
  })

  test('answers 400 labelIds INVALID for a label of another project, and changes nothing', async () => {
    const { teamId, users, template } = seedTemplate()

    const foreign = addLabel(addProject(teamId, 'OTH').id, 'bug')

    const response = await update(users[OWNER].id, template.id, {
      name: 'Defect',
      labelIds: [foreign.id],
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(db.taskTemplates[0]?.name).toBe('Bug')
  })

  test('lets a template keep its own name', async () => {
    const { users, template } = seedTemplate()

    const response = await update(users[OWNER].id, template.id, { name: 'BUG' })

    expect(response.status).toBe(200)
  })

  test('answers 409 NAME_TAKEN for the name of another template', async () => {
    const { users, project, template } = seedTemplate()

    addTaskTemplate(project.id, 'Review')

    const response = await update(users[OWNER].id, template.id, { name: 'review' })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      name: 'NAME_TAKEN',
    })
    expect(db.taskTemplates[0]?.name).toBe('Bug')
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (role) => {
    const { users, template } = seedTemplate()

    const response = await update(users[role].id, template.id, { name: 'Defect' })

    expect(response.status).toBe(403)
    expect(db.taskTemplates[0]?.name).toBe('Bug')
  })

  test('answers 404 for a template that does not exist', async () => {
    const { users } = seedTemplate()

    const response = await update(users[OWNER].id, UNKNOWN_ID, { name: 'Defect' })

    expect(response.status).toBe(404)
  })

  test('answers 404 for a template of another project, and keeps it', async () => {
    const { teamId, users } = seedTemplate()

    const foreign = addTaskTemplate(addProject(teamId, 'OTH').id, 'Review')

    const response = await update(users[OWNER].id, foreign.id, { name: 'Defect' })

    expect(response.status).toBe(404)
    expect(db.taskTemplates.find(({ id }) => id === foreign.id)?.name).toBe('Review')
  })

  test('answers 404 for a template of another workspace', async () => {
    const { users } = seedTemplate()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addTaskTemplate(addProject(otherId, 'FOR').id, 'Review')

    const response = await update(users[OWNER].id, foreign.id, { name: 'Defect' })

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { template } = seedTemplate()

    const response = await update(addUser('Stan').id, template.id, {
      name: 'Defect',
    })

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    const { template } = seedTemplate()

    const response = await request(server)
      .patch(taskTemplatesPath(`/${template.id}`))
      .send({ name: 'Defect' })

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { teamId, users } = seedTemplate()

    const old = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const template = addTaskTemplate(old.id, 'Bug')

    const response = await update(
      users[OWNER].id,
      template.id,
      { name: 'Defect' },
      'OLD',
    )

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
  })

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: ' ' }],
    ['points off the scale', { points: 4 }],
  ])('answers 400 for %s, and changes nothing', async (_label, body) => {
    const { users, template } = seedTemplate()

    const response = await update(users[OWNER].id, template.id, body)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
    expect(db.taskTemplates[0]?.name).toBe('Bug')
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedTemplate()

    const response = await update(users[OWNER].id, 'one', { name: 'Defect' })

    expect(response.status).toBe(400)
  })
})
