import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  statusResponseSchema,
  STATUSES_PER_PROJECT_MAX,
  type StatusCategory,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addStatuses, listStatuses } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const SEEDED_CATEGORIES: StatusCategory[] = ['backlog', 'started', 'done']

const QA = { name: 'QA', category: 'started' }

let app: INestApplication
let api: ApiClient

function seedProject() {
  const { teamId, users } = seedTeam()

  const projectId = addProject(teamId, PROJECT_KEY).id

  addStatuses(projectId, SEEDED_CATEGORIES)

  return { teamId, projectId, users }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/statuses', () => {
  test.each([OWNER, ADMIN])('lets the %s add a status', async (actor) => {
    const { projectId, users } = seedProject()

    const response = await api
      .as(users[actor].id)
      .post(API_ROUTES.workspace().project().statuses(), {
        name: 'QA',
        color: 'pink',
        category: 'started',
      })

    const { status } = statusResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(status).toMatchObject({ name: 'QA', color: 'pink', category: 'started' })
    expect(db.statuses).toHaveLength(4)
    expect(db.statuses.find(({ id }) => id === status.id)).toMatchObject({
      projectId,
    })
  })

  test('puts the new status last, after every rank', async () => {
    const { projectId, users } = seedProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), QA)

    const { status } = statusResponseSchema.parse(response.body)

    const ids = listStatuses(projectId).map(({ id }) => id)

    expect(ids.at(-1)).toBe(status.id)
  })

  test('puts the first status of an empty project in', async () => {
    const { users } = seedProject()

    db.statuses.length = 0

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), QA)

    expect(response.status).toBe(201)
    expect(db.statuses).toHaveLength(1)
  })

  test('defaults the colour to gray and trims the name', async () => {
    const { users } = seedProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), {
        name: '  QA  ',
        category: 'done',
      })

    expect(statusResponseSchema.parse(response.body).status).toMatchObject({
      name: 'QA',
      color: 'gray',
      category: 'done',
    })
  })

  test('ignores an id, a rank and a project sent by the client', async () => {
    const { teamId, projectId, users } = seedProject()

    const { id: otherProjectId } = addProject(teamId, 'OTH')

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), {
        ...QA,
        id: '0195d6c0-0000-7000-8000-000000000001',
        rank: 'A',
        projectId: otherProjectId,
      })

    const { status } = statusResponseSchema.parse(response.body)

    const storedStatus = db.statuses.find(({ id }) => id === status.id)

    expect(status.id).not.toBe(UNKNOWN_ID)
    expect(storedStatus).toMatchObject({ projectId })
    expect(storedStatus?.rank).not.toBe('A')
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { users } = seedProject()

    const response = await api
      .as(users[actor].id)
      .post(API_ROUTES.workspace().project().statuses(), QA)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.statuses).toHaveLength(3)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedProject()

    const response = await api
      .as(addUser('Stan').id)
      .post(API_ROUTES.workspace().project().statuses(), QA)

    expect(response.status).toBe(404)
    expect(db.statuses).toHaveLength(3)
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project('NOPE').statuses(), QA)

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace', async () => {
    const { users } = seedProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, 'FOR')

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project('FOR').statuses(), QA)

    expect(response.status).toBe(404)
    expect(db.statuses).toHaveLength(3)
  })

  test('answers 401 without a token', async () => {
    seedProject()

    const response = await api.anonymous.post(
      API_ROUTES.workspace().project().statuses(),
      QA,
    )

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and stores nothing', async () => {
    const { teamId, users } = seedProject()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project(archivedProject.key).statuses(), QA)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.statuses).toHaveLength(3)
  })

  test.each([
    ['a missing name', { category: 'started' }, { name: 'REQUIRED' }],
    ['a blank name', { name: '  ', category: 'started' }, { name: 'REQUIRED' }],
    [
      'a name over 50 characters',
      { name: 'n'.repeat(51), category: 'started' },
      { name: 'TOO_LONG' },
    ],
    ['a missing category', { name: 'QA' }, { category: 'INVALID' }],
    [
      'an unknown category',
      { name: 'QA', category: 'open' },
      { category: 'INVALID' },
    ],
    [
      'an unknown colour',
      { name: 'QA', category: 'started', color: 'teal' },
      { color: 'INVALID' },
    ],
  ])('answers 400 for %s, and stores nothing', async (_label, body, details) => {
    const { users } = seedProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(db.statuses).toHaveLength(3)
  })
})

describe('POST /api/v1/workspaces/:slug/projects/:key/statuses over the limit', () => {
  function fill(id: string, count: number) {
    addStatuses(id, Array<StatusCategory>(count).fill('started'))
  }

  test('takes the last status under the limit', async () => {
    const { projectId, users } = seedProject()

    fill(projectId, STATUSES_PER_PROJECT_MAX - SEEDED_CATEGORIES.length - 1)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), QA)

    expect(response.status).toBe(201)
    expect(db.statuses).toHaveLength(STATUSES_PER_PROJECT_MAX)
  })

  test('answers 409 STATUSES_LIMIT at the limit and saves nothing', async () => {
    const { projectId, users } = seedProject()

    fill(projectId, STATUSES_PER_PROJECT_MAX - SEEDED_CATEGORIES.length)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), QA)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('STATUSES_LIMIT')
    expect(db.statuses).toHaveLength(STATUSES_PER_PROJECT_MAX)
  })

  test('does not count the statuses of another project', async () => {
    const { teamId, users } = seedProject()

    fill(addProject(teamId, 'OTH').id, STATUSES_PER_PROJECT_MAX)

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), QA)

    expect(response.status).toBe(201)
  })
})
