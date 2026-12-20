import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  projectResponseSchema,
  PROJECTS_PER_WORKSPACE_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const PROJECTS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects`

const WEBSITE = { name: 'Website', key: PROJECT_KEY }

let app: INestApplication
let jwtService: JwtService
let server: App

function create(userId: string, body: object = WEBSITE, path = PROJECTS_PATH) {
  return sendAs(server, jwtService, 'post', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects', () => {
  test.each([OWNER, ADMIN])('lets the %s create a project', async (actor) => {
    const { teamId, users: team } = seedTeam()

    const response = await create(team[actor].id, {
      ...WEBSITE,
      description: 'The public site',
    })

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(project).toMatchObject({
      name: 'Website',
      key: PROJECT_KEY,
      description: 'The public site',
      archivedAt: null,
    })
    expect(db.projects).toHaveLength(1)
    expect(db.projects[0]).toMatchObject({ id: project.id, workspaceId: teamId })
  })

  test('stores an empty description when none is sent', async () => {
    const { users: team } = seedTeam()

    const response = await create(team[OWNER].id)

    expect(projectResponseSchema.parse(response.body).project.description).toBe('')
  })

  test('trims the name', async () => {
    const { users: team } = seedTeam()

    const response = await create(team[OWNER].id, {
      name: '  Website  ',
      key: PROJECT_KEY,
    })

    expect(projectResponseSchema.parse(response.body).project.name).toBe('Website')
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { users: team } = seedTeam()

    const response = await create(team[actor].id)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.projects).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedTeam()
    const stranger = addUser('Stan')

    const response = await create(stranger.id)

    expect(response.status).toBe(404)
    expect(db.projects).toHaveLength(0)
  })

  test('answers 404 for a workspace that does not exist', async () => {
    const { users: team } = seedTeam()

    const response = await create(
      team[OWNER].id,
      WEBSITE,
      '/api/v1/workspaces/nowhere/projects',
    )

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    seedTeam()

    const response = await request(server).post(PROJECTS_PATH).send(WEBSITE)

    expect(response.status).toBe(401)
  })

  test('answers 409 with KEY_TAKEN for a key used in the workspace, and stores nothing', async () => {
    const { users: team } = seedTeam()

    await create(team[OWNER].id)

    const response = await create(team[ADMIN].id, {
      name: 'Web app',
      key: PROJECT_KEY,
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ key: 'KEY_TAKEN' })
    expect(db.projects).toHaveLength(1)
    expect(db.auditEvents).toHaveLength(1)
  })

  test('lets another workspace use the same key', async () => {
    const { teamId, users: team } = seedTeam()
    const { id: otherId } = addWorkspace('other')

    join(team[OWNER].id, otherId, OWNER)

    await create(team[OWNER].id)

    const response = await create(
      team[OWNER].id,
      WEBSITE,
      '/api/v1/workspaces/other/projects',
    )

    expect(response.status).toBe(201)
    expect(db.projects.map(({ workspaceId }) => workspaceId)).toEqual([
      teamId,
      otherId,
    ])
  })

  test.each([
    ['a missing name', { key: PROJECT_KEY }, { name: 'REQUIRED' }],
    ['a blank name', { name: '  ', key: PROJECT_KEY }, { name: 'REQUIRED' }],
    ['a missing key', { name: 'Website' }, { key: 'REQUIRED' }],
    ['a lowercase key', { name: 'Website', key: 'web' }, { key: 'INVALID' }],
    ['a one-letter key', { name: 'Website', key: 'W' }, { key: 'TOO_SHORT' }],
    ['a six-letter key', { name: 'Website', key: 'WEBSIT' }, { key: 'TOO_LONG' }],
    [
      'a name over 100 characters',
      { name: 'n'.repeat(101), key: PROJECT_KEY },
      { name: 'TOO_LONG' },
    ],
    [
      'a description over 2000 characters',
      { ...WEBSITE, description: 'd'.repeat(2001) },
      { description: 'TOO_LONG' },
    ],
  ])('answers 400 for %s, and stores nothing', async (_label, body, details) => {
    const { users: team } = seedTeam()

    const response = await create(team[OWNER].id, body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(db.projects).toHaveLength(0)
    expect(db.auditEvents).toHaveLength(0)
  })

  test('ignores an id and an archive date sent by the client', async () => {
    const { users: team } = seedTeam()

    const response = await create(team[OWNER].id, {
      ...WEBSITE,
      id: '0195d6c0-0000-7000-8000-000000000001',
      archivedAt: '2026-12-07T10:00:00.000Z',
    })

    const { project } = projectResponseSchema.parse(response.body)

    expect(project.id).not.toBe(UNKNOWN_ID)
    expect(project.archivedAt).toBeNull()
  })
})

describe('the audit event of creating a project', () => {
  test('is written with the actor and the project in its details', async () => {
    const { teamId, users: team } = seedTeam()

    const response = await create(team[ADMIN].id)

    const { project } = projectResponseSchema.parse(response.body)

    expect(db.auditEvents).toHaveLength(1)
    expect(db.auditEvents[0]).toMatchObject({
      type: AUDIT_EVENT_TYPE.PROJECT_CREATED,
      actorId: team[ADMIN].id,
      workspaceId: teamId,
      targetId: null,
      details: { projectId: project.id, name: 'Website', key: PROJECT_KEY },
    })
  })

  test('is written in the transaction of the insert', async () => {
    const { users: team } = seedTeam()

    await create(team[OWNER].id)

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
  })
})

describe('POST /api/v1/workspaces/:slug/projects over the limit', () => {
  function fill(workspaceId: string, count: number) {
    Array.from({ length: count }, (_value, index) =>
      addProject(workspaceId, `K${index}`),
    )
  }

  test('takes the last project under the limit', async () => {
    const { teamId, users: team } = seedTeam()

    fill(teamId, PROJECTS_PER_WORKSPACE_MAX - 1)

    const response = await create(team[OWNER].id)

    expect(response.status).toBe(201)
    expect(db.projects).toHaveLength(PROJECTS_PER_WORKSPACE_MAX)
  })

  test('answers 409 PROJECTS_LIMIT at the limit and saves nothing', async () => {
    const { teamId, users: team } = seedTeam()

    fill(teamId, PROJECTS_PER_WORKSPACE_MAX)

    const response = await create(team[OWNER].id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECTS_LIMIT')
    expect(db.projects).toHaveLength(PROJECTS_PER_WORKSPACE_MAX)
    expect(db.auditEvents).toHaveLength(0)
  })

  test('counts the archived projects', async () => {
    const { teamId, users: team } = seedTeam()

    fill(teamId, PROJECTS_PER_WORKSPACE_MAX - 1)
    addProject(teamId, 'OLD', { archivedAt: new Date() })

    const response = await create(team[OWNER].id)

    expect(response.status).toBe(409)
  })

  test('does not count the projects of another workspace', async () => {
    const { users: team } = seedTeam()

    fill(addWorkspace('other').id, PROJECTS_PER_WORKSPACE_MAX)

    const response = await create(team[OWNER].id)

    expect(response.status).toBe(201)
  })
})
