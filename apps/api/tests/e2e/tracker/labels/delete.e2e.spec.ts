import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seedLabel() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY)

  const label = addLabel(project.id, 'bug')

  return { teamId, users, project, label }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/labels/:id', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets the %s delete a label', async (role) => {
    const { users, label } = seedLabel()

    const response = await api
      .as(users[role].id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    expect(response.status).toBe(204)
    expect(response.body).toEqual({})
    expect(db.labels).toHaveLength(0)
  })

  test('deletes only the label asked for', async () => {
    const { users, project, label } = seedLabel()

    const kept = addLabel(project.id, 'design')

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    expect(db.labels.map(({ id }) => id)).toEqual([kept.id])
  })

  test('answers 404 when the label is already gone', async () => {
    const { users, label } = seedLabel()

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    expect(response.status).toBe(404)
  })

  test('answers 403 FORBIDDEN to a guest, and deletes nothing', async () => {
    const { users, project, label } = seedLabel()

    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[GUEST].id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    expect(response.status).toBe(403)
    expect(db.labels).toHaveLength(1)
  })

  test('answers 404 for a label that does not exist', async () => {
    const { users } = seedLabel()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(UNKNOWN_ID))

    expect(response.status).toBe(404)
    expect(db.labels).toHaveLength(1)
  })

  test('answers 404 for a label of another project of the workspace', async () => {
    const { teamId, users } = seedLabel()

    const other = addProject(teamId, 'OTH')
    const foreign = addLabel(other.id, 'secret')

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(foreign.id))

    expect(response.status).toBe(404)
    expect(db.labels).toHaveLength(2)
  })

  test('answers 404 for a label of another workspace', async () => {
    const { users } = seedLabel()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreignProject = addProject(otherId, 'FOR')
    const foreign = addLabel(foreignProject.id, 'secret')

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project('FOR').labels(foreign.id))

    expect(response.status).toBe(404)
    expect(db.labels).toHaveLength(2)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { label } = seedLabel()

    const response = await api
      .as(addUser('Stan').id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    expect(response.status).toBe(404)
    expect(db.labels).toHaveLength(1)
  })

  test('answers 401 without a token', async () => {
    const { label } = seedLabel()

    const response = await api.anonymous.delete(
      API_ROUTES.workspace().project().labels(label.id),
    )

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and deletes nothing', async () => {
    const { teamId, users } = seedLabel()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })
    const label = addLabel(archivedProject.id, 'old')

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project('OLD').labels(label.id))

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.labels).toHaveLength(2)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedLabel()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels('one'))

    expect(response.status).toBe(400)
  })
})
