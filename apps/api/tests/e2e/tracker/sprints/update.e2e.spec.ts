import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  sprintResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { sprintsPath } from '@tests/support/paths/sprints'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function update(userId: string, id: string, body: object) {
  return sendAs(server, jwtService, 'patch', userId, sprintsPath(`/${id}`), body)
}

function codeOf(response: request.Response) {
  return errorResponseSchema.parse(response.body).error.code
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/sprints/:id', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s change a planned sprint',
    async (role) => {
      const { users, project } = seedSprintProject()

      const sprint = addSprint(project)

      const response = await update(users[role].id, sprint.id, {
        name: '  Launch  ',
        goal: 'Ship it',
        startDate: '2026-12-14',
        endDate: '2026-12-28',
      })

      expect(response.status).toBe(200)
      expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
        id: sprint.id,
        name: 'Launch',
        goal: 'Ship it',
        startDate: '2026-12-14',
        endDate: '2026-12-28',
        state: 'planned',
      })
    },
  )

  test('changes only what the body names and clears a date with null', async () => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project, {
      name: 'Keep',
      goal: 'Goal',
      startDate: new Date('2026-12-14'),
      endDate: new Date('2026-12-28'),
    })

    const response = await update(users[OWNER].id, sprint.id, { endDate: null })

    expect(sprintResponseSchema.parse(response.body).sprint).toMatchObject({
      name: 'Keep',
      goal: 'Goal',
      startDate: '2026-12-14',
      endDate: null,
    })
  })

  test('checks a new date against the stored one', async () => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project, { startDate: new Date('2026-12-14') })

    const response = await update(users[OWNER].id, sprint.id, {
      endDate: '2026-12-01',
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      endDate: 'MISMATCH',
    })
    expect(db.sprints[0]?.endDate).toBeNull()
  })

  test.each(['active', 'completed'] as const)(
    'answers 409 SPRINT_STATE for a %s sprint',
    async (state) => {
      const { users, project } = seedSprintProject()

      const sprint = addSprint(project, { state })

      const response = await update(users[OWNER].id, sprint.id, { name: 'New' })

      expect(response.status).toBe(409)
      expect(codeOf(response)).toBe('SPRINT_STATE')
      expect(db.sprints[0]?.name).toBe(sprint.name)
    },
  )

  test.each([
    ['an empty body', {}],
    ['a blank name', { name: ' ' }],
    ['a state', { state: 'active' }],
  ])('answers 400 for %s', async (_label, body) => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project)

    const response = await update(users[OWNER].id, sprint.id, body)

    expect(response.status).toBe(400)
  })

  test('answers 400 for an id that is not a uuid', async () => {
    const { users } = seedSprintProject()

    const response = await update(users[OWNER].id, 'one', { name: 'New' })

    expect(response.status).toBe(400)
  })

  test('does not let a guest change a sprint', async () => {
    const { users, project } = seedSprintProject()

    addProjectGuest(project, users[GUEST].id)

    const sprint = addSprint(project)

    const response = await update(users[GUEST].id, sprint.id, { name: 'New' })

    expect(response.status).toBe(403)
  })

  test('answers 409 SPRINTS_DISABLED while the project has sprints off', async () => {
    const { users, project } = seedSprintProject(false)

    const sprint = addSprint(project)

    const response = await update(users[OWNER].id, sprint.id, { name: 'New' })

    expect(response.status).toBe(409)
    expect(codeOf(response)).toBe('SPRINTS_DISABLED')
  })

  test('answers 409 PROJECT_ARCHIVED in an archived project', async () => {
    const { users, project } = seedSprintProject()

    project.archivedAt = new Date()

    const sprint = addSprint(project)

    const response = await update(users[OWNER].id, sprint.id, { name: 'New' })

    expect(codeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 401 without a token', async () => {
    const { project } = seedSprintProject()

    const sprint = addSprint(project)

    const response = await request(server)
      .patch(sprintsPath(`/${sprint.id}`))
      .send({ name: 'New' })

    expect(response.status).toBe(401)
  })

  test('answers 404 for an unknown sprint and for a sprint of another project', async () => {
    const { teamId, users } = seedSprintProject()

    const other = addProject(teamId, 'OTH', { sprintsEnabled: true })

    const foreignSprint = addSprint(other)

    const unknown = await update(users[OWNER].id, UNKNOWN_ID, { name: 'New' })
    const foreign = await update(users[OWNER].id, foreignSprint.id, { name: 'New' })

    expect(unknown.status).toBe(404)
    expect(foreign.status).toBe(404)
    expect(db.sprints[0]?.name).toBe(foreignSprint.name)
  })

  test('answers 404 to a user of another workspace', async () => {
    const { project } = seedSprintProject()

    const sprint = addSprint(project)

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const response = await update(stranger.id, sprint.id, { name: 'Taken' })

    expect(response.status).toBe(404)
    expect(db.sprints[0]?.name).toBe(sprint.name)
  })
})
