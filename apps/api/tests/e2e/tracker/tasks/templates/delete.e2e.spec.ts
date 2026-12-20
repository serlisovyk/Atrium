import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { taskTemplatesPath } from '@tests/support/paths/task-templates'
import { addLabel, addProject } from '@tests/support/seed/projects'
import {
  addTaskTemplate,
  addTaskTemplateLabel,
} from '@tests/support/seed/task-templates'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seedTemplate() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY)

  const template = addTaskTemplate(project.id, 'Bug')

  return { teamId, users, project, template }
}

function remove(userId: string, id: string, key = PROJECT_KEY) {
  const path = taskTemplatesPath(`/${id}`, key)

  return sendAs(server, jwtService, 'delete', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/task-templates/:id', () => {
  test.each([OWNER, ADMIN])('lets the %s delete a template', async (role) => {
    const { users, project, template } = seedTemplate()

    addTaskTemplateLabel(template.id, addLabel(project.id, 'bug').id)

    const response = await remove(users[role].id, template.id)

    expect(response.status).toBe(204)
    expect(db.taskTemplates).toHaveLength(0)
    expect(db.taskTemplateLabels).toHaveLength(0)
    expect(db.labels).toHaveLength(1)
  })

  test('keeps the other templates', async () => {
    const { users, project, template } = seedTemplate()

    addTaskTemplate(project.id, 'Review')

    await remove(users[OWNER].id, template.id)

    expect(db.taskTemplates.map(({ name }) => name)).toEqual(['Review'])
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (role) => {
    const { users, template } = seedTemplate()

    const response = await remove(users[role].id, template.id)

    expect(response.status).toBe(403)
    expect(db.taskTemplates).toHaveLength(1)
  })

  test('answers 404 for a template that does not exist', async () => {
    const { users } = seedTemplate()

    const response = await remove(users[OWNER].id, UNKNOWN_ID)

    expect(response.status).toBe(404)
  })

  test('answers 404 for a template of another project, and keeps it', async () => {
    const { teamId, users } = seedTemplate()

    const foreign = addTaskTemplate(addProject(teamId, 'OTH').id, 'Review')

    const response = await remove(users[OWNER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.taskTemplates).toHaveLength(2)
  })

  test('answers 404 for a template of another workspace, and keeps it', async () => {
    const { users } = seedTemplate()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addTaskTemplate(addProject(otherId, 'FOR').id, 'Review')

    const response = await remove(users[OWNER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.taskTemplates).toHaveLength(2)
  })

  test('answers 404 to someone outside the workspace', async () => {
    const { template } = seedTemplate()

    const response = await remove(addUser('Stan').id, template.id)

    expect(response.status).toBe(404)
    expect(db.taskTemplates).toHaveLength(1)
  })

  test('answers 401 without a token', async () => {
    const { template } = seedTemplate()

    const response = await request(server).delete(
      taskTemplatesPath(`/${template.id}`),
    )

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project, and keeps the template', async () => {
    const { teamId, users } = seedTemplate()

    const old = addProject(teamId, 'OLD', { archivedAt: new Date() })

    const template = addTaskTemplate(old.id, 'Old')

    const response = await remove(users[OWNER].id, template.id, 'OLD')

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.taskTemplates).toHaveLength(2)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedTemplate()

    const response = await remove(users[OWNER].id, 'one')

    expect(response.status).toBe(400)
  })
})
