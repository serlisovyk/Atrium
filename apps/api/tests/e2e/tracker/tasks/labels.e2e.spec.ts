import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  errorResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG, UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { labelsPath } from '@tests/support/paths/labels'
import { tasksPath, trashPath } from '@tests/support/paths/tasks'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import {
  addTask,
  addTaskLabel,
  seedTaskProject,
  taskEventsOf,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seed() {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[0]?.id ?? '',
    seeded.users[OWNER].id,
  )

  const bug = addLabel(seeded.project.id, 'bug')
  const design = addLabel(seeded.project.id, 'design')
  const docs = addLabel(seeded.project.id, 'docs')

  return { ...seeded, task, bug, design, docs }
}

function update(userId: string, body: object, number = 1) {
  return sendAs(
    server,
    jwtService,
    'patch',
    userId,
    tasksPath(PROJECT_KEY, TEAM_SLUG, `/${number}`),
    body,
  )
}

function create(userId: string, body: object) {
  return sendAs(server, jwtService, 'post', userId, tasksPath(), body)
}

function storedLabelIds(taskId: string) {
  return db.taskLabels
    .filter((row) => row.taskId === taskId)
    .map(({ labelId }) => labelId)
    .toSorted()
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the labels of a task', () => {
  test('a task without labels has an empty labelIds in every answer', async () => {
    const { users } = seed()

    const open = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )
    const list = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(),
    )
    const board = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      '/api/v1/workspaces/team/projects/WEB/board',
    )

    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([])
    expect(tasksResponseSchema.parse(list.body).tasks[0]?.labelIds).toEqual([])
    expect(boardResponseSchema.parse(board.body).tasks[0]?.labelIds).toEqual([])
  })

  test('a new task has no labels', async () => {
    const { users } = seed()

    const response = await sendAs(
      server,
      jwtService,
      'post',
      users[OWNER].id,
      tasksPath(),
      { title: 'Fresh' },
    )

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([])
  })

  test('the open task, the list and the board show the labels it has', async () => {
    const { users, task, bug, design } = seed()

    addTaskLabel(task.id, design.id)
    addTaskLabel(task.id, bug.id)

    const expected = [bug.id, design.id].toSorted()

    const owner = users[OWNER].id

    const open = await sendAs(
      server,
      jwtService,
      'get',
      owner,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )
    const list = await sendAs(server, jwtService, 'get', owner, tasksPath())
    const board = await sendAs(
      server,
      jwtService,
      'get',
      owner,
      '/api/v1/workspaces/team/projects/WEB/board',
    )

    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual(expected)
    expect(tasksResponseSchema.parse(list.body).tasks[0]?.labelIds).toEqual(expected)
    expect(boardResponseSchema.parse(board.body).tasks[0]?.labelIds).toEqual(
      expected,
    )
  })

  test('PATCH sets the labels of a task and answers with them', async () => {
    const { users, task, bug, design } = seed()

    const response = await update(users[MEMBER].id, {
      labelIds: [design.id, bug.id],
    })

    expect(response.status).toBe(200)
    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual(
      [bug.id, design.id].toSorted(),
    )
    expect(storedLabelIds(task.id)).toEqual([bug.id, design.id].toSorted())
  })

  test.each([OWNER, ADMIN, MEMBER])('lets a %s set the labels', async (role) => {
    const { users, task, bug } = seed()

    const response = await update(users[role].id, { labelIds: [bug.id] })

    expect(response.status).toBe(200)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('replaces the whole set', async () => {
    const { users, task, bug, design, docs } = seed()

    addTaskLabel(task.id, bug.id)
    addTaskLabel(task.id, design.id)

    const response = await update(users[OWNER].id, {
      labelIds: [design.id, docs.id],
    })

    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual(
      [design.id, docs.id].toSorted(),
    )
    expect(storedLabelIds(task.id)).toEqual([design.id, docs.id].toSorted())
  })

  test('an empty list takes every label off', async () => {
    const { users, task, bug, design } = seed()

    addTaskLabel(task.id, bug.id)
    addTaskLabel(task.id, design.id)

    const response = await update(users[OWNER].id, { labelIds: [] })

    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([])
    expect(storedLabelIds(task.id)).toEqual([])
  })

  test('a label named twice counts once', async () => {
    const { users, task, bug } = seed()

    const response = await update(users[OWNER].id, { labelIds: [bug.id, bug.id] })

    expect(response.status).toBe(200)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('the same set changes nothing', async () => {
    const { users, task, bug } = seed()

    addTaskLabel(task.id, bug.id)

    const response = await update(users[OWNER].id, { labelIds: [bug.id] })

    expect(response.status).toBe(200)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('sets the labels together with the other fields in one request', async () => {
    const { users, task, bug } = seed()

    const response = await update(users[OWNER].id, {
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
    const { users, task, bug } = seed()

    addTaskLabel(task.id, bug.id)

    const response = await update(users[OWNER].id, { title: 'Renamed' })

    expect(taskResponseSchema.parse(response.body).task.labelIds).toEqual([bug.id])
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('only the labels of the task are touched', async () => {
    const { users, project, statuses, task, bug, design } = seed()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskLabel(other.id, design.id)

    await update(users[OWNER].id, { labelIds: [bug.id] })

    expect(storedLabelIds(other.id)).toEqual([design.id])
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('answers 403 to a guest, an assignee too, and changes nothing', async () => {
    const { users, project, task, bug } = seed()

    addProjectGuest(project, users[GUEST].id)

    task.assigneeId = users[GUEST].id

    const response = await update(users[GUEST].id, { labelIds: [bug.id] })

    const withStatus = await update(users[GUEST].id, {
      statusId: task.statusId,
      labelIds: [bug.id],
    })

    expect(response.status).toBe(403)
    expect(withStatus.status).toBe(403)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 400 for an id that is not a label, and changes nothing', async () => {
    const { users, task, bug, design } = seed()

    addTaskLabel(task.id, design.id)

    const response = await update(users[OWNER].id, {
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
    const { teamId, users, task } = seed()

    const other = addProject(teamId, 'OTH')

    const foreign = addLabel(other.id, 'foreign')

    const response = await update(users[OWNER].id, { labelIds: [foreign.id] })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(storedLabelIds(task.id)).toEqual([])
  })

  test('answers 400 for a label of another workspace', async () => {
    const { users, task } = seed()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addLabel(addProject(otherId, 'FOR').id, 'foreign')

    const response = await update(users[OWNER].id, { labelIds: [foreign.id] })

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
    const { users } = seed()

    const response = await update(users[OWNER].id, body)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and changes nothing', async () => {
    const { teamId, users, bug } = seed()

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addTask(archived, db.statuses[0]?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      tasksPath('OLD', TEAM_SLUG, '/1'),
      { labelIds: [bug.id] },
    )

    expect(response.status).toBe(409)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace, and changes nothing', async () => {
    const { bug } = seed()

    const response = await update(addUser('Stan').id, { labelIds: [bug.id] })

    expect(response.status).toBe(404)
    expect(db.taskLabels).toHaveLength(0)
  })
})

describe('the labels of a new task', () => {
  test('POST creates the task with the labels it names and answers with them', async () => {
    const { users, bug, design } = seed()

    const response = await create(users[MEMBER].id, {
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
    const { users, bug } = seed()

    const response = await create(users[OWNER].id, {
      title: 'Fresh',
      labelIds: [bug.id, bug.id],
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(storedLabelIds(task.id)).toEqual([bug.id])
  })

  test('an empty list or no list gives a task without labels', async () => {
    const { users } = seed()

    const empty = await create(users[OWNER].id, { title: 'A', labelIds: [] })
    const none = await create(users[OWNER].id, { title: 'B' })

    expect(taskResponseSchema.parse(empty.body).task.labelIds).toEqual([])
    expect(taskResponseSchema.parse(none.body).task.labelIds).toEqual([])
    expect(db.taskLabels).toHaveLength(0)
  })

  test('the open task shows the labels it was created with', async () => {
    const { users, bug } = seed()

    await create(users[OWNER].id, { title: 'Fresh', labelIds: [bug.id] })

    const open = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'),
    )

    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([bug.id])
  })

  test('the history of the new task holds only its creation', async () => {
    const { users, bug } = seed()

    const response = await create(users[OWNER].id, {
      title: 'Fresh',
      labelIds: [bug.id],
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual(['created'])
  })

  test('answers 400 for an id that is not a label, and creates nothing', async () => {
    const { users, bug } = seed()

    const response = await create(users[OWNER].id, {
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
    const { teamId, users } = seed()

    const foreign = addLabel(addProject(teamId, 'OTH').id, 'foreign')

    const response = await create(users[OWNER].id, {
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
    const { users, project, bug } = seed()

    addProjectGuest(project, users[GUEST].id)

    const response = await create(users[GUEST].id, {
      title: 'Fresh',
      labelIds: [bug.id],
    })

    expect(response.status).toBe(403)
    expect(db.tasks).toHaveLength(1)
    expect(db.taskLabels).toHaveLength(0)
  })

  test('answers 400 for labelIds that are not uuids', async () => {
    const { users } = seed()

    const response = await create(users[OWNER].id, {
      title: 'Fresh',
      labelIds: ['bug'],
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
  })
})

describe('deleting a label', () => {
  test('takes it off the tasks that had it, and writes no history', async () => {
    const { users, project, statuses, task, bug, design } = seed()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskLabel(task.id, bug.id)
    addTaskLabel(task.id, design.id)
    addTaskLabel(other.id, bug.id)

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[MEMBER].id,
      labelsPath(`/${bug.id}`),
    )

    expect(response.status).toBe(204)
    expect(storedLabelIds(task.id)).toEqual([design.id])
    expect(storedLabelIds(other.id)).toEqual([])
    expect(taskEventsOf(task.id)).toEqual([])
    expect(taskEventsOf(other.id)).toEqual([])
  })

  test('is not blocked by a task that holds the label', async () => {
    const { users, task, bug } = seed()

    addTaskLabel(task.id, bug.id)

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      labelsPath(`/${bug.id}`),
    )

    expect(response.status).toBe(204)
    expect(db.labels.map(({ id }) => id)).not.toContain(bug.id)
  })

  test('a task deleted for good takes its label rows with it', async () => {
    const { users, task, bug } = seed()

    addTaskLabel(task.id, bug.id)

    task.deletedAt = new Date()

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      trashPath('/1'),
    )

    expect(response.status).toBe(204)
    expect(db.taskLabels).toHaveLength(0)
    expect(db.labels).toHaveLength(3)
  })
})
