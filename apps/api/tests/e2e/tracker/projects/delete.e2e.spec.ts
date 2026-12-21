import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function remove(
  userId: string,
  body: object = { key: PROJECT_KEY },
  path = API_ROUTES.workspace().project().root,
) {
  return api.as(userId).delete(path, body)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key', () => {
  test('lets the owner delete a project with its key as the confirmation', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)
    addProject(teamId, 'API')

    const response = await remove(team[OWNER].id)

    expect(response.status).toBe(204)
    expect(response.body).toEqual({})
    expect(db.projects.map(({ key }) => key)).toEqual(['API'])
  })

  test('lets the owner delete an archived project', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { archivedAt: new Date() })

    const response = await remove(team[OWNER].id)

    expect(response.status).toBe(204)
    expect(db.projects).toHaveLength(0)
  })

  test('frees the key for a new project of the workspace', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    await remove(team[OWNER].id)

    const createResponse = await api
      .as(team[OWNER].id)
      .post(API_ROUTES.workspace().projects, {
        name: 'Website again',
        key: PROJECT_KEY,
      })

    expect(createResponse.status).toBe(201)
    expect(db.projects).toHaveLength(1)
  })

  test.each([ADMIN, MEMBER, GUEST])(
    'answers 403 FORBIDDEN to a %s and keeps the project',
    async (actor) => {
      const { teamId, users: team } = seedTeam()

      addProject(teamId, PROJECT_KEY)

      const response = await remove(team[actor].id)

      expect(response.status).toBe(403)
      expect(errorCodeOf(response)).toBe('FORBIDDEN')
      expect(db.projects).toHaveLength(1)
    },
  )

  test('answers 404 to someone outside the workspace', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY)

    const stranger = addUser('Stan')

    const response = await remove(stranger.id)

    expect(response.status).toBe(404)
    expect(db.projects).toHaveLength(1)
  })

  test('answers 404 for a key the workspace does not have', async () => {
    const { users: team } = seedTeam()

    const response = await remove(
      team[OWNER].id,
      { key: 'NOPE' },
      API_ROUTES.workspace().project('NOPE').root,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace and keeps it', async () => {
    const { users: team } = seedTeam()
    const { id: otherId } = addWorkspace('other')

    join(team[OWNER].id, otherId, OWNER)
    addProject(otherId, 'OTH')

    const response = await remove(
      team[OWNER].id,
      { key: 'OTH' },
      API_ROUTES.workspace().project('OTH').root,
    )

    expect(response.status).toBe(404)
    expect(db.projects).toHaveLength(1)
  })

  test('answers 401 without a token', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY)

    const response = await api.anonymous.delete(
      API_ROUTES.workspace().project().root,
      { key: PROJECT_KEY },
    )

    expect(response.status).toBe(401)
    expect(db.projects).toHaveLength(1)
  })

  test.each([
    ['a different key', { key: 'API' }],
    ['a name instead of a key', { key: 'Website' }],
    ['a lowercase key', { key: 'web' }],
    ['no key', {}],
  ])('answers 400 for %s, and deletes nothing', async (_label, body) => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await remove(team[OWNER].id, body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty('key')
    expect(db.projects).toHaveLength(1)
    expect(db.auditEvents).toHaveLength(0)
  })

  test('answers 400 for a missing body', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await api
      .as(team[OWNER].id)
      .delete(API_ROUTES.workspace().project().root)

    expect(response.status).toBe(400)
    expect(db.projects).toHaveLength(1)
  })

  test('answers 400 INVALID for a key that is valid but is not the project key', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await remove(team[OWNER].id, { key: 'API' })

    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      key: 'INVALID',
    })
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key, the audit event', () => {
  test('is written in the transaction of the delete and outlives the project', async () => {
    const { teamId, users: team } = seedTeam()

    const storedProject = addProject(teamId, PROJECT_KEY, { name: 'Website' })

    await remove(team[OWNER].id)

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
    expect(db.projects).toHaveLength(0)
    expect(db.auditEvents).toHaveLength(1)
    expect(db.auditEvents[0]).toMatchObject({
      type: AUDIT_EVENT_TYPE.PROJECT_DELETED,
      actorId: team[OWNER].id,
      workspaceId: teamId,
      targetId: null,
      details: { projectId: storedProject.id, name: 'Website', key: PROJECT_KEY },
    })
  })
})
