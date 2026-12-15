import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  searchResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { Prisma } from '@common/prisma'
import { sentSqls } from '../../../support/audit-log'
import { fakePrisma, resetFakePrisma } from '../../../support/fake-prisma'
import { sendAs } from '../../../support/requests'
import { addUser } from '../../../support/seed'
import { seedTaskProject, TEAM_SLUG } from '../../../support/tasks'
import { createTestApp } from '../../../support/test-app'

const { OWNER, GUEST } = WORKSPACE_ROLE

const ID = '0195d6c0-0000-7000-8000-000000000001'

const TASK_ROW = {
  id: ID,
  number: 12,
  title: 'Fix the login form',
  projectKey: 'WEB',
  projectName: 'Website',
  isArchived: false,
  statusId: ID,
  statusName: 'Todo',
  statusColor: 'gray',
  statusCategory: 'unstarted',
  headline: 'Fix the \u0001login\u0002 form',
}

const PROJECT_ROW = { id: ID, key: 'WEB', name: 'Website', isArchived: true }

let app: INestApplication
let jwtService: JwtService
let server: App

function searchPath(query: string, slug = TEAM_SLUG) {
  return `/api/v1/workspaces/${slug}/search${query}`
}

function searchAs(userId: string, query: string, slug = TEAM_SLUG) {
  return sendAs(server, jwtService, 'get', userId, searchPath(query, slug))
}

function serveRows() {
  fakePrisma.$queryRaw.mockImplementation((query) => {
    const isTasks =
      query instanceof Prisma.Sql && query.strings.join('').includes('FROM tasks')

    return Promise.resolve(isTasks ? [TASK_ROW] : [PROJECT_ROW])
  })
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/search', () => {
  test('answers the found tasks and projects as the contract says', async () => {
    const { users } = seedTaskProject()

    serveRows()

    const response = await searchAs(users[OWNER].id, '?q=login')

    expect(response.status).toBe(200)
    expect(searchResponseSchema.parse(response.body)).toEqual({
      tasks: [
        {
          id: ID,
          number: 12,
          key: 'WEB-12',
          title: 'Fix the login form',
          status: { id: ID, name: 'Todo', color: 'gray', category: 'unstarted' },
          project: { key: 'WEB', name: 'Website' },
          isArchived: false,
          fragment: [
            { text: 'Fix the ', isMatch: false },
            { text: 'login', isMatch: true },
            { text: ' form', isMatch: false },
          ],
        },
      ],
      projects: [PROJECT_ROW],
    })
  })

  test('sends the text, the limit and the workspace as parameters, never in the statement', async () => {
    const { teamId, users } = seedTaskProject()

    const hostile = "x'; DROP TABLE tasks; --"

    await searchAs(users[OWNER].id, `?q=${encodeURIComponent(hostile)}&limit=7`)

    const sqls = sentSqls()

    expect(sqls).toHaveLength(2)

    for (const { strings, values } of sqls) {
      expect(strings.join('')).not.toContain('DROP')
      expect(values).toContain(teamId)
      expect(values).toContain(hostile)
      expect(values).toContain(7)
    }
  })

  test('scopes the statements of a guest to their own projects and leaves the others unscoped', async () => {
    const { users } = seedTaskProject()

    await searchAs(users[GUEST].id, '?q=login')
    await searchAs(users[OWNER].id, '?q=login')

    const [guestTasks, guestProjects, ownerTasks, ownerProjects] = sentSqls().map(
      ({ strings }) => strings.join(''),
    )

    expect(guestTasks).toContain('project_guests')
    expect(guestProjects).toContain('project_guests')
    expect(ownerTasks).not.toContain('project_guests')
    expect(ownerProjects).not.toContain('project_guests')
    expect(guestTasks).toContain('deleted_at IS NULL')
  })

  test('does not ask the database for a text without a word', async () => {
    const { users } = seedTaskProject()

    const response = await searchAs(users[OWNER].id, '?q=--')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ tasks: [], projects: [] })
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })

  test.each([
    ['no text', ''],
    ['an empty text', '?q='],
    ['a blank text', '?q=%20%20'],
    ['a one-character text', '?q=a'],
    ['a text of 101 characters', `?q=${'a'.repeat(101)}`],
    ['a limit above 50', '?q=login&limit=51'],
    ['a zero limit', '?q=login&limit=0'],
    ['a limit that is not a number', '?q=login&limit=many'],
  ])('answers 400 for %s', async (_label, query) => {
    const { users } = seedTaskProject()

    const response = await searchAs(users[OWNER].id, query)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    seedTaskProject()

    const response = await request(server).get(searchPath('?q=login'))

    expect(response.status).toBe(401)
  })

  test('answers the same 404 for a stranger and for an unknown workspace', async () => {
    seedTaskProject()

    const stranger = addUser('Sam')

    const ofStranger = await searchAs(stranger.id, '?q=login')

    const ofUnknown = await searchAs(stranger.id, '?q=login', 'no-such-team')

    expect(ofStranger.status).toBe(404)
    expect(ofStranger.body).toEqual(ofUnknown.body)
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })
})
