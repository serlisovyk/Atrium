import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  taskTemplatesResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import {
  createFromTemplate,
  seedBugTemplate,
  TITLE,
} from '@tests/support/domain/task-from-template'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTaskTemplate } from '@tests/support/seed/task-templates'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/task-templates/:id/tasks', () => {
  test('answers 400 for a title that is too long with the prefix, and makes nothing', async () => {
    const { users, template } = seedBugTemplate()

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
      title: 't'.repeat(200),
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual({ title: 'TOO_LONG' })
    expect(db.tasks).toHaveLength(0)
  })

  test('accepts a title that fits exactly with the prefix', async () => {
    const { users, template } = seedBugTemplate()

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
      title: 't'.repeat(200 - 'Bug: '.length),
    })

    expect(response.status).toBe(201)
  })

  test('answers 400 labelIds INVALID for a label of another project, and makes nothing', async () => {
    const { teamId, users, template } = seedBugTemplate()

    const foreign = addLabel(addProject(teamId, 'OTH').id, 'bug')

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
      ...TITLE,
      labelIds: [foreign.id],
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(db.tasks).toHaveLength(0)
  })

  test('leaves a label that was deleted off the task', async () => {
    const { users, label, template } = seedBugTemplate()

    const deleteResponse = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    const response = await createFromTemplate(api, users[OWNER].id, template.id)

    expect(deleteResponse.status).toBe(204)
    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([])
    expect(db.taskTemplateLabels).toHaveLength(0)
  })

  test('does not change the template', async () => {
    const { users, template } = seedBugTemplate()

    await createFromTemplate(api, users[OWNER].id, template.id, {
      ...TITLE,
      priority: 'low',
      labelIds: [],
    })

    const listed = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().taskTemplates())

    expect(
      taskTemplatesResponseSchema.parse(listed.body).templates[0],
    ).toMatchObject({
      priority: 'high',
      points: 3,
    })
    expect(db.taskTemplateLabels).toHaveLength(1)
  })

  test('answers 403 FORBIDDEN to a guest, even one added to the project', async () => {
    const { users, project, template } = seedBugTemplate()

    addProjectGuest(project, users[GUEST].id)

    const response = await createFromTemplate(api, users[GUEST].id, template.id)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a template that does not exist', async () => {
    const { users } = seedBugTemplate()

    const response = await createFromTemplate(api, users[OWNER].id, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a template of another project, and makes nothing', async () => {
    const { teamId, users } = seedBugTemplate()

    const foreign = addTaskTemplate(addProject(teamId, 'OTH').id, 'Review')

    const response = await createFromTemplate(api, users[OWNER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a template of another workspace', async () => {
    const { users } = seedBugTemplate()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addTaskTemplate(addProject(otherId, 'FOR').id, 'Review')

    const response = await createFromTemplate(api, users[OWNER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { template } = seedBugTemplate()

    const response = await createFromTemplate(api, addUser('Stan').id, template.id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    const { template } = seedBugTemplate()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().taskFromTemplate(template.id),
      TITLE,
    )

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and makes nothing', async () => {
    const { teamId, users } = seedBugTemplate()

    const old = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const template = addTaskTemplate(old.id, 'Old')

    const response = await createFromTemplate(
      api,
      users[OWNER].id,
      template.id,
      TITLE,
      'OLD',
    )

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.tasks).toHaveLength(0)
  })

  test.each([
    ['a missing title', {}],
    ['a blank title', { title: '  ' }],
    ['an unknown priority', { ...TITLE, priority: 'critical' }],
    ['points off the scale', { ...TITLE, points: 4 }],
    ['a label id that is not a uuid', { ...TITLE, labelIds: ['one'] }],
  ])('answers 400 for %s, and makes nothing', async (_label, body) => {
    const { users, template } = seedBugTemplate()

    const response = await createFromTemplate(
      api,
      users[OWNER].id,
      template.id,
      body,
    )

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 400 for a template id that is not a uuid', async () => {
    const { users } = seedBugTemplate()

    const response = await createFromTemplate(api, users[OWNER].id, 'one')

    expect(response.status).toBe(400)
  })
})
