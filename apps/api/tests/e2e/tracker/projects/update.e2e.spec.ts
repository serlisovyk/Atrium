import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  projectResponseSchema,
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

function update(
  userId: string,
  body: object,
  path = API_ROUTES.workspace().project().root,
) {
  return api.as(userId).patch(path, body)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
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
      API_ROUTES.workspace().project('NOPE').root,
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
      API_ROUTES.workspace().project('OTH').root,
    )

    expect(response.status).toBe(404)
    expect(db.projects[0]?.name).toBe('Other')
  })

  test('answers 401 without a token', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY)

    const response = await api.anonymous.patch(
      API_ROUTES.workspace().project().root,
      { name: 'Anon' },
    )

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
      API_ROUTES.workspace().project('web').root,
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

describe('PATCH /api/v1/workspaces/:slug/projects/:key, the audit event', () => {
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
