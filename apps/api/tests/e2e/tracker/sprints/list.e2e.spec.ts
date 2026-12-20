import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { sprintsResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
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

function list(userId: string, path = sprintsPath()) {
  return sendAs(server, jwtService, 'get', userId, path)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/sprints', () => {
  test('answers an empty list for a project without sprints', async () => {
    const { users } = seedSprintProject()

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(sprintsResponseSchema.parse(response.body)).toEqual({ sprints: [] })
  })

  test('lists the sprints by number with every field', async () => {
    const { users, project } = seedSprintProject()

    const second = addSprint(project, { number: 2, name: 'Second' })
    const first = addSprint(project, {
      number: 1,
      name: 'First',
      goal: 'Ship it',
      startDate: new Date('2026-12-14'),
      endDate: new Date('2026-12-28'),
    })

    const response = await list(users[MEMBER].id)

    const { sprints } = sprintsResponseSchema.parse(response.body)

    expect(sprints.map(({ id }) => id)).toEqual([first.id, second.id])
    expect(sprints[0]).toEqual({
      id: first.id,
      number: 1,
      name: 'First',
      goal: 'Ship it',
      startDate: '2026-12-14',
      endDate: '2026-12-28',
      state: 'planned',
      startPoints: null,
      completedPoints: null,
      createdAt: first.createdAt.toISOString(),
      updatedAt: first.updatedAt.toISOString(),
    })
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'lets the %s read, a guest of the project included',
    async (role) => {
      const { users, project } = seedSprintProject()

      addProjectGuest(project, users[GUEST].id)
      addSprint(project)

      const response = await list(users[role].id)

      expect(response.status).toBe(200)
      expect(sprintsResponseSchema.parse(response.body).sprints).toHaveLength(1)
    },
  )

  test('lists the sprints of an archived project and of one with sprints off', async () => {
    const { users, project } = seedSprintProject(false)

    project.archivedAt = new Date()
    addSprint(project)

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(sprintsResponseSchema.parse(response.body).sprints).toHaveLength(1)
  })

  test('lists only the sprints of the project in the path', async () => {
    const { teamId, users, project } = seedSprintProject()

    const other = addProject(teamId, 'OTH', { sprintsEnabled: true })

    addSprint(project)
    addSprint(other)

    const response = await list(users[OWNER].id)

    expect(sprintsResponseSchema.parse(response.body).sprints).toHaveLength(1)
  })

  test('answers 401 without a token', async () => {
    seedSprintProject()

    const response = await request(server).get(sprintsPath())

    expect(response.status).toBe(401)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users } = seedSprintProject()

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to a user of another workspace and for an unknown project', async () => {
    const { users } = seedSprintProject()

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const foreign = await list(stranger.id)
    const unknown = await list(users[OWNER].id, sprintsPath('', 'NOPE'))

    expect(foreign.status).toBe(404)
    expect(unknown.status).toBe(404)
  })

  test('answers 400 for a malformed key', async () => {
    const { users } = seedSprintProject()

    const response = await list(users[OWNER].id, sprintsPath('', 'web'))

    expect(response.status).toBe(400)
  })
})
