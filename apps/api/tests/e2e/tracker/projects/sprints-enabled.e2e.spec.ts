import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  projectsResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const PROJECTS_PATH = '/api/v1/workspaces/team/projects'

let app: INestApplication
let jwtService: JwtService
let server: App

function seed(changes = {}) {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY, changes)

  return { users, project }
}

function patch(userId: string, body: object) {
  return sendAs(server, jwtService, 'patch', userId, `${PROJECTS_PATH}/WEB`, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the sprints switch of a project', () => {
  test('is off for a new project, in the list and when opened', async () => {
    const { users } = seed()

    const list = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      PROJECTS_PATH,
    )
    const open = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      `${PROJECTS_PATH}/WEB`,
    )

    expect(projectsResponseSchema.parse(list.body).projects[0]?.sprintsEnabled).toBe(
      false,
    )
    expect(projectResponseSchema.parse(open.body).project.sprintsEnabled).toBe(false)
  })

  test.each([OWNER, ADMIN])('lets the %s switch it on and off', async (role) => {
    const { users } = seed()

    const on = await patch(users[role].id, { sprintsEnabled: true })

    expect(on.status).toBe(200)
    expect(projectResponseSchema.parse(on.body).project.sprintsEnabled).toBe(true)
    expect(db.projects[0]?.sprintsEnabled).toBe(true)

    const off = await patch(users[role].id, { sprintsEnabled: false })

    expect(projectResponseSchema.parse(off.body).project.sprintsEnabled).toBe(false)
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
