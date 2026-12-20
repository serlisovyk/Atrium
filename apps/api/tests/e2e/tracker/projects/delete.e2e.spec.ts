import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const PROJECTS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects`

let app: INestApplication
let jwtService: JwtService
let server: App

function remove(
  userId: string,
  body: object = { key: PROJECT_KEY },
  path = `${PROJECTS_PATH}/WEB`,
) {
  return sendAs(server, jwtService, 'delete', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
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

    const created = await sendAs(
      server,
      jwtService,
      'post',
      team[OWNER].id,
      PROJECTS_PATH,
      { name: 'Website again', key: PROJECT_KEY },
    )

    expect(created.status).toBe(201)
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
      `${PROJECTS_PATH}/NOPE`,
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
      `${PROJECTS_PATH}/OTH`,
    )

    expect(response.status).toBe(404)
    expect(db.projects).toHaveLength(1)
  })

  test('answers 401 without a token', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY)

    const response = await request(server)
      .delete(`${PROJECTS_PATH}/WEB`)
      .send({ key: PROJECT_KEY })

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

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      team[OWNER].id,
      `${PROJECTS_PATH}/WEB`,
    )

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

describe('the audit event of deleting a project', () => {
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
