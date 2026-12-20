import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  projectResponseSchema,
  projectsResponseSchema,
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

const ACTIONS = ['archive', 'restore'] as const

type Action = (typeof ACTIONS)[number]

let app: INestApplication
let jwtService: JwtService
let server: App

function act(
  action: Action,
  userId: string,
  path = `${PROJECTS_PATH}/WEB/${action}`,
) {
  return sendAs(server, jwtService, 'post', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/archive', () => {
  test.each([OWNER, ADMIN])('lets the %s archive a project', async (actor) => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await act('archive', team[actor].id)

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(project.archivedAt).not.toBeNull()
    expect(db.projects[0]?.archivedAt).toBeInstanceOf(Date)
  })

  test('marks the project as archived in the list and keeps it openable', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    await act('archive', team[OWNER].id)

    const list = await sendAs(
      server,
      jwtService,
      'get',
      team[MEMBER].id,
      PROJECTS_PATH,
    )

    const opened = await sendAs(
      server,
      jwtService,
      'get',
      team[MEMBER].id,
      `${PROJECTS_PATH}/WEB`,
    )

    const [listed] = projectsResponseSchema.parse(list.body).projects

    expect(listed?.archivedAt).not.toBeNull()
    expect(opened.status).toBe(200)
    expect(
      projectResponseSchema.parse(opened.body).project.archivedAt,
    ).not.toBeNull()
  })

  test('answers 200 and writes no event for a project that is already archived', async () => {
    const { teamId, users: team } = seedTeam()

    const archivedAt = new Date('2026-12-01T10:00:00.000Z')

    addProject(teamId, PROJECT_KEY, { archivedAt })

    const response = await act('archive', team[OWNER].id)

    expect(response.status).toBe(200)
    expect(db.projects[0]?.archivedAt).toEqual(archivedAt)
    expect(db.auditEvents).toHaveLength(0)
  })
})

describe('POST /api/v1/workspaces/:slug/projects/:key/restore', () => {
  test.each([OWNER, ADMIN])('lets the %s restore a project', async (actor) => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { archivedAt: new Date() })

    const response = await act('restore', team[actor].id)

    expect(response.status).toBe(200)
    expect(projectResponseSchema.parse(response.body).project.archivedAt).toBeNull()
    expect(db.projects[0]?.archivedAt).toBeNull()
  })

  test('answers 200 and writes no event for a project that is active', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY)

    const response = await act('restore', team[OWNER].id)

    expect(response.status).toBe(200)
    expect(db.projects[0]?.archivedAt).toBeNull()
    expect(db.auditEvents).toHaveLength(0)
  })

  test('lets the project be renamed again', async () => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, { archivedAt: new Date() })

    await act('restore', team[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      team[OWNER].id,
      `${PROJECTS_PATH}/WEB`,
      { name: 'Renamed' },
    )

    expect(response.status).toBe(200)
  })
})

describe.each(ACTIONS)('POST .../projects/:key/%s access', (action) => {
  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { teamId, users: team } = seedTeam()

    addProject(teamId, PROJECT_KEY, {
      archivedAt: action === 'restore' ? new Date() : null,
    })

    const before = db.projects[0]?.archivedAt

    const response = await act(action, team[actor].id)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.projects[0]?.archivedAt).toEqual(before)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY)

    const stranger = addUser('Stan')

    const response = await act(action, stranger.id)

    expect(response.status).toBe(404)
    expect(db.projects[0]?.archivedAt).toBeNull()
  })

  test('answers 404 for a key the workspace does not have', async () => {
    const { users: team } = seedTeam()

    const response = await act(
      action,
      team[OWNER].id,
      `${PROJECTS_PATH}/NOPE/${action}`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace', async () => {
    const { users: team } = seedTeam()
    const { id: otherId } = addWorkspace('other')

    join(team[OWNER].id, otherId, OWNER)
    addProject(otherId, 'OTH')

    const response = await act(
      action,
      team[OWNER].id,
      `${PROJECTS_PATH}/OTH/${action}`,
    )

    expect(response.status).toBe(404)
    expect(db.projects[0]?.archivedAt).toBeNull()
  })

  test('answers 400 for a malformed key', async () => {
    const { users: team } = seedTeam()

    const response = await act(
      action,
      team[OWNER].id,
      `${PROJECTS_PATH}/web/${action}`,
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { teamId } = seedTeam()
    addProject(teamId, PROJECT_KEY)

    const response = await request(server).post(`${PROJECTS_PATH}/WEB/${action}`)

    expect(response.status).toBe(401)
  })
})

describe('the audit events of archiving and restoring', () => {
  test('are written with the actor and the project, each in its own transaction', async () => {
    const { teamId, users: team } = seedTeam()

    const storedProject = addProject(teamId, PROJECT_KEY, { name: 'Website' })

    await act('archive', team[ADMIN].id)
    await act('restore', team[OWNER].id)

    const details = {
      projectId: storedProject.id,
      name: 'Website',
      key: PROJECT_KEY,
    }

    expect(fakePrisma.runTransaction).toHaveBeenCalledTimes(2)
    expect(db.auditEvents).toHaveLength(2)
    expect(db.auditEvents[0]).toMatchObject({
      type: AUDIT_EVENT_TYPE.PROJECT_ARCHIVED,
      actorId: team[ADMIN].id,
      workspaceId: teamId,
      targetId: null,
      details,
    })
    expect(db.auditEvents[1]).toMatchObject({
      type: AUDIT_EVENT_TYPE.PROJECT_RESTORED,
      actorId: team[OWNER].id,
      details,
    })
  })
})
