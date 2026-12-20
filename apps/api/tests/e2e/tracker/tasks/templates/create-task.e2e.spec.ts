import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  taskTemplatesResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { labelsPath } from '@tests/support/paths/labels'
import { taskTemplatesPath } from '@tests/support/paths/task-templates'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import {
  addTaskTemplate,
  addTaskTemplateLabel,
} from '@tests/support/seed/task-templates'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const TITLE = { title: 'Login fails' }

let app: INestApplication
let jwtService: JwtService
let server: App

function seedBugTemplate() {
  const seeded = seedTaskProject()

  const label = addLabel(seeded.project.id, 'bug')

  const template = addTaskTemplate(seeded.project.id, 'Bug', {
    titlePrefix: 'Bug:',
    description: 'Steps to reproduce',
    priority: 'high',
    estimateMinutes: 60,
    points: 3,
  })

  addTaskTemplateLabel(template.id, label.id)

  return { ...seeded, label, template }
}

function createFromTemplate(
  userId: string,
  templateId: string,
  body: object = TITLE,
  key = PROJECT_KEY,
) {
  const path = taskTemplatesPath(`/${templateId}/tasks`, key)

  return sendAs(server, jwtService, 'post', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/task-templates/:id/tasks', () => {
  test('makes a task with the prefixed title and every field of the template in one request', async () => {
    const { users, label, template } = seedBugTemplate()

    const response = await createFromTemplate(users[MEMBER].id, template.id)

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(task).toMatchObject({
      key: 'WEB-1',
      title: 'Bug: Login fails',
      description: 'Steps to reproduce',
      priority: 'high',
      estimateMinutes: 60,
      points: 3,
      labelIds: [label.id],
      creatorId: users[MEMBER].id,
      assigneeId: null,
      dueDate: null,
      sprintId: null,
      parentId: null,
    })
    expect(db.tasks).toHaveLength(1)
    expect(db.taskLabels).toEqual([{ taskId: task.id, labelId: label.id }])
  })

  test.each([OWNER, ADMIN, MEMBER])('lets the %s make a task', async (role) => {
    const { users, template } = seedBugTemplate()

    const response = await createFromTemplate(users[role].id, template.id)

    expect(response.status).toBe(201)
  })

  test('puts the task in the first status of the project, as a plain create does', async () => {
    const { users, statuses, template } = seedBugTemplate()

    const response = await createFromTemplate(users[OWNER].id, template.id)

    expect(taskResponseSchema.parse(response.body).task.statusId).toBe(
      statuses[0]?.id,
    )
  })

  test('writes the history of a new task and of its labels', async () => {
    const { users, label, template } = seedBugTemplate()

    const response = await createFromTemplate(users[OWNER].id, template.id)

    const { task } = taskResponseSchema.parse(response.body)

    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual([
      'created',
      'labels_changed',
    ])
    expect(db.taskLabels[0]?.labelId).toBe(label.id)
  })

  test('uses the title as it is when the template has no prefix', async () => {
    const { users, project } = seedTaskProject()

    const template = addTaskTemplate(project.id, 'Review')

    const response = await createFromTemplate(users[OWNER].id, template.id, {
      title: '  Review the plan  ',
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(task).toMatchObject({
      title: 'Review the plan',
      description: '',
      priority: 'none',
      estimateMinutes: null,
      points: null,
      labelIds: [],
    })
    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual(['created'])
  })

  test('lets the fields of the request win over the fields of the template', async () => {
    const { users, project, template } = seedBugTemplate()

    const other = addLabel(project.id, 'ui')

    const response = await createFromTemplate(users[OWNER].id, template.id, {
      ...TITLE,
      description: 'Mine',
      priority: 'low',
      estimateMinutes: 30,
      points: 8,
      labelIds: [other.id],
    })

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      title: 'Bug: Login fails',
      description: 'Mine',
      priority: 'low',
      estimateMinutes: 30,
      points: 8,
      labelIds: [other.id],
    })
  })

  test('lets a sent null and an empty list clear what the template sets', async () => {
    const { users, template } = seedBugTemplate()

    const response = await createFromTemplate(users[OWNER].id, template.id, {
      ...TITLE,
      description: '',
      estimateMinutes: null,
      points: null,
      labelIds: [],
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(task).toMatchObject({
      description: '',
      estimateMinutes: null,
      points: null,
      labelIds: [],
      priority: 'high',
    })
    expect(db.taskLabels).toHaveLength(0)
    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual(['created'])
  })

  test('takes the status, the assignee and the due date from the request', async () => {
    const { users, statuses, template } = seedBugTemplate()

    const response = await createFromTemplate(users[OWNER].id, template.id, {
      ...TITLE,
      statusId: statuses[2]?.id,
      assigneeId: users[MEMBER].id,
      dueDate: '2026-12-31',
    })

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      statusId: statuses[2]?.id,
      assigneeId: users[MEMBER].id,
      dueDate: '2026-12-31',
    })
  })

  test('answers 422 NOT_FOR_SUBTASK for a template with points and a parent, and makes nothing', async () => {
    const { users, project, statuses, template } = seedBugTemplate()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await createFromTemplate(users[OWNER].id, template.id, {
      ...TITLE,
      parentId: parent.id,
    })

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe('NOT_FOR_SUBTASK')
    expect(db.tasks).toHaveLength(1)
  })

  test('makes a subtask from a template when the request drops the points', async () => {
    const { users, project, statuses, template } = seedBugTemplate()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await createFromTemplate(users[OWNER].id, template.id, {
      ...TITLE,
      parentId: parent.id,
      points: null,
    })

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      parentId: parent.id,
      points: null,
    })
  })

  test('answers 400 for a title that is too long with the prefix, and makes nothing', async () => {
    const { users, template } = seedBugTemplate()

    const response = await createFromTemplate(users[OWNER].id, template.id, {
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

    const response = await createFromTemplate(users[OWNER].id, template.id, {
      title: 't'.repeat(200 - 'Bug: '.length),
    })

    expect(response.status).toBe(201)
  })

  test('answers 400 labelIds INVALID for a label of another project, and makes nothing', async () => {
    const { teamId, users, template } = seedBugTemplate()

    const foreign = addLabel(addProject(teamId, 'OTH').id, 'bug')

    const response = await createFromTemplate(users[OWNER].id, template.id, {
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

    const deleted = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      labelsPath(`/${label.id}`),
    )

    const response = await createFromTemplate(users[OWNER].id, template.id)

    expect(deleted.status).toBe(204)
    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([])
    expect(db.taskTemplateLabels).toHaveLength(0)
  })

  test('does not change the template', async () => {
    const { users, template } = seedBugTemplate()

    await createFromTemplate(users[OWNER].id, template.id, {
      ...TITLE,
      priority: 'low',
      labelIds: [],
    })

    const listed = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      taskTemplatesPath(),
    )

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

    const response = await createFromTemplate(users[GUEST].id, template.id)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a template that does not exist', async () => {
    const { users } = seedBugTemplate()

    const response = await createFromTemplate(users[OWNER].id, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a template of another project, and makes nothing', async () => {
    const { teamId, users } = seedBugTemplate()

    const foreign = addTaskTemplate(addProject(teamId, 'OTH').id, 'Review')

    const response = await createFromTemplate(users[OWNER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a template of another workspace', async () => {
    const { users } = seedBugTemplate()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addTaskTemplate(addProject(otherId, 'FOR').id, 'Review')

    const response = await createFromTemplate(users[OWNER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { template } = seedBugTemplate()

    const response = await createFromTemplate(addUser('Stan').id, template.id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    const { template } = seedBugTemplate()

    const response = await request(server)
      .post(taskTemplatesPath(`/${template.id}/tasks`))
      .send(TITLE)

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and makes nothing', async () => {
    const { teamId, users } = seedBugTemplate()

    const old = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const template = addTaskTemplate(old.id, 'Old')

    const response = await createFromTemplate(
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

    const response = await createFromTemplate(users[OWNER].id, template.id, body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 400 for a template id that is not a uuid', async () => {
    const { users } = seedBugTemplate()

    const response = await createFromTemplate(users[OWNER].id, 'one')

    expect(response.status).toBe(400)
  })
})
