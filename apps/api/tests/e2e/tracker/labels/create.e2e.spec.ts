import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  labelResponseSchema,
  LABELS_PER_PROJECT_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { labelsPath } from '@tests/support/paths/labels'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const BUG = { name: 'bug', color: 'red' }

let app: INestApplication
let jwtService: JwtService
let server: App

function seedProject() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY)

  return { teamId, users, project }
}

function create(userId: string, body: object = BUG, path = labelsPath()) {
  return sendAs(server, jwtService, 'post', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/labels', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets the %s add a label', async (role) => {
    const { users, project } = seedProject()

    const response = await create(users[role].id)

    const { label } = labelResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(label).toMatchObject(BUG)
    expect(db.labels).toHaveLength(1)
    expect(db.labels[0]).toMatchObject({
      id: label.id,
      projectId: project.id,
      nameKey: 'bug',
    })
  })

  test('defaults the colour to gray and trims the name', async () => {
    const { users } = seedProject()

    const response = await create(users[OWNER].id, { name: '  design  ' })

    expect(labelResponseSchema.parse(response.body).label).toMatchObject({
      name: 'design',
      color: 'gray',
    })
  })

  test('keeps the case of the name and stores it lower-cased for the check', async () => {
    const { users } = seedProject()

    await create(users[OWNER].id, { name: 'Bug' })

    expect(db.labels[0]).toMatchObject({ name: 'Bug', nameKey: 'bug' })
  })

  test('accepts the longest name', async () => {
    const { users } = seedProject()

    const response = await create(users[OWNER].id, { name: 'n'.repeat(30) })

    expect(response.status).toBe(201)
  })

  test('has no limit on the number of labels', async () => {
    const { users, project } = seedProject()

    for (let index = 0; index < 60; index += 1) {
      addLabel(project.id, `label-${index}`)
    }

    const response = await create(users[OWNER].id, { name: 'one more' })

    expect(response.status).toBe(201)
    expect(db.labels).toHaveLength(61)
  })

  test('answers 409 NAME_TAKEN for a name used in the project, and stores nothing', async () => {
    const { users, project } = seedProject()

    addLabel(project.id, 'bug')

    const response = await create(users[OWNER].id, { name: 'bug' })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ name: 'NAME_TAKEN' })
    expect(db.labels).toHaveLength(1)
  })

  test.each(['Bug', 'BUG', '  bUg '])(
    'answers 409 for %j: names differ only by case or spaces',
    async (name) => {
      const { users, project } = seedProject()

      addLabel(project.id, 'bug')

      const response = await create(users[OWNER].id, { name })

      expect(response.status).toBe(409)
      expect(db.labels).toHaveLength(1)
    },
  )

  test('lets another project use the same name', async () => {
    const { teamId, users, project } = seedProject()

    const other = addProject(teamId, 'OTH')

    addLabel(other.id, 'bug')

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(201)
    expect(
      db.labels.filter(({ projectId }) => projectId === project.id),
    ).toHaveLength(1)
  })

  test('ignores an id, a name key and a project sent by the client', async () => {
    const { teamId, users, project } = seedProject()

    const other = addProject(teamId, 'OTH')

    const response = await create(users[OWNER].id, {
      ...BUG,
      id: '0195d6c0-0000-7000-8000-000000000001',
      nameKey: 'other',
      projectId: other.id,
    })

    const { label } = labelResponseSchema.parse(response.body)

    expect(label.id).not.toBe(UNKNOWN_ID)
    expect(db.labels[0]).toMatchObject({ projectId: project.id, nameKey: 'bug' })
  })

  test('answers 403 FORBIDDEN to a guest, even one added to the project', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)

    const response = await create(users[GUEST].id)

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(db.labels).toHaveLength(0)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedProject()

    const response = await create(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(db.labels).toHaveLength(0)
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedProject()

    const response = await create(users[OWNER].id, BUG, labelsPath('', 'NOPE'))

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace', async () => {
    const { users } = seedProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    addProject(otherId, 'FOR')

    const response = await create(users[OWNER].id, BUG, labelsPath('', 'FOR'))

    expect(response.status).toBe(404)
    expect(db.labels).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    seedProject()

    const response = await request(server).post(labelsPath()).send(BUG)

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and stores nothing', async () => {
    const { teamId, users } = seedProject()

    addProject(teamId, 'OLD', { archivedAt: new Date() })

    const response = await create(users[OWNER].id, BUG, labelsPath('', 'OLD'))

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.labels).toHaveLength(0)
  })

  test.each([
    ['a missing name', { color: 'red' }, { name: 'REQUIRED' }],
    ['a blank name', { name: '  ' }, { name: 'REQUIRED' }],
    ['a name over 30 characters', { name: 'n'.repeat(31) }, { name: 'TOO_LONG' }],
    ['an unknown colour', { name: 'bug', color: 'teal' }, { color: 'INVALID' }],
  ])('answers 400 for %s, and stores nothing', async (_label, body, details) => {
    const { users } = seedProject()

    const response = await create(users[OWNER].id, body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(db.labels).toHaveLength(0)
  })
})

describe('POST /api/v1/workspaces/:slug/projects/:key/labels over the limit', () => {
  function fill(projectId: string, count: number) {
    Array.from({ length: count }, (_value, index) =>
      addLabel(projectId, `label ${index}`),
    )
  }

  test('takes the last label under the limit', async () => {
    const { users, project } = seedProject()

    fill(project.id, LABELS_PER_PROJECT_MAX - 1)

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(201)
    expect(db.labels).toHaveLength(LABELS_PER_PROJECT_MAX)
  })

  test('answers 409 LABELS_LIMIT at the limit and saves nothing', async () => {
    const { users, project } = seedProject()

    fill(project.id, LABELS_PER_PROJECT_MAX)

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('LABELS_LIMIT')
    expect(db.labels).toHaveLength(LABELS_PER_PROJECT_MAX)
  })

  test('does not count the labels of another project', async () => {
    const { teamId, users } = seedProject()

    const other = addProject(teamId, 'OTH')

    fill(other.id, LABELS_PER_PROJECT_MAX)

    const response = await create(users[OWNER].id)

    expect(response.status).toBe(201)
  })
})
