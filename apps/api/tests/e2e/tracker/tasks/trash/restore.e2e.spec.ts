import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  taskDetailResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import {
  addTask,
  addTaskLink,
  seedTrash,
  taskEventsOf,
  TRASHED_AT,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function restore(userId: string, number = 1, path?: string) {
  return api
    .as(userId)
    .post(path ?? API_ROUTES.workspace().project().restoreTask(number))
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/restore', () => {
  test('brings the task back to the same status and the same rank, and answers it', async () => {
    const { users, trash } = seedTrash()

    const task = trash()

    const { statusId, rank } = task

    const response = await restore(users[OWNER].id, task.number)

    expect(response.status).toBe(200)
    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      id: task.id,
      statusId,
    })
    expect(task).toMatchObject({ rank, deletedAt: null, deletedById: null })
  })

  test('puts the task back where it stood on the board', async () => {
    const { users, trash, addLiveTask } = seedTrash()

    const first = addLiveTask()

    const middle = trash()

    const last = addLiveTask()

    await restore(users[OWNER].id, middle.number)

    const board = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    expect(boardResponseSchema.parse(board.body).tasks.map(({ id }) => id)).toEqual([
      first.id,
      middle.id,
      last.id,
    ])
  })

  test('restores the subtasks of the same deletion and leaves the one deleted earlier', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    const first = trash({ parentId: parent.id, deletedWithParent: true })

    const second = trash({ parentId: parent.id, deletedWithParent: true })

    const earlier = trash({
      parentId: parent.id,
      deletedAt: new Date('2026-12-01T00:00:00.000Z'),
    })

    const response = await restore(users[OWNER].id, parent.number)

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.subtaskProgress.total).toBe(2)
    expect([parent, first, second].map(({ deletedAt }) => deletedAt)).toEqual([
      null,
      null,
      null,
    ])
    expect(
      [first, second].map(({ deletedWithParent }) => deletedWithParent),
    ).toEqual([false, false])
    expect(earlier.deletedAt).toEqual(new Date('2026-12-01T00:00:00.000Z'))
  })

  test('adds a restored event to the history of the task only', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    const child = trash({ parentId: parent.id })

    await restore(users[ADMIN].id, parent.number)

    expect(taskEventsOf(parent.id)).toEqual([
      { type: 'restored', actorId: users[ADMIN].id, before: null, after: null },
    ])
    expect(taskEventsOf(child.id)).toEqual([])
  })

  test('brings back the links of the task', async () => {
    const { users, trash, addLiveTask } = seedTrash()

    const blocker = trash()

    const blocked = addLiveTask()

    addTaskLink(blocker.id, blocked.id, 'blocks', users[OWNER].id)

    await restore(users[OWNER].id, blocker.number)

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(blocked.number))

    const { task, links } = taskDetailResponseSchema.parse(response.body)

    expect(links.blockedBy).toHaveLength(1)
    expect(task.isBlocked).toBe(true)
  })

  test('brings a subtask back into the progress of its parent', async () => {
    const { users, trash, addLiveTask } = seedTrash()

    const parent = addLiveTask()

    const child = trash({ parentId: parent.id })

    const response = await restore(users[OWNER].id, child.number)

    expect(response.status).toBe(200)
    expect(child.deletedAt).toBeNull()

    const opened = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks(parent.number))

    expect(taskDetailResponseSchema.parse(opened.body).task.subtaskProgress).toEqual(
      { done: 0, total: 1 },
    )
  })

  test.each(['another sprint', 'no sprint'])(
    'brings a subtask back into the sprint of its parent, moved to %s meanwhile',
    async (place) => {
      const { users, project, trash, addLiveTask } = seedTrash()

      const first = addSprint(project)

      const sprintId = place === 'no sprint' ? null : addSprint(project).id

      const parent = addLiveTask({ sprintId })

      const child = trash({ parentId: parent.id, sprintId: first.id })

      const sibling = addLiveTask({ parentId: parent.id, sprintId: first.id })

      const response = await restore(users[OWNER].id, child.number)

      expect(taskResponseSchema.parse(response.body).task.sprintId).toBe(sprintId)
      expect(taskEventsOf(child.id)).toContainEqual({
        type: 'sprint_changed',
        actorId: users[OWNER].id,
        before: { sprintId: first.id },
        after: { sprintId },
      })
      expect(sibling.sprintId).toBe(first.id)
    },
  )

  test('answers 409 PARENT_IN_TRASH for a subtask whose parent is in the trash', async () => {
    const { users, trash } = seedTrash()

    const parent = trash()

    const child = trash({ parentId: parent.id })

    const response = await restore(users[OWNER].id, child.number)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PARENT_IN_TRASH')
    expect(child.deletedAt).toEqual(TRASHED_AT)
  })

  test('lets a member restore a task they created, and an owner and an admin any', async () => {
    const { users, trash } = seedTrash()

    const own = trash({ creatorId: users[MEMBER].id })

    const foreign = trash()

    const byMember = await restore(users[MEMBER].id, own.number)

    const byAdmin = await restore(users[ADMIN].id, foreign.number)

    expect(byMember.status).toBe(200)
    expect(byAdmin.status).toBe(200)
  })

  test('answers 403 to a member for a task of someone else, and to a guest', async () => {
    const { users, project, trash } = seedTrash()

    const task = trash()

    addProjectGuest(project, users[GUEST].id)

    const byMember = await restore(users[MEMBER].id, task.number)

    const byGuest = await restore(users[GUEST].id, task.number)

    expect(byMember.status).toBe(403)
    expect(byGuest.status).toBe(403)
    expect(errorCodeOf(byMember)).toBe('FORBIDDEN')
    expect(task.deletedAt).toEqual(TRASHED_AT)
  })

  test('answers 404 for a task that is not in the trash, and for a number the project does not have', async () => {
    const { users, addLiveTask } = seedTrash()

    const task = addLiveTask()

    const active = await restore(users[OWNER].id, task.number)

    const unknown = await restore(users[OWNER].id, 99)

    expect(active.status).toBe(404)
    expect(unknown.status).toBe(404)
    expect(taskEventsOf(task.id)).toEqual([])
  })

  test('answers 404 to a guest who is not added to the project, and to someone outside the workspace', async () => {
    const { users, trash } = seedTrash()

    const task = trash()

    const guest = await restore(users[GUEST].id, task.number)

    const stranger = await restore(addUser('Stan').id, task.number)

    expect(guest.status).toBe(404)
    expect(stranger.status).toBe(404)
    expect(task.deletedAt).toEqual(TRASHED_AT)
  })

  test('answers 404 for a task of another project with the same number', async () => {
    const { teamId, users, trash } = seedTrash()

    trash()

    addProject(teamId, 'OTH')

    const response = await restore(
      users[OWNER].id,
      1,
      API_ROUTES.workspace().project('OTH').restoreTask(1),
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace, even for its owner', async () => {
    const { users, trash } = seedTrash()

    const task = trash()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await restore(
      users[OWNER].id,
      task.number,
      API_ROUTES.workspace('other').project().restoreTask(task.number),
    )

    expect(response.status).toBe(404)
    expect(task.deletedAt).toEqual(TRASHED_AT)
  })

  test('answers 409 PROJECT_ARCHIVED, and restores nothing', async () => {
    const { teamId, users } = seedTrash()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archivedProject.id, ['backlog'])

    const task = addTask(archivedProject, status?.id ?? '', users[OWNER].id, {
      deletedAt: TRASHED_AT,
    })

    const response = await restore(
      users[OWNER].id,
      task.number,
      API_ROUTES.workspace().project('OLD').restoreTask(task.number),
    )

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.tasks.every(({ deletedAt }) => deletedAt !== null)).toBe(true)
  })

  test('answers 400 for a number that is not a positive integer', async () => {
    const { users } = seedTrash()

    const response = await restore(users[OWNER].id, 0)

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTrash()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().restoreTask(1),
    )

    expect(response.status).toBe(401)
  })
})
