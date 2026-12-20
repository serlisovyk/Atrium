import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  projectResponseSchema,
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

function update(userId: string, body: object, path = `${PROJECTS_PATH}/WEB`) {
  return sendAs(server, jwtService, 'patch', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key', () => {
  test.each([OWNER, ADMIN])('lets the %s rename a project', async (actor) => {
    const { teamId, users: team } = seedTeam()
    const storedProject = addProject(teamId, PROJECT_KEY, { name: 'Website' })

    const response = await update(team[actor].id, { name: '  Web app  ' })

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(project).toMatchObject({
      id: storedProject.id,
      name: 'Web app',
      key: PROJECT_KEY,
    })
    expect(db.projects[0]?.name).toBe('Web app')
  })

  test('changes the description and keeps the name', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { name: 'Website', description: 'Old' })

    const response = await update(team[OWNER].id, { description: 'New' })

    expect(projectResponseSchema.parse(response.body).project).toMatchObject({
      name: 'Website',
      description: 'New',
    })
  })

  test('clears the description with an empty string', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { description: 'Old' })

    const response = await update(team[OWNER].id, { description: '' })

    expect(projectResponseSchema.parse(response.body).project.description).toBe('')
  })

  test('never changes the key or the archive date', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await update(team[OWNER].id, {
      name: 'Renamed',
      key: 'NEW',
      archivedAt: '2026-12-07T10:00:00.000Z',
    })

    expect(projectResponseSchema.parse(response.body).project).toMatchObject({
      key: PROJECT_KEY,
      archivedAt: null,
    })
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { name: 'Website' })

    const response = await update(team[actor].id, { name: 'Hacked' })

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.projects[0]?.name).toBe('Website')
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY, { name: 'Website' })

    const stranger = addUser('Stan')

    const response = await update(stranger.id, { name: 'Hacked' })

    expect(response.status).toBe(404)
    expect(db.projects[0]?.name).toBe('Website')
  })

  test('answers 404 for a key the workspace does not have', async () => {
    const { users: team } = seedTeam()

    const response = await update(
      team[OWNER].id,
      { name: 'Ghost' },
      `${PROJECTS_PATH}/NOPE`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace', async () => {
    const { users: team } = seedTeam()
    const { id: otherId } = addWorkspace('other')

    join(team[OWNER].id, otherId, OWNER)
    addProject(otherId, 'OTH', { name: 'Other' })

    const response = await update(
      team[OWNER].id,
      { name: 'Taken' },
      `${PROJECTS_PATH}/OTH`,
    )

    expect(response.status).toBe(404)
    expect(db.projects[0]?.name).toBe('Other')
  })

  test('answers 401 without a token', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY)

    const response = await request(server)
      .patch(`${PROJECTS_PATH}/WEB`)
      .send({ name: 'Anon' })

    expect(response.status).toBe(401)
  })

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: '   ' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }],
    ['a description over 2000 characters', { description: 'd'.repeat(2001) }],
  ])('answers 400 for %s, and changes nothing', async (_label, body) => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { name: 'Website' })

    const response = await update(team[OWNER].id, body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(db.projects[0]?.name).toBe('Website')
    expect(db.auditEvents).toHaveLength(0)
  })

  test('answers 400 for a malformed key in the path', async () => {
    const { users: team } = seedTeam()

    const response = await update(
      team[OWNER].id,
      { name: 'X' },
      `${PROJECTS_PATH}/web`,
    )

    expect(response.status).toBe(400)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and changes nothing', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { name: 'Website', archivedAt: new Date() })

    const response = await update(team[OWNER].id, { name: 'Renamed' })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('PROJECT_ARCHIVED')
    expect(db.projects[0]?.name).toBe('Website')
    expect(db.auditEvents).toHaveLength(0)
  })

  test('answers 404, not 409, to a stranger for an archived project', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY, { archivedAt: new Date() })

    const stranger = addUser('Stan')

    const response = await update(stranger.id, { name: 'Hacked' })

    expect(response.status).toBe(404)
  })
})

describe('the audit event of renaming a project', () => {
  test('is written with the old and the new name in the transaction of the update', async () => {
    const { teamId, users: team } = seedTeam()

    const storedProject = addProject(teamId, PROJECT_KEY, { name: 'Website' })

    await update(team[ADMIN].id, { name: 'Web app' })

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(1)
    expect(db.auditEvents).toHaveLength(1)
    expect(db.auditEvents[0]).toMatchObject({
      type: AUDIT_EVENT_TYPE.PROJECT_RENAMED,
      actorId: team[ADMIN].id,
      workspaceId: teamId,
      targetId: null,
      details: {
        projectId: storedProject.id,
        key: PROJECT_KEY,
        from: 'Website',
        to: 'Web app',
      },
    })
  })

  test('is not written when only the description changes or the name stays', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { name: 'Website' })

    await update(team[OWNER].id, { description: 'New text' })
    await update(team[OWNER].id, { name: 'Website' })

    expect(db.auditEvents).toHaveLength(0)
  })
})
