import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { sprintsPath } from '@tests/support/paths/sprints'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function remove(userId: string, id: string) {
  return sendAs(server, jwtService, 'delete', userId, sprintsPath(`/${id}`))
}

function codeOf(response: request.Response) {
  return errorResponseSchema.parse(response.body).error.code
}

function seed() {
  const seeded = seedSprintProject()

  const [status] = addStatuses(seeded.project.id, ['unstarted'])

  return { ...seeded, statusId: status?.id ?? '' }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/sprints/:id', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s delete a planned sprint',
    async (role) => {
      const { users, project } = seed()

      const sprint = addSprint(project)

      const response = await remove(users[role].id, sprint.id)

      expect(response.status).toBe(204)
      expect(db.sprints).toHaveLength(0)
    },
  )

  test('puts the tasks of the sprint, subtasks included, back in the backlog', async () => {
    const { users, project, statusId } = seed()

    const sprint = addSprint(project)

    const task = addTask(project, statusId, users[OWNER].id, {
      sprintId: sprint.id,
    })
    const subtask = addTask(project, statusId, users[OWNER].id, {
      sprintId: sprint.id,
      parentId: task.id,
    })
    const elsewhere = addTask(project, statusId, users[OWNER].id)

    await remove(users[MEMBER].id, sprint.id)

    expect(db.tasks.map(({ sprintId }) => sprintId)).toEqual([null, null, null])
    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'sprint_changed',
        actorId: users[MEMBER].id,
        before: { sprintId: sprint.id },
        after: { sprintId: null },
      },
    ])
    expect(taskEventsOf(subtask.id)).toHaveLength(1)
    expect(taskEventsOf(elsewhere.id)).toEqual([])
  })

  test('keeps the tasks of the other sprints', async () => {
    const { users, project, statusId } = seed()

    const doomed = addSprint(project)
    const kept = addSprint(project)

    const task = addTask(project, statusId, users[OWNER].id, { sprintId: kept.id })

    await remove(users[OWNER].id, doomed.id)

    expect(db.tasks.find(({ id }) => id === task.id)?.sprintId).toBe(kept.id)
  })

  test.each(['active', 'completed'] as const)(
    'answers 409 SPRINT_STATE for a %s sprint',
    async (state) => {
      const { users, project } = seed()

      const sprint = addSprint(project, { state })

      const response = await remove(users[OWNER].id, sprint.id)

      expect(response.status).toBe(409)
      expect(codeOf(response)).toBe('SPRINT_STATE')
      expect(db.sprints).toHaveLength(1)
    },
  )

  test('does not let a guest delete a sprint', async () => {
    const { users, project } = seed()

    addProjectGuest(project, users[GUEST].id)

    const sprint = addSprint(project)

    const response = await remove(users[GUEST].id, sprint.id)

    expect(response.status).toBe(403)
    expect(db.sprints).toHaveLength(1)
  })

  test('answers 409 SPRINTS_DISABLED while the project has sprints off', async () => {
    const { users, project } = seed()

    project.sprintsEnabled = false

    const sprint = addSprint(project)

    const response = await remove(users[OWNER].id, sprint.id)

    expect(codeOf(response)).toBe('SPRINTS_DISABLED')
  })

  test('answers 409 PROJECT_ARCHIVED in an archived project', async () => {
    const { users, project } = seed()

    project.archivedAt = new Date()

    const sprint = addSprint(project)

    const response = await remove(users[OWNER].id, sprint.id)

    expect(codeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 401 without a token', async () => {
    const { project } = seed()

    const sprint = addSprint(project)

    const response = await request(server).delete(sprintsPath(`/${sprint.id}`))

    expect(response.status).toBe(401)
  })

  test('answers 404 for an unknown sprint and for a sprint of another project', async () => {
    const { teamId, users } = seed()

    const other = addProject(teamId, 'OTH', { sprintsEnabled: true })

    const foreignSprint = addSprint(other)

    const unknown = await remove(users[OWNER].id, UNKNOWN_ID)
    const foreign = await remove(users[OWNER].id, foreignSprint.id)

    expect(unknown.status).toBe(404)
    expect(foreign.status).toBe(404)
    expect(db.sprints).toHaveLength(1)
  })

  test('answers 404 to a user of another workspace', async () => {
    const { project } = seed()

    const sprint = addSprint(project)

    const stranger = addUser('Stranger')
    const other = addWorkspace('other')
    join(stranger.id, other.id, OWNER)

    const response = await remove(stranger.id, sprint.id)

    expect(response.status).toBe(404)
    expect(db.sprints).toHaveLength(1)
  })
})
