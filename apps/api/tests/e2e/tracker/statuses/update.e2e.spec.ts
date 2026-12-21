import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  statusResponseSchema,
  WORKSPACE_ROLE,
  type StatusCategory,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addStatuses } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seedProject(categories: StatusCategory[]) {
  const { teamId, users } = seedTeam()

  const projectId = addProject(teamId, PROJECT_KEY).id

  return { teamId, projectId, users, statuses: addStatuses(projectId, categories) }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/statuses/:id', () => {
  test.each([OWNER, ADMIN])(
    'lets the %s rename and recolour a status',
    async (actor) => {
      const { users, statuses } = seedProject(['backlog', 'started', 'done'])

      const [, target] = statuses

      const response = await api.as(users[actor].id).patch(
        API_ROUTES.workspace()
          .project()
          .statuses(target?.id ?? ''),
        {
          name: '  Testing  ',
          color: 'orange',
        },
      )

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

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(first?.id ?? ''),
      {
        color: 'red',
      },
    )

    expect(statusResponseSchema.parse(response.body).status).toMatchObject({
      name: first?.name,
      color: 'red',
      category: 'backlog',
    })
  })

  test('lets a status take another category while the project keeps an open and a done one', async () => {
    const { users, statuses } = seedProject(['backlog', 'started', 'done'])

    const [, target] = statuses

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(target?.id ?? ''),
      {
        category: 'canceled',
      },
    )

    expect(response.status).toBe(200)
    expect(db.statuses.find(({ id }) => id === target?.id)?.category).toBe(
      'canceled',
    )
  })

  test('lets the only done status keep its category and change its name', async () => {
    const { users, statuses } = seedProject(['backlog', 'done'])

    const [, onlyDone] = statuses

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(onlyDone?.id ?? ''),
      {
        name: 'Shipped',
        category: 'done',
      },
    )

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

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(target?.id ?? ''),
      {
        category,
      },
    )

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

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(canceled?.id ?? ''),
      {
        category: 'unstarted',
      },
    )

    expect(response.status).toBe(200)
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { users, statuses } = seedProject(['backlog', 'done'])

    const response = await api.as(users[actor].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(statuses[0]?.id ?? ''),
      { name: 'Hacked' },
    )

    expect(response.status).toBe(403)
    expect(db.statuses[0]?.name).not.toBe('Hacked')
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { statuses } = seedProject(['backlog', 'done'])

    const response = await api.as(addUser('Stan').id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(statuses[0]?.id ?? ''),
      { name: 'Hacked' },
    )

    expect(response.status).toBe(404)
    expect(db.statuses[0]?.name).not.toBe('Hacked')
  })

  test('answers 404 for a status that does not exist', async () => {
    const { users } = seedProject(['backlog', 'done'])

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statuses(UNKNOWN_ID), {
        name: 'Ghost',
      })

    expect(response.status).toBe(404)
  })

  test('answers 404 for a status of another project of the workspace', async () => {
    const { teamId, users } = seedProject(['backlog', 'done'])

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['done'])

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(foreign?.id ?? ''),
      {
        name: 'Taken',
      },
    )

    expect(response.status).toBe(404)
    expect(foreign?.name).not.toBe('Taken')
  })

  test('answers 404 for a status of a project in another workspace, even for its owner', async () => {
    const { users, statuses } = seedProject(['backlog', 'done'])

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace('other')
        .project()
        .statuses(statuses[0]?.id ?? ''),
      { name: 'Taken' },
    )

    expect(response.status).toBe(404)
    expect(db.statuses[0]?.name).not.toBe('Taken')
  })

  test('answers 409 PROJECT_ARCHIVED before looking the status up', async () => {
    const { teamId, users } = seedProject(['backlog', 'done'])

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const [status] = addStatuses(archivedProject.id, ['backlog', 'done'])

    const known = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project('OLD')
        .statuses(status?.id ?? ''),
      { name: 'Renamed' },
    )

    const unknown = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project('OLD').statuses(UNKNOWN_ID), {
        name: 'Renamed',
      })

    expect(known.status).toBe(409)
    expect(unknown.status).toBe(409)
    expect(errorCodeOf(known)).toBe('PROJECT_ARCHIVED')
    expect(status?.name).not.toBe('Renamed')
  })

  test('answers 401 without a token', async () => {
    const { statuses } = seedProject(['backlog', 'done'])

    const response = await api.anonymous.patch(
      API_ROUTES.workspace()
        .project()
        .statuses(statuses[0]?.id ?? ''),
      { name: 'Anon' },
    )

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

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statuses(statuses[0]?.id ?? ''),
      body,
    )

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedProject(['backlog', 'done'])

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statuses('one'), {
        name: 'Ghost',
      })

    expect(response.status).toBe(400)
  })
})
