import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { searchResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { Prisma } from '@common/prisma'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sentSqls } from '@tests/support/fakes/audit-log'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { seedTaskProject } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, GUEST } = WORKSPACE_ROLE

const ID = UNKNOWN_ID

const TASK_ROW = {
  id: ID,
  number: 12,
  title: 'Fix the login form',
  projectKey: PROJECT_KEY,
  projectName: 'Website',
  isArchived: false,
  statusId: ID,
  statusName: 'Todo',
  statusColor: 'gray',
  statusCategory: 'unstarted',
  headline: 'Fix the \u0001login\u0002 form',
}

const PROJECT_ROW = { id: ID, key: PROJECT_KEY, name: 'Website', isArchived: true }

const COMMENT_ROW = {
  id: ID,
  createdAt: new Date('2026-12-16T10:00:00.000Z'),
  authorId: ID,
  authorName: 'Ada',
  taskNumber: 12,
  taskTitle: 'Fix the login form',
  projectKey: PROJECT_KEY,
  projectName: 'Website',
  isArchived: false,
  headline: 'We chose \u0001OAuth\u0002 for it',
}

let app: INestApplication
let api: ApiClient

function serveRows() {
  fakePrisma.$queryRaw.mockImplementation((query) => {
    const statement = query instanceof Prisma.Sql ? query.strings.join('') : ''

    if (statement.includes('FROM tasks')) return Promise.resolve([TASK_ROW])

    if (statement.includes('FROM task_comments')) {
      return Promise.resolve([COMMENT_ROW])
    }

    return Promise.resolve([PROJECT_ROW])
  })
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/search', () => {
  test('answers the found tasks, projects and comments as the contract says', async () => {
    const { users } = seedTaskProject()

    serveRows()

    const response = await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().search}?searchTerm=login`)

    expect(response.status).toBe(200)
    expect(searchResponseSchema.parse(response.body)).toEqual({
      tasks: [
        {
          id: ID,
          number: 12,
          key: 'WEB-12',
          title: 'Fix the login form',
          status: { id: ID, name: 'Todo', color: 'gray', category: 'unstarted' },
          project: { key: PROJECT_KEY, name: 'Website' },
          isArchived: false,
          fragment: [
            { text: 'Fix the ', isMatch: false },
            { text: 'login', isMatch: true },
            { text: ' form', isMatch: false },
          ],
        },
      ],
      projects: [{ ...PROJECT_ROW, iconUrl: null }],
      comments: [
        {
          id: ID,
          author: { id: ID, name: 'Ada', avatarUrl: null },
          createdAt: '2026-12-16T10:00:00.000Z',
          task: { number: 12, key: 'WEB-12', title: 'Fix the login form' },
          project: { key: PROJECT_KEY, name: 'Website' },
          isArchived: false,
          fragment: [
            { text: 'We chose ', isMatch: false },
            { text: 'OAuth', isMatch: true },
            { text: ' for it', isMatch: false },
          ],
        },
      ],
    })
  })

  test('answers a comment without an author when the account is gone', async () => {
    const { users } = seedTaskProject()

    fakePrisma.$queryRaw.mockImplementation((query) => {
      const statement = query instanceof Prisma.Sql ? query.strings.join('') : ''

      if (statement.includes('FROM task_comments')) {
        return Promise.resolve([
          { ...COMMENT_ROW, authorId: null, authorName: null },
        ])
      }

      return Promise.resolve([])
    })

    const response = await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().search}?searchTerm=oauth`)

    expect(searchResponseSchema.parse(response.body).comments[0]?.author).toBeNull()
  })

  test('sends the text, the limit and the workspace as parameters, never in the statement', async () => {
    const { teamId, users } = seedTaskProject()

    const hostile = "x'; DROP TABLE tasks; --"

    await api
      .as(users[OWNER].id)
      .get(
        `${API_ROUTES.workspace().search}?searchTerm=${encodeURIComponent(hostile)}&limit=7`,
      )

    const sqls = sentSqls()

    expect(sqls).toHaveLength(3)

    const [, , comments] = sqls

    for (const { strings, values } of sqls) {
      expect(strings.join('')).not.toContain('DROP')
      expect(values).toContain(teamId)
      expect(values).toContain(7)
    }

    for (const { values } of sqls.slice(0, 2)) {
      expect(values).toContain(hostile)
    }

    expect(comments?.values).toContain('x:* & DROP:* & TABLE:* & tasks:*')
  })

  test('scopes the statements of a guest to their own projects and leaves the others unscoped', async () => {
    const { users } = seedTaskProject()

    await api
      .as(users[GUEST].id)
      .get(`${API_ROUTES.workspace().search}?searchTerm=login`)
    await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().search}?searchTerm=login`)

    const [
      guestTasks,
      guestProjects,
      guestComments,
      ownerTasks,
      ownerProjects,
      ownerComments,
    ] = sentSqls().map(({ strings }) => strings.join(''))

    expect(guestTasks).toContain('project_guests')
    expect(guestProjects).toContain('project_guests')
    expect(guestComments).toContain('project_guests')
    expect(ownerTasks).not.toContain('project_guests')
    expect(ownerProjects).not.toContain('project_guests')
    expect(ownerComments).not.toContain('project_guests')
    expect(guestTasks).toContain('deleted_at IS NULL')
    expect(guestComments).toContain('tasks.deleted_at IS NULL')
  })

  test('does not ask the database for a text without a word', async () => {
    const { users } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().search}?searchTerm=--`)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ tasks: [], projects: [], comments: [] })
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })

  test.each([
    ['no text', ''],
    ['the old q parameter', '?q=login'],
    ['an empty text', '?searchTerm='],
    ['a blank text', '?searchTerm=%20%20'],
    ['a one-character text', '?searchTerm=a'],
    ['a text of 101 characters', `?searchTerm=${'a'.repeat(101)}`],
    ['a limit above 50', '?searchTerm=login&limit=51'],
    ['a zero limit', '?searchTerm=login&limit=0'],
    ['a limit that is not a number', '?searchTerm=login&limit=many'],
  ])('answers 400 for %s', async (_label, query) => {
    const { users } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .get(`${API_ROUTES.workspace().search}${query}`)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await api.anonymous.get(
      `${API_ROUTES.workspace().search}?searchTerm=login`,
    )

    expect(response.status).toBe(401)
  })

  test('answers the same 404 for a stranger and for an unknown workspace', async () => {
    seedTaskProject()

    const stranger = addUser('Sam')

    const ofStranger = await api
      .as(stranger.id)
      .get(`${API_ROUTES.workspace().search}?searchTerm=login`)

    const ofUnknown = await api
      .as(stranger.id)
      .get(`${API_ROUTES.workspace('no-such-team').search}?searchTerm=login`)

    expect(ofStranger.status).toBe(404)
    expect(ofStranger.body).toEqual(ofUnknown.body)
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })
})
