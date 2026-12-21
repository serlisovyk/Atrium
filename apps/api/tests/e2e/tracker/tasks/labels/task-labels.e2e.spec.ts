import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  errorResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import {
  seedLabelledTask,
  storedLabelIds,
  updateTask,
} from '@tests/support/domain/task-labels'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTask, addTaskLabel, taskEventsOf } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number, the labels of a task', () => {
  test('a task without labels has an empty labelIds in every answer', async () => {
    const { users } = seedLabelledTask()

    const open = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(1))
    const list = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks())
    const board = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([])
    expect(tasksResponseSchema.parse(list.body).tasks[0]?.labelIds).toEqual([])
    expect(boardResponseSchema.parse(board.body).tasks[0]?.labelIds).toEqual([])
  })

  test('a new task has no labels', async () => {
    const { users } = seedLabelledTask()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().tasks(), { title: 'Fresh' })

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([])
  })

  test('the open task, the list and the board show the labels it has', async () => {
    const { users, task, bug, design } = seedLabelledTask()

    addTaskLabel(task.id, design.id)
    addTaskLabel(task.id, bug.id)

    const expected = [bug.id, design.id].toSorted()

    const owner = users[OWNER].id

    const open = await api.as(owner).get(API_ROUTES.workspace().project().tasks(1))
    const list = await api.as(owner).get(API_ROUTES.workspace().project().tasks())
    const board = await api.as(owner).get(API_ROUTES.workspace().project().board)

    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual(expected)
    expect(tasksResponseSchema.parse(list.body).tasks[0]?.labelIds).toEqual(expected)
    expect(boardResponseSchema.parse(board.body).tasks[0]?.labelIds).toEqual(
      expected,
    )
  })

  test('PATCH sets the labels of a task and answers with them', async () => {
    const { users, task, bug, design } = seedLabelledTask()

    const response = await updateTask(api, users[MEMBER].id, {
      labelIds: [design.id, bug.id],
    })

    expect(response.status).toBe(200)
    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual(
      [bug.id, design.id].toSorted(),
    )
    expect(storedLabelIds(task.id)).toEqual([bug.id, design.id].toSorted())
  })

  test.each([OWNER, ADMIN, MEMBER])('lets a %s set the labels', async (role) => {
    const { users, task, bug } = seedLabelledTask()

    const response = await updateTask(api, users[role].id, { labelIds: [bug.id] })

    expect(response.status).toBe(200)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('replaces the whole set', async () => {
    const { users, task, bug, design, docs } = seedLabelledTask()

    addTaskLabel(task.id, bug.id)
    addTaskLabel(task.id, design.id)

    const response = await updateTask(api, users[OWNER].id, {
      labelIds: [design.id, docs.id],
    })

    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual(
      [design.id, docs.id].toSorted(),
    )
    expect(storedLabelIds(task.id)).toEqual([design.id, docs.id].toSorted())
  })

  test('an empty list takes every label off', async () => {
    const { users, task, bug, design } = seedLabelledTask()

    addTaskLabel(task.id, bug.id)
    addTaskLabel(task.id, design.id)

    const response = await updateTask(api, users[OWNER].id, { labelIds: [] })

    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([])
    expect(storedLabelIds(task.id)).toEqual([])
  })

  test('a label named twice counts once', async () => {
    const { users, task, bug } = seedLabelledTask()

    const response = await updateTask(api, users[OWNER].id, {
      labelIds: [bug.id, bug.id],
    })

    expect(response.status).toBe(200)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('the same set changes nothing', async () => {
    const { users, task, bug } = seedLabelledTask()

    addTaskLabel(task.id, bug.id)

    const response = await updateTask(api, users[OWNER].id, { labelIds: [bug.id] })

    expect(response.status).toBe(200)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('sets the labels together with the other fields in one request', async () => {
    const { users, task, bug } = seedLabelledTask()

    const response = await updateTask(api, users[OWNER].id, {
      title: 'Renamed',
      labelIds: [bug.id],
    })

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      title: 'Renamed',
      labelIds: [bug.id],
    })
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('leaves the labels alone when the body does not name them', async () => {
    const { users, task, bug } = seedLabelledTask()

    addTaskLabel(task.id, bug.id)

    const response = await updateTask(api, users[OWNER].id, { title: 'Renamed' })

    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([bug.id])
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('only the labels of the task are touched', async () => {
    const { users, project, statuses, task, bug, design } = seedLabelledTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskLabel(other.id, design.id)

    await updateTask(api, users[OWNER].id, { labelIds: [bug.id] })

    expect(storedLabelIds(other.id)).toEqual([design.id])
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('answers 403 to a guest, an assignee too, and changes nothing', async () => {
    const { users, project, task, bug } = seedLabelledTask()

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await updateTask(api, users[GUEST].id, { labelIds: [bug.id] })

    const withStatus = await updateTask(api, users[GUEST].id, {
      statusId: task.statusId,
      labelIds: [bug.id],
    })

    expect(response.status).toBe(403)
    expect(withStatus.status).toBe(403)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 400 for an id that is not a label, and changes nothing', async () => {
    const { users, task, bug, design } = seedLabelledTask()

    addTaskLabel(task.id, design.id)

    const response = await updateTask(api, users[OWNER].id, {
      title: 'Renamed',
      labelIds: [bug.id, UNKNOWN_ID],
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.details).toEqual({ labelIds: 'INVALID' })
    expect(storedLabelIds(task.id)).toEqual([design.id])
    expect(db.tasks[0]?.title).not.toBe('Renamed')
    expect(taskEventsOf(task.id)).toEqual([])
  })

  test('answers 400 for a label of another project of the workspace', async () => {
    const { teamId, users, task } = seedLabelledTask()

    const other = addProject(teamId, 'OTH')

    const foreign = addLabel(other.id, 'foreign')

    const response = await updateTask(api, users[OWNER].id, {
      labelIds: [foreign.id],
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(storedLabelIds(task.id)).toEqual([])
  })

  test('answers 400 for a label of another workspace', async () => {
    const { users, task } = seedLabelledTask()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addLabel(addProject(otherId, 'FOR').id, 'foreign')

    const response = await updateTask(api, users[OWNER].id, {
      labelIds: [foreign.id],
    })

    expect(response.status).toBe(400)
    expect(storedLabelIds(task.id)).toEqual([])
  })

  test.each([
    ['ids that are not uuids', { labelIds: ['bug'] }],
    ['null', { labelIds: null }],
    ['a string', { labelIds: 'bug' }],
    [
      'more than 100 ids',
      { labelIds: Array.from({ length: 101 }, () => crypto.randomUUID()) },
    ],
  ])('answers 400 for labelIds as %s', async (_label, body) => {
    const { users } = seedLabelledTask()

    const response = await updateTask(api, users[OWNER].id, body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and changes nothing', async () => {
    const { teamId, users, bug } = seedLabelledTask()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addTask(archivedProject, db.statuses[0]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project('OLD').tasks(1), { labelIds: [bug.id] })

    expect(response.status).toBe(409)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace, and changes nothing', async () => {
    const { bug } = seedLabelledTask()

    const response = await updateTask(api, addUser('Stan').id, {
      labelIds: [bug.id],
    })

    expect(response.status).toBe(404)
    expect(db.taskLabels).toHaveLength(0)
  })
})
