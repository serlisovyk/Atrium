import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  labelResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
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

  const label = addLabel(project.id, 'bug', { color: 'red' })

  return { teamId, users, project, label }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/labels/:id', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s rename and recolour',
    async (role) => {
      const { users, label } = seedLabel()

      const response = await api
        .as(users[role].id)
        .patch(API_ROUTES.workspace().project().labels(label.id), {
          name: 'Defect',
          color: 'orange',
        })

      expect(response.status).toBe(200)
      expect(labelResponseSchema.parse(response.body).label).toEqual({
        id: label.id,
        name: 'Defect',
        color: 'orange',
      })
      expect(db.labels[0]).toMatchObject({ name: 'Defect', nameKey: 'defect' })
    },
  )

  test('changes the colour alone and keeps the name key', async () => {
    const { users, label } = seedLabel()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(label.id), {
        color: 'blue',
      })

    expect(response.status).toBe(200)
    expect(db.labels[0]).toMatchObject({
      name: 'bug',
      nameKey: 'bug',
      color: 'blue',
    })
  })

  test('lets a label change the case of its own name', async () => {
    const { users, label } = seedLabel()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(label.id), {
        name: 'BUG',
      })

    expect(response.status).toBe(200)
    expect(db.labels[0]).toMatchObject({ name: 'BUG', nameKey: 'bug' })
  })

  test('answers 409 NAME_TAKEN for the name of another label, in any case', async () => {
    const { users, project, label } = seedLabel()

    addLabel(project.id, 'design')

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(label.id), {
        name: 'Design',
      })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.details).toEqual({ name: 'NAME_TAKEN' })
    expect(db.labels[0]).toMatchObject({ name: 'bug' })
  })

  test('answers 403 FORBIDDEN to a guest, and changes nothing', async () => {
    const { users, project, label } = seedLabel()

    addProjectGuest(project, users[GUEST].id)

    const response = await api
      .as(users[GUEST].id)
      .patch(API_ROUTES.workspace().project().labels(label.id), {
        name: 'Defect',
      })

    expect(response.status).toBe(403)
    expect(db.labels[0]).toMatchObject({ name: 'bug' })
  })

  test('answers 404 for a label that does not exist', async () => {
    const { users } = seedLabel()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(UNKNOWN_ID), {
        name: 'Defect',
      })

    expect(response.status).toBe(404)
  })

  test('answers 404 for a label of another project of the workspace', async () => {
    const { teamId, users } = seedLabel()

    const other = addProject(teamId, 'OTH')
    const foreign = addLabel(other.id, 'secret')

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(foreign.id), {
        name: 'Taken over',
      })

    expect(response.status).toBe(404)
    expect(db.labels.find(({ id }) => id === foreign.id)?.name).toBe('secret')
  })

  test('answers 404 for a label of another workspace', async () => {
    const { users } = seedLabel()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreignProject = addProject(otherId, 'FOR')
    const foreign = addLabel(foreignProject.id, 'secret')

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project('FOR').labels(foreign.id), {
        name: 'Taken over',
      })

    expect(response.status).toBe(404)
    expect(db.labels.find(({ id }) => id === foreign.id)?.name).toBe('secret')
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { label } = seedLabel()

    const response = await api
      .as(addUser('Stan').id)
      .patch(API_ROUTES.workspace().project().labels(label.id), {
        name: 'Defect',
      })

    expect(response.status).toBe(404)
    expect(db.labels[0]).toMatchObject({ name: 'bug' })
  })

  test('answers 401 without a token', async () => {
    const { label } = seedLabel()

    const response = await api.anonymous.patch(
      API_ROUTES.workspace().project().labels(label.id),
      { name: 'Defect' },
    )

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { teamId, users } = seedLabel()

    const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })
    const label = addLabel(archivedProject.id, 'old')

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project('OLD').labels(label.id), {
        name: 'Defect',
      })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.labels.find(({ id }) => id === label.id)?.name).toBe('old')
  })

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: ' ' }],
    ['a name over 30 characters', { name: 'n'.repeat(31) }],
    ['an unknown colour', { color: 'teal' }],
  ])('answers 400 for %s, and changes nothing', async (_label, body) => {
    const { users, label } = seedLabel()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(label.id), body)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    expect(db.labels[0]).toMatchObject({ name: 'bug', color: 'red' })
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedLabel()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels('one'), {
        name: 'Defect',
      })

    expect(response.status).toBe(400)
  })
})
