import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  statusResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addStatus,
  addStatuses,
  listStatuses,
} from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const FIVE = ['backlog', 'unstarted', 'started', 'done', 'canceled'] as const

let app: INestApplication
let api: ApiClient

function seedProject() {
  const { teamId, users } = seedTeam()

  const projectId = addProject(teamId, PROJECT_KEY).id

  return { teamId, projectId, users, statuses: addStatuses(projectId, [...FIVE]) }
}

function orderOf(id: string) {
  return listStatuses(id).map(({ name }) => name)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/statuses/:id/position', () => {
  test.each([
    ['first', 3, null, [3, 0, 1, 2, 4]],
    ['in the middle', 0, 2, [1, 2, 0, 3, 4]],
    ['last', 1, 4, [0, 2, 3, 4, 1]],
    ['after the one it already follows', 2, 1, [0, 1, 2, 3, 4]],
    ['first when it is first already', 0, null, [0, 1, 2, 3, 4]],
    ['last when it is last already', 4, 3, [0, 1, 2, 3, 4]],
  ] as const)('moves a status %s', async (_label, from, afterIndex, expected) => {
    const { projectId, users, statuses } = seedProject()

    const movedStatus = statuses[from]
    const after = afterIndex === null ? null : statuses[afterIndex]

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(movedStatus?.id ?? ''),
      {
        afterId: after?.id ?? null,
      },
    )

    const { status } = statusResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(status).toEqual({
      id: movedStatus?.id,
      name: movedStatus?.name,
      color: movedStatus?.color,
      category: movedStatus?.category,
    })
    expect(orderOf(projectId)).toEqual(
      expected.map((index) => statuses[index]?.name),
    )
  })

  test('changes the rank of the moved status only', async () => {
    const { users, statuses } = seedProject()

    const before = statuses.map(({ rank }) => rank)

    await api.as(users[ADMIN].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[0]?.id ?? ''),
      {
        afterId: statuses[2]?.id,
      },
    )

    const after = statuses.map(
      ({ id }) => db.statuses.find((row) => row.id === id)?.rank,
    )

    expect(after.slice(1)).toEqual(before.slice(1))
    expect(after[0]).not.toBe(before[0])
  })

  test('puts a status between two neighbours many times in a row', async () => {
    const { projectId, users, statuses } = seedProject()

    const [first, second, third] = statuses

    for (let turn = 0; turn < 20; turn++) {
      await api.as(users[OWNER].id).patch(
        API_ROUTES.workspace()
          .project()
          .statusPosition(third?.id ?? ''),
        {
          afterId: first?.id,
        },
      )
      await api.as(users[OWNER].id).patch(
        API_ROUTES.workspace()
          .project()
          .statusPosition(second?.id ?? ''),
        {
          afterId: first?.id,
        },
      )
    }

    expect(orderOf(projectId).slice(0, 3)).toEqual([
      first?.name,
      second?.name,
      third?.name,
    ])
  })

  test('renumbers the project when the neighbours share a rank', async () => {
    const { projectId, users } = seedProject()

    db.statuses.length = 0

    const first = addStatus(projectId, 'a', {
      id: '0195d6c0-0000-7000-8000-000000000011',
      name: 'first',
    })

    const second = addStatus(projectId, 'a', {
      id: '0195d6c0-0000-7000-8000-000000000012',
      name: 'second',
    })

    const third = addStatus(projectId, 'a', {
      id: '0195d6c0-0000-7000-8000-000000000013',
      name: 'third',
    })

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statusPosition(third.id), {
        afterId: first.id,
      })

    const ranks = listStatuses(projectId).map(({ rank }) => rank)

    expect(response.status).toBe(200)
    expect(orderOf(projectId)).toEqual(['first', 'third', 'second'])
    expect(new Set(ranks).size).toBe(3)
    expect(second.rank).not.toBe('a')
  })

  test('moves the first status of a project with one status', async () => {
    const { projectId, users } = seedProject()

    db.statuses.length = 0

    const only = addStatus(projectId, 'a')

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statusPosition(only.id), {
        afterId: null,
      })

    expect(response.status).toBe(200)
  })

  test('leaves the statuses of another project alone', async () => {
    const { teamId, users, statuses } = seedProject()

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['done'])

    await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[0]?.id ?? ''),
      {
        afterId: null,
      },
    )

    expect(db.statuses.find(({ id }) => id === foreign?.id)).toEqual(foreign)
  })

  test.each([
    ['the status itself', 0],
    ['a status that does not exist', -1],
  ])(
    'answers 400 for afterId set to %s, and moves nothing',
    async (_label, index) => {
      const { projectId, users, statuses } = seedProject()

      const before = orderOf(projectId)

      const response = await api.as(users[OWNER].id).patch(
        API_ROUTES.workspace()
          .project()
          .statusPosition(statuses[0]?.id ?? ''),
        {
          afterId: statuses[index]?.id ?? UNKNOWN_ID,
        },
      )

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(400)
      expect(error.code).toBe('VALIDATION_FAILED')
      expect(error.details).toEqual({ afterId: 'INVALID' })
      expect(orderOf(projectId)).toEqual(before)
    },
  )

  test('answers 400 for an afterId that belongs to another project', async () => {
    const { teamId, users, statuses } = seedProject()

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['done'])

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[0]?.id ?? ''),
      {
        afterId: foreign?.id,
      },
    )

    expect(response.status).toBe(400)
  })

  test.each([
    ['a missing afterId', {}],
    ['an afterId that is not a uuid', { afterId: 'one' }],
  ])('answers 400 for %s', async (_label, body) => {
    const { users, statuses } = seedProject()

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[0]?.id ?? ''),
      body,
    )

    expect(response.status).toBe(400)
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { projectId, users, statuses } = seedProject()

    const before = orderOf(projectId)

    const response = await api.as(users[actor].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[0]?.id ?? ''),
      {
        afterId: null,
      },
    )

    expect(response.status).toBe(403)
    expect(orderOf(projectId)).toEqual(before)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { statuses } = seedProject()

    const response = await api.as(addUser('Stan').id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[1]?.id ?? ''),
      {
        afterId: null,
      },
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a status that does not exist', async () => {
    const { users } = seedProject()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statusPosition(UNKNOWN_ID), {
        afterId: null,
      })

    expect(response.status).toBe(404)
  })

  test('answers 404 for a status of another project of the workspace', async () => {
    const { teamId, users } = seedProject()

    const [foreign] = addStatuses(addProject(teamId, 'OTH').id, ['done', 'backlog'])

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(foreign?.id ?? ''),
      {
        afterId: null,
      },
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a status of a project in another workspace, even for its owner', async () => {
    const { projectId, users, statuses } = seedProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, PROJECT_KEY)

    const before = orderOf(projectId)

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace('other')
        .project()
        .statusPosition(statuses[2]?.id ?? ''),
      { afterId: null },
    )

    expect(response.status).toBe(404)
    expect(orderOf(projectId)).toEqual(before)
  })

  test('answers 409 PROJECT_ARCHIVED before looking the status up', async () => {
    const { teamId, users } = seedProject()

    addProject(teamId, 'OLD', { archivedAt: new Date() })

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project('OLD').statusPosition(UNKNOWN_ID), {
        afterId: null,
      })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 401 without a token', async () => {
    const { statuses } = seedProject()

    const response = await api.anonymous.patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[0]?.id ?? ''),
      { afterId: null },
    )

    expect(response.status).toBe(401)
  })
})
