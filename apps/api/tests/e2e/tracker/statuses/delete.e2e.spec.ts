import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  WORKSPACE_ROLE,
  type StatusCategory,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addStatuses } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import {
  addWorkspace,
  join,
  seedTeam as seedTeamOf,
} from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string
let projectId: string

function seedProject(categories: StatusCategory[]) {
  const { teamId: id, users } = seedTeamOf(TEAM_SLUG)

  teamId = id
  projectId = addProject(teamId, PROJECT_KEY).id

  return { users, statuses: addStatuses(projectId, categories) }
}

function statusPath(statusId: string, slug = TEAM_SLUG, key = PROJECT_KEY) {
  return `/api/v1/workspaces/${slug}/projects/${key}/statuses/${statusId}`
}

function remove(userId: string, path: string) {
  return sendAs(server, jwtService, 'delete', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/statuses/:id', () => {
  test.each([OWNER, ADMIN])('lets the %s delete a status', async (actor) => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const [, target] = statuses

    const response = await remove(users[actor].id, statusPath(target?.id ?? ''))

    expect(response.status).toBe(204)
    expect(response.body).toEqual({})
    expect(db.statuses.map(({ id }) => id)).toEqual([
      statuses[0]?.id,
      statuses[2]?.id,
    ])
  })

  test('deletes a status and accepts another status of the project as moveTo', async () => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const response = await remove(
      users[OWNER].id,
      `${statusPath(statuses[1]?.id ?? '')}?moveTo=${statuses[0]?.id}`,
    )

    expect(response.status).toBe(204)
    expect(db.statuses).toHaveLength(2)
  })

  test.each([
    ['the status itself', 1],
    ['a status that does not exist', -1],
  ])(
    'answers 400 for moveTo set to %s, and deletes nothing',
    async (_label, index) => {
      const { users, statuses } = seedProject(['backlog', 'started', 'done'])

      const moveTo = statuses[index]?.id ?? UNKNOWN_ID

      const response = await remove(
        users[OWNER].id,
        `${statusPath(statuses[1]?.id ?? '')}?moveTo=${moveTo}`,
      )

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(400)
      expect(error.code).toBe('VALIDATION_FAILED')
      expect(error.details).toEqual({ moveTo: 'INVALID' })
      expect(db.statuses).toHaveLength(3)
    },
  )

  test('answers 400 for a moveTo that belongs to another project', async () => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['done'])

    const response = await remove(
      users[OWNER].id,
      `${statusPath(statuses[1]?.id ?? '')}?moveTo=${foreign?.id}`,
    )

    expect(response.status).toBe(400)
    expect(db.statuses).toHaveLength(4)
  })

  test('answers 400 for a moveTo that is not a uuid', async () => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const response = await remove(
      users[OWNER].id,
      `${statusPath(statuses[1]?.id ?? '')}?moveTo=one`,
    )

    expect(response.status).toBe(400)
    expect(db.statuses).toHaveLength(3)
  })

  test.each([
    ['the only done status', ['unstarted', 'done', 'canceled'], 1],
    ['the only open status', ['unstarted', 'done', 'canceled'], 0],
    [
      'the only open status when a canceled one is left',
      ['started', 'canceled', 'done'],
      0,
    ],
    [
      'the only done status when a canceled one is left',
      ['backlog', 'canceled', 'done'],
      2,
    ],
  ] as const)(
    'answers 409 STATUS_REQUIRED for %s, and deletes nothing',
    async (_label, categories, index) => {
      const { users, statuses } = seedProject([...categories])

      const response = await remove(
        users[OWNER].id,
        statusPath(statuses[index]?.id ?? ''),
      )

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(409)
      expect(error.code).toBe('STATUS_REQUIRED')
      expect(db.statuses).toHaveLength(3)
    },
  )

  test.each([
    [
      'a done status when another done status is left',
      ['unstarted', 'done', 'done'],
      1,
    ],
    [
      'an open status when another open status is left',
      ['backlog', 'started', 'done'],
      0,
    ],
    ['a canceled status', ['unstarted', 'done', 'canceled'], 2],
  ] as const)('lets the owner delete %s', async (_label, categories, index) => {
    const { users, statuses } = seedProject([...categories])

    const response = await remove(
      users[OWNER].id,
      statusPath(statuses[index]?.id ?? ''),
    )

    expect(response.status).toBe(204)
    expect(db.statuses).toHaveLength(2)
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const response = await remove(users[actor].id, statusPath(statuses[0]?.id ?? ''))

    expect(response.status).toBe(403)
    expect(db.statuses).toHaveLength(3)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { statuses } = seedProject(['backlog', 'started', 'done'])

    const response = await remove(
      addUser('Stan').id,
      statusPath(statuses[0]?.id ?? ''),
    )

    expect(response.status).toBe(404)
    expect(db.statuses).toHaveLength(3)
  })

  test('answers 404 for a status that does not exist', async () => {
    const { users } = seedProject(['backlog', 'started', 'done'])

    const response = await remove(users[OWNER].id, statusPath(UNKNOWN_ID))

    expect(response.status).toBe(404)
  })

  test('answers 404 for a status of another project of the workspace', async () => {
    const { users } = seedProject(['backlog', 'started', 'done'])

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['backlog', 'done'])

    const response = await remove(users[OWNER].id, statusPath(foreign?.id ?? ''))

    expect(response.status).toBe(404)
    expect(db.statuses).toHaveLength(5)
  })

  test('answers 404 for a status of a project in another workspace, even for its owner', async () => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await remove(
      users[OWNER].id,
      statusPath(statuses[0]?.id ?? '', 'other'),
    )

    expect(response.status).toBe(404)
    expect(db.statuses).toHaveLength(3)
  })

  test('answers 409 PROJECT_ARCHIVED, and deletes nothing', async () => {
    const { users } = seedProject(['backlog', 'started', 'done'])

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archived.id, ['backlog', 'started', 'done'])

    const response = await remove(
      users[OWNER].id,
      statusPath(status?.id ?? '', TEAM_SLUG, 'OLD'),
    )

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.statuses).toHaveLength(6)
  })

  test('answers 401 without a token', async () => {
    const { statuses } = seedProject(['backlog', 'started', 'done'])

    const response = await request(server).delete(statusPath(statuses[0]?.id ?? ''))

    expect(response.status).toBe(401)
    expect(db.statuses).toHaveLength(3)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedProject(['backlog', 'started', 'done'])

    const response = await remove(users[OWNER].id, statusPath('one'))

    expect(response.status).toBe(400)
  })
})
