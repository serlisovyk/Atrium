import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import {
  createFromTemplate,
  seedBugTemplate,
  TITLE,
} from '@tests/support/domain/task-from-template'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addLabel } from '@tests/support/seed/projects'
import { addTaskTemplate } from '@tests/support/seed/task-templates'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/task-templates/:id/tasks', () => {
  test('makes a task with the prefixed title and every field of the template in one request', async () => {
    const { users, label, template } = seedBugTemplate()

    const response = await createFromTemplate(api, users[MEMBER].id, template.id)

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

    const response = await createFromTemplate(api, users[role].id, template.id)

    expect(response.status).toBe(201)
  })

  test('puts the task in the first status of the project, as a plain create does', async () => {
    const { users, statuses, template } = seedBugTemplate()

    const response = await createFromTemplate(api, users[OWNER].id, template.id)

    expect(taskResponseSchema.parse(response.body).task.statusId).toBe(
      statuses[0]?.id,
    )
  })

  test('writes the history of a new task and of its labels', async () => {
    const { users, label, template } = seedBugTemplate()

    const response = await createFromTemplate(api, users[OWNER].id, template.id)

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

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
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

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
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

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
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

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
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

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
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

    const response = await createFromTemplate(api, users[OWNER].id, template.id, {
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
})
