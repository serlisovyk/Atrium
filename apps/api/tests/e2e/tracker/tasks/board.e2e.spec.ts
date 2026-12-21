import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { boardResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const DAY_MS = 24 * 60 * 60 * 1000

let app: INestApplication
let api: ApiClient

function daysAgo(days: number) {
  return new Date(Date.now() - days * DAY_MS)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/board', () => {
  test.each([OWNER, ADMIN, MEMBER])('gives the board to a %s', async (role) => {
    const { users, project, statuses } = seedTaskProject()

    const [backlog, unstarted] = statuses

    const first = addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[role].id)
      .get(API_ROUTES.workspace().project().board)

    const board = boardResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(board.statuses.map(({ id }) => id)).toEqual(statuses.map(({ id }) => id))
    expect(board.statuses[0]).toEqual({
      id: backlog?.id,
      name: backlog?.name,
      color: backlog?.color,
      category: 'backlog',
    })
    expect(board.tasks).toEqual([
      expect.objectContaining({
        id: first.id,
        key: 'WEB-1',
        statusId: unstarted?.id,
        subtaskProgress: { done: 0, total: 0 },
      }),
    ])
  })

  test('puts the statuses in board order and the tasks by rank', async () => {
    const { users, project, statuses } = seedTaskProject()

    const statusId = statuses[1]?.id ?? ''

    addTask(project, statusId, users[OWNER].id, { rank: 'V' })
    addTask(project, statusId, users[OWNER].id, { rank: 'H' })
    addTask(project, statusId, users[OWNER].id, { rank: 'M' })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.map(({ number }) => number)).toEqual([2, 3, 1])
  })

  test('never sends the rank', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    expect(response.body).not.toHaveProperty('tasks.0.rank')
    expect(response.body).not.toHaveProperty('statuses.0.rank')
  })

  test('answers empty columns for a project without tasks', async () => {
    const { users, statuses } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    const board = boardResponseSchema.parse(response.body)

    expect(board.statuses).toHaveLength(statuses.length)
    expect(board.tasks).toEqual([])
  })

  test('leaves out a done or canceled task closed more than 14 days ago', async () => {
    const { users, project, statuses } = seedTaskProject()

    const [, unstarted, , done, canceled] = statuses

    const open = addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const recentlyDone = addTask(project, done?.id ?? '', users[OWNER].id, {
      closedAt: daysAgo(13),
    })

    const recentlyCanceled = addTask(project, canceled?.id ?? '', users[OWNER].id, {
      closedAt: daysAgo(1),
    })

    addTask(project, done?.id ?? '', users[OWNER].id, { closedAt: daysAgo(15) })
    addTask(project, canceled?.id ?? '', users[OWNER].id, { closedAt: daysAgo(40) })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.map(({ id }) => id)).toEqual([
      open.id,
      recentlyDone.id,
      recentlyCanceled.id,
    ])
  })

  test('keeps the old closed tasks in the list of the project', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[3]?.id ?? '', users[OWNER].id, {
      closedAt: daysAgo(30),
    })

    const board = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    const list = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().tasks())

    expect(board.body).toMatchObject({ tasks: [] })
    expect(list.body).toMatchObject({ tasks: [expect.anything()] })
  })

  test('counts the subtasks of a card', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[1]?.id ?? '', users[OWNER].id)

    addTask(project, statuses[3]?.id ?? '', users[OWNER].id, { parentId: parent.id })
    addTask(project, statuses[1]?.id ?? '', users[OWNER].id, { parentId: parent.id })

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.find(({ id }) => id === parent.id)?.subtaskProgress).toEqual({
      done: 1,
      total: 2,
    })
  })

  test('gives the board of an archived project', async () => {
    const { users, project } = seedTaskProject()

    project.archivedAt = new Date()

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().board)

    expect(response.status).toBe(200)
  })

  test('gives a guest the board of a project they were added to', async () => {
    const { users, project, statuses } = seedTaskProject()

    addProjectGuest(project, users[GUEST].id)
    addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().project().board)

    expect(response.status).toBe(200)
    expect(boardResponseSchema.parse(response.body).tasks).toHaveLength(1)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users } = seedTaskProject()

    const response = await api
      .as(users[GUEST].id)
      .get(API_ROUTES.workspace().project().board)

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace and for a stranger', async () => {
    const { users } = seedTaskProject()

    const otherTeam = addWorkspace('other')

    const outsider = addUser('Olga')

    const otherOwner = addUser('Otto')

    join(otherOwner.id, otherTeam.id, OWNER)

    const project = addProject(otherTeam.id, 'OTH')

    addStatuses(project.id, ['unstarted', 'done'])

    const foreign = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace('other').project('OTH').board)
    const unknownKey = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project('NOPE').board)
    const stranger = await api
      .as(outsider.id)
      .get(API_ROUTES.workspace().project().board)

    expect([foreign.status, unknownKey.status, stranger.status]).toEqual([
      404, 404, 404,
    ])
  })

  test('answers 400 to a key that is not a project key', async () => {
    const { users } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project('web1').board)

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await api.anonymous.get(API_ROUTES.workspace().project().board)

    expect(response.status).toBe(401)
  })
})
