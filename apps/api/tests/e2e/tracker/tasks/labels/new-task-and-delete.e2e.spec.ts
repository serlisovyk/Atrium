import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import {
  createTask,
  seedLabelledTask,
  storedLabelIds,
} from '@tests/support/domain/task-labels'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTask, addTaskLabel, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks, the labels of a new task', () => {
  test('POST creates the task with the labels it names and answers with them', async () => {
    const { users, bug, design } = seedLabelledTask()

    const response = await createTask(api, users[MEMBER].id, {
      title: 'Fresh',
      labelIds: [design.id, bug.id],
    })

    const { task } = taskResponseSchema.parse(response.body)

    const expected = [bug.id, design.id].toSorted()

    expect(response.status).toBe(201)
    expect(task.labelIds).toEqual(expected)
    expect(storedLabelIds(task.id)).toEqual(expected)
  })

  test('a label named twice counts once', async () => {
    const { users, bug } = seedLabelledTask()

    const response = await createTask(api, users[OWNER].id, {
      title: 'Fresh',
      labelIds: [bug.id, bug.id],
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('an empty list or no list gives a task without labels', async () => {
    const { users } = seedLabelledTask()

    const empty = await createTask(api, users[OWNER].id, {
      title: 'A',
      labelIds: [],
    })
    const none = await createTask(api, users[OWNER].id, { title: 'B' })

    expect(taskResponseSchema.parse(empty.body).task.labelIds).toEqual([])
    expect(taskResponseSchema.parse(none.body).task.labelIds).toEqual([])
    expect(db.taskLabels).toHaveLength(0)
  })

  test('the open task shows the labels it was created with', async () => {
    const { users, bug } = seedLabelledTask()

    await createTask(api, users[OWNER].id, { title: 'Fresh', labelIds: [bug.id] })

    const open = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(2))

    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([bug.id])
  })

  test('the history of the new task holds only its creation', async () => {
    const { users, bug } = seedLabelledTask()

    const response = await createTask(api, users[OWNER].id, {
      title: 'Fresh',
      labelIds: [bug.id],
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual(['created'])
  })

  test('answers 400 for an id that is not a label, and creates nothing', async () => {
    const { users, bug } = seedLabelledTask()

    const response = await createTask(api, users[OWNER].id, {
      title: 'Fresh',
      labelIds: [bug.id, UNKNOWN_ID],
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(db.tasks).toHaveLength(1)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 400 for a label of another project, and creates nothing', async () => {
    const { teamId, users } = seedLabelledTask()

    const foreign = addLabel(addProject(teamId, 'OTH').id, 'foreign')

    const response = await createTask(api, users[OWNER].id, {
      title: 'Fresh',
      labelIds: [foreign.id],
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(db.tasks).toHaveLength(1)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 403 to a guest, and creates nothing', async () => {
    const { users, project, bug } = seedLabelledTask()

    addProjectGuest(project, users[GUEST].id)

    const response = await createTask(api, users[GUEST].id, {
      title: 'Fresh',
      labelIds: [bug.id],
    })

    expect(response.status).toBe(403)
    expect(db.tasks).toHaveLength(1)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 400 for labelIds that are not uuids', async () => {
    const { users } = seedLabelledTask()

    const response = await createTask(api, users[OWNER].id, {
      title: 'Fresh',
      labelIds: ['bug'],
    })

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key/labels/:id, the tasks that held it', () => {
  test('takes it off the tasks that had it, and writes no history', async () => {
    const { users, project, statuses, task, bug, design } = seedLabelledTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskLabel(task.id, bug.id)
    addTaskLabel(task.id, design.id)
    addTaskLabel(other.id, bug.id)

    const response = await api
      .as(users[MEMBER].id)
      .delete(API_ROUTES.workspace().project().labels(bug.id))

    expect(response.status).toBe(204)
    expect(storedLabelIds(task.id)).toEqual([design.id])
    expect(storedLabelIds(other.id)).toEqual([])
    expect(taskEventsOf(task.id)).toEqual([])
    expect(taskEventsOf(other.id)).toEqual([])
  })

  test('is not blocked by a task that holds the label', async () => {
    const { users, task, bug } = seedLabelledTask()

    addTaskLabel(task.id, bug.id)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(bug.id))

    expect(response.status).toBe(204)
    expect(db.labels.map(({ id }) => id)).not.toContain(bug.id)
  })

  test('a task deleted for good takes its label rows with it', async () => {
    const { users, task, bug } = seedLabelledTask()

    addTaskLabel(task.id, bug.id)

    task.deletedAt = new Date()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().trash(1))

    expect(response.status).toBe(204)
    expect(db.taskLabels).toHaveLength(0)
    expect(db.labels).toHaveLength(3)
  })
})
