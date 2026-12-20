import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { labelsResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { labelsPath } from '@tests/support/paths/labels'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seedProject() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY)

  return { teamId, users, project }
}

function list(userId: string, path = labelsPath()) {
  return sendAs(server, jwtService, 'get', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/labels', () => {
  test('lists the labels of the project by name, without regard to case', async () => {
    const { users, project } = seedProject()

    const design = addLabel(project.id, 'design', { color: 'purple' })
    const bug = addLabel(project.id, 'Bug', { color: 'red' })
    const alpha = addLabel(project.id, 'alpha')

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(labelsResponseSchema.parse(response.body).labels).toEqual([
      { id: alpha.id, name: 'alpha', color: 'gray' },
      { id: bug.id, name: 'Bug', color: 'red' },
      { id: design.id, name: 'design', color: 'purple' },
    ])
  })

  test('answers an empty list for a project without labels', async () => {
    const { users } = seedProject()

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ labels: [] })
  })

  test('lists the labels of this project only', async () => {
    const { teamId, users, project } = seedProject()

    const other = addProject(teamId, 'OTH')

    addLabel(project.id, 'bug')
    addLabel(other.id, 'other')

    const response = await list(users[OWNER].id)

    expect(
      labelsResponseSchema.parse(response.body).labels.map(({ name }) => name),
    ).toEqual(['bug'])
  })

  test.each([OWNER, ADMIN, MEMBER])('lets the %s read the labels', async (role) => {
    const { users, project } = seedProject()

    addLabel(project.id, 'bug')

    const response = await list(users[role].id)

    expect(response.status).toBe(200)
    expect(labelsResponseSchema.parse(response.body).labels).toHaveLength(1)
  })

  test('lets a guest added to the project read the labels', async () => {
    const { users, project } = seedProject()

    addLabel(project.id, 'bug')
    addProjectGuest(project, users[GUEST].id)

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(200)
    expect(labelsResponseSchema.parse(response.body).labels).toHaveLength(1)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, project } = seedProject()

    addLabel(project.id, 'bug')

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('lists the labels of an archived project', async () => {
    const { teamId, users } = seedProject()

    const archived = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addLabel(archived.id, 'bug')

    const response = await list(users[OWNER].id, labelsPath('', 'OLD'))

    expect(response.status).toBe(200)
    expect(labelsResponseSchema.parse(response.body).labels).toHaveLength(1)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { project } = seedProject()

    addLabel(project.id, 'bug')

    const response = await list(addUser('Stan').id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('bug')
  })

  test('answers 404 for a project that does not exist', async () => {
    const { users } = seedProject()

    const response = await list(users[OWNER].id, labelsPath('', 'NOPE'))

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace', async () => {
    const { users } = seedProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addProject(otherId, 'FOR')

    addLabel(foreign.id, 'secret')

    const response = await list(users[OWNER].id, labelsPath('', 'FOR'))

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('secret')
  })

  test('answers 400 for a malformed project key', async () => {
    const { users } = seedProject()

    const response = await list(users[OWNER].id, labelsPath('', 'web'))

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedProject()

    const response = await request(server).get(labelsPath())

    expect(response.status).toBe(401)
  })
})
