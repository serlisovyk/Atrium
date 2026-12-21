import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  projectsResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function seed(changes = {}) {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY, changes)

  return { users, project }
}

function patch(userId: string, body: object) {
  return api.as(userId).patch(API_ROUTES.workspace().project().root, body)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key, the sprints switch', () => {
  test('is off for a new project, in the list and when opened', async () => {
    const { users } = seed()

    const list = await api.as(users[OWNER].id).get(API_ROUTES.workspace().projects)
    const open = await api
      .as(users[OWNER].id)
      .get(API_ROUTES.workspace().project().root)

    expect(projectsResponseSchema.parse(list.body).projects[0]?.sprintsEnabled).toBe(
      false,
    )
    expect(projectResponseSchema.parse(open.body).project.sprintsEnabled).toBe(false)
  })

  test.each([OWNER, ADMIN])('lets the %s switch it on and off', async (role) => {
    const { users } = seed()

    const enableResponse = await patch(users[role].id, { sprintsEnabled: true })

    expect(enableResponse.status).toBe(200)
    expect(
      projectResponseSchema.parse(enableResponse.body).project.sprintsEnabled,
    ).toBe(true)
    expect(db.projects[0]?.sprintsEnabled).toBe(true)

    const disableResponse = await patch(users[role].id, { sprintsEnabled: false })

    expect(
      projectResponseSchema.parse(disableResponse.body).project.sprintsEnabled,
    ).toBe(false)
  })

  test('changes only the switch and keeps the name', async () => {
    const { users } = seed({ name: 'Website' })

    const response = await patch(users[OWNER].id, { sprintsEnabled: true })

    expect(projectResponseSchema.parse(response.body).project.name).toBe('Website')
  })

  test.each([MEMBER, GUEST])('does not let the %s change it', async (role) => {
    const { users, project } = seed()

    addProjectGuest(project, users[GUEST].id)

    const response = await patch(users[role].id, { sprintsEnabled: true })

    expect(response.status).toBe(403)
    expect(db.projects[0]?.sprintsEnabled).toBe(false)
  })

  test('rejects a value that is not a boolean', async () => {
    const { users } = seed()

    const response = await patch(users[OWNER].id, { sprintsEnabled: 'yes' })

    expect(response.status).toBe(400)
  })

  test('is not changed in an archived project', async () => {
    const { users } = seed({ archivedAt: new Date() })

    const response = await patch(users[OWNER].id, { sprintsEnabled: true })

    expect(response.status).toBe(409)
  })
})
