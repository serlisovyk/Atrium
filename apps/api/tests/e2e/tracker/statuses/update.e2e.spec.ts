import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  statusResponseSchema,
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

function update(userId: string, path: string, body: object) {
  return sendAs(server, jwtService, 'patch', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/statuses/:id', () => {
  test.each([OWNER, ADMIN])(
    'lets the %s rename and recolour a status',
    async (actor) => {
      const { users, statuses } = seedProject(['backlog', 'started', 'done'])

      const [, target] = statuses

      const response = await update(users[actor].id, statusPath(target?.id ?? ''), {
        name: '  Testing  ',
        color: 'orange',
      })

      const { status } = statusResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(status).toEqual({
        id: target?.id,
        name: 'Testing',
        color: 'orange',
        category: 'started',
      })
      expect(db.statuses.find(({ id }) => id === target?.id)).toMatchObject({
        name: 'Testing',
        color: 'orange',
        rank: target?.rank,
      })
    },
  )

  test('changes one field and leaves the others', async () => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const [first] = statuses

    const response = await update(users[OWNER].id, statusPath(first?.id ?? ''), {
      color: 'red',
    })

    expect(statusResponseSchema.parse(response.body).status).toMatchObject({
      name: first?.name,
      color: 'red',
      category: 'backlog',
    })
  })

  test('lets a status take another category while the project keeps an open and a done one', async () => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const [, target] = statuses

    const response = await update(users[OWNER].id, statusPath(target?.id ?? ''), {
      category: 'canceled',
    })

    expect(response.status).toBe(200)
    expect(db.statuses.find(({ id }) => id === target?.id)?.category).toBe(
      'canceled',
    )
  })

  test('lets the only done status keep its category and change its name', async () => {
    const { users, statuses } = seedProject(['backlog', 'done'])

    const [, onlyDone] = statuses

    const response = await update(users[OWNER].id, statusPath(onlyDone?.id ?? ''), {
      name: 'Shipped',
      category: 'done',
    })

    expect(response.status).toBe(200)
  })

  test.each([
    ['the only done status becomes open', 1, 'started'],
    ['the only done status is canceled', 1, 'canceled'],
    ['the only open status becomes done', 0, 'done'],
    ['the only open status is canceled', 0, 'canceled'],
  ])('answers 409 STATUS_REQUIRED when %s', async (_label, index, category) => {
    const { users, statuses } = seedProject(['unstarted', 'done', 'canceled'])

    const target = statuses[index]

    const response = await update(users[OWNER].id, statusPath(target?.id ?? ''), {
      category,
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('STATUS_REQUIRED')
    expect(db.statuses.find(({ id }) => id === target?.id)?.category).toBe(
      target?.category,
    )
  })

  test('counts a canceled status for neither side', async () => {
    const { users, statuses } = seedProject(['canceled', 'done'])

    const [canceled] = statuses

    const response = await update(users[OWNER].id, statusPath(canceled?.id ?? ''), {
      category: 'unstarted',
    })

    expect(response.status).toBe(200)
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { users, statuses } = seedProject(['backlog', 'done'])

    const response = await update(
      users[actor].id,
      statusPath(statuses[0]?.id ?? ''),
      { name: 'Hacked' },
    )

    expect(response.status).toBe(403)
    expect(db.statuses[0]?.name).not.toBe('Hacked')
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { statuses } = seedProject(['backlog', 'done'])

    const response = await update(
      addUser('Stan').id,
      statusPath(statuses[0]?.id ?? ''),
      { name: 'Hacked' },
    )

    expect(response.status).toBe(404)
    expect(db.statuses[0]?.name).not.toBe('Hacked')
  })

  test('answers 404 for a status that does not exist', async () => {
    const { users } = seedProject(['backlog', 'done'])

    const response = await update(users[OWNER].id, statusPath(UNKNOWN_ID), {
      name: 'Ghost',
    })

    expect(response.status).toBe(404)
  })

  test('answers 404 for a status of another project of the workspace', async () => {
    const { users } = seedProject(['backlog', 'done'])

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['done'])

    const response = await update(users[OWNER].id, statusPath(foreign?.id ?? ''), {
      name: 'Taken',
    })

    expect(response.status).toBe(404)
    expect(foreign?.name).not.toBe('Taken')
  })

  test('answers 404 for a status of a project in another workspace, even for its owner', async () => {
    const { users, statuses } = seedProject(['backlog', 'done'])

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await update(
      users[OWNER].id,
      statusPath(statuses[0]?.id ?? '', 'other'),
      { name: 'Taken' },
    )

    expect(response.status).toBe(404)
    expect(db.statuses[0]?.name).not.toBe('Taken')
  })

  test('answers 409 PROJECT_ARCHIVED before looking the status up', async () => {
    const { users } = seedProject(['backlog', 'done'])

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archived.id, ['backlog', 'done'])

    const known = await update(
      users[OWNER].id,
      statusPath(status?.id ?? '', TEAM_SLUG, 'OLD'),
      { name: 'Renamed' },
    )

    const unknown = await update(
      users[OWNER].id,
      statusPath(UNKNOWN_ID, TEAM_SLUG, 'OLD'),
      {
        name: 'Renamed',
      },
    )

    expect(known.status).toBe(409)
    expect(unknown.status).toBe(409)
    expect(errorCodeOf(known)).toBe('PROJECT_ARCHIVED')
    expect(status?.name).not.toBe('Renamed')
  })

  test('answers 401 without a token', async () => {
    const { statuses } = seedProject(['backlog', 'done'])

    const response = await request(server)
      .patch(statusPath(statuses[0]?.id ?? ''))
      .send({ name: 'Anon' })

    expect(response.status).toBe(401)
  })

  test.each([
    ['an empty body', {}, undefined],
    ['a blank name', { name: ' ' }, { name: 'REQUIRED' }],
    ['a name over 50 characters', { name: 'n'.repeat(51) }, { name: 'TOO_LONG' }],
    ['an unknown colour', { color: 'teal' }, { color: 'INVALID' }],
    ['an unknown category', { category: 'open' }, { category: 'INVALID' }],
  ])('answers 400 for %s', async (_label, body, details) => {
    const { users, statuses } = seedProject(['backlog', 'done'])

    const response = await update(
      users[OWNER].id,
      statusPath(statuses[0]?.id ?? ''),
      body,
    )

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedProject(['backlog', 'done'])

    const response = await update(users[OWNER].id, statusPath('one'), {
      name: 'Ghost',
    })

    expect(response.status).toBe(400)
  })
})
