import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { createTask, TITLE } from '@tests/support/domain/create-task'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks', () => {
  test.each([
    ['a guest who was not added to the project', 'guest'],
    ['a user outside the workspace', 'stranger'],
    ['a user that does not exist', 'unknown'],
  ] as const)(
    'answers 422 INVALID_ASSIGNEE for %s, and stores nothing',
    async (_label, kind) => {
      const { users, project } = seedTaskProject()

      const assigneeIds = {
        guest: users[GUEST].id,
        stranger: addUser('Stan').id,
        unknown: UNKNOWN_ID,
      }

      const response = await createTask(api, users[OWNER].id, {
        ...TITLE,
        assigneeId: assigneeIds[kind],
      })

      expect(response.status).toBe(422)
      expect(errorCodeOf(response)).toBe('INVALID_ASSIGNEE')
      expect(db.tasks).toHaveLength(0)
      expect(project.taskCounter).toBe(0)
    },
  )

  test('creates a subtask of a task of the project', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await createTask(api, users[MEMBER].id, {
      ...TITLE,
      parentId: parent.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(task).toMatchObject({
      number: 2,
      parentId: parent.id,
      parentKey: 'WEB-1',
    })
  })

  test('answers 422 INVALID_PARENT for a subtask of a subtask', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const subtask = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      parentId: parent.id,
    })

    const response = await createTask(api, users[OWNER].id, {
      ...TITLE,
      parentId: subtask.id,
    })

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe('INVALID_PARENT')
    expect(db.tasks).toHaveLength(2)
  })

  test.each([
    ['a task of another project of the workspace', 'project'],
    ['a task of another workspace', 'workspace'],
    ['a task that does not exist', 'unknown'],
  ])('answers 422 INVALID_PARENT for %s as the parent', async (_label, where) => {
    const { teamId, users } = seedTaskProject()

    const { id: otherWorkspaceId } = addWorkspace('other')

    const otherProject = addProject(
      where === 'workspace' ? otherWorkspaceId : teamId,
      'OTH',
    )

    const [otherStatus] = addStatuses(otherProject.id, ['backlog', 'done'])

    const foreign = addTask(otherProject, otherStatus?.id ?? '', users[OWNER].id)

    const parentId = where === 'unknown' ? UNKNOWN_ID : foreign.id

    const response = await createTask(api, users[OWNER].id, { ...TITLE, parentId })

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe('INVALID_PARENT')
    expect(db.tasks).toHaveLength(1)
  })

  test.each([
    ['a missing title', { title: undefined }],
    ['a blank title', { title: '   ' }],
    ['an estimate that is not a multiple of 15', { estimateMinutes: 20 }],
    ['an estimate over 40 hours', { estimateMinutes: 2415 }],
    ['an unknown priority', { priority: 'normal' }],
    ['a due date that is not a date', { dueDate: '31.12.2026' }],
    ['an assignee that is not a uuid', { assigneeId: 'one' }],
    ['a parent that is not a uuid', { parentId: 'one' }],
  ])('answers 400 for %s', async (_label, change) => {
    const { users } = seedTaskProject()

    const response = await createTask(api, users[OWNER].id, { ...TITLE, ...change })

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 403 FORBIDDEN to a guest, even one added to the project', async () => {
    const { users, project } = seedTaskProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await createTask(api, users[GUEST].id)

    expect(response.status).toBe(403)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedTaskProject()

    const response = await createTask(api, addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedTaskProject()

    const response = await createTask(
      api,
      users[OWNER].id,
      TITLE,
      API_ROUTES.workspace().project('NOPE').tasks(),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace, even for its owner', async () => {
    const { users } = seedTaskProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const response = await createTask(
      api,
      users[OWNER].id,
      TITLE,
      API_ROUTES.workspace('other').project().tasks(),
    )

    expect(response.status).toBe(404)
    expect(db.tasks).toHaveLength(0)
  })

  test('answers 409 PROJECT_ARCHIVED, and stores nothing', async () => {
    const { teamId, users } = seedTaskProject()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addStatuses(archivedProject.id, ['backlog', 'done'])

    const response = await createTask(
      api,
      users[OWNER].id,
      TITLE,
      API_ROUTES.workspace().project('OLD').tasks(),
    )

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.tasks).toHaveLength(0)
    expect(archivedProject.taskCounter).toBe(0)
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().tasks(),
      TITLE,
    )

    expect(response.status).toBe(401)
  })
})
