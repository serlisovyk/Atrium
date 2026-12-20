import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seed(isEnabled = true) {
  const seeded = seedTaskProject()

  seeded.project.sprintsEnabled = isEnabled

  const statusId = seeded.statuses[0]?.id ?? ''
  const task = addTask(seeded.project, statusId, seeded.users[OWNER].id)

  return { ...seeded, statusId, task }
}

function update(userId: string, body: object, number = 1) {
  return sendAs(
    server,
    jwtService,
    'patch',
    userId,
    tasksPath(PROJECT_KEY, TEAM_SLUG, `/${number}`),
    body,
  )
}

function create(userId: string, body: object) {
  return sendAs(server, jwtService, 'post', userId, tasksPath(), body)
}

function bodyOf(response: request.Response) {
  return errorResponseSchema.parse(response.body).error
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the sprint of a task', () => {
  test('a task is in no sprint until it is put in one', async () => {
    const { users } = seed()

    const response = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )

    expect(taskResponseSchema.parse(response.body).task.sprintId).toBeNull()
  })

  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s put a task in a planned sprint and take it out',
    async (role) => {
      const { users, project, task } = seed()

      const sprint = addSprint(project)

      const put = await update(users[role].id, { sprintId: sprint.id })

      expect(put.status).toBe(200)
      expect(taskResponseSchema.parse(put.body).task.sprintId).toBe(sprint.id)
      expect(db.tasks.find(({ id }) => id === task.id)?.sprintId).toBe(sprint.id)

      const out = await update(users[role].id, { sprintId: null })

      expect(taskResponseSchema.parse(out.body).task.sprintId).toBeNull()
    },
  )

  test('creates a task in an active sprint', async () => {
    const { users, project } = seed()

    const sprint = addSprint(project, { state: 'active' })

    const response = await create(users[MEMBER].id, {
      title: 'Planned',
      sprintId: sprint.id,
    })

    expect(response.status).toBe(201)
    expect(taskResponseSchema.parse(response.body).task.sprintId).toBe(sprint.id)
  })

  test('writes one sprint_changed event with the old and the new sprint', async () => {
    const { users, project, task } = seed()

    const first = addSprint(project)
    const second = addSprint(project)

    await update(users[OWNER].id, { sprintId: first.id })
    await update(users[OWNER].id, { sprintId: first.id })
    await update(users[OWNER].id, { sprintId: second.id })

    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'sprint_changed',
        actorId: users[OWNER].id,
        before: { sprintId: null },
        after: { sprintId: first.id },
      },
      {
        type: 'sprint_changed',
        actorId: users[OWNER].id,
        before: { sprintId: first.id },
        after: { sprintId: second.id },
      },
    ])
  })

  test.each(['completed', 'missing', 'foreign'])(
    'refuses a %s sprint, 400 with the field',
    async (kind) => {
      const { users, project } = seed()

      const other = seedTaskProject()

      const sprints = {
        completed: addSprint(project, { state: 'completed' }).id,
        missing: crypto.randomUUID(),
        foreign: addSprint(other.project).id,
      }

      const response = await update(users[OWNER].id, {
        sprintId: sprints[kind as keyof typeof sprints],
      })

      expect(response.status).toBe(400)
      expect(bodyOf(response).details).toEqual({ sprintId: 'INVALID' })
    },
  )

  test('refuses a sprint while sprints are switched off, 409 SPRINTS_DISABLED', async () => {
    const { users, project } = seed(false)

    const sprint = addSprint(project)

    const changed = await update(users[OWNER].id, { sprintId: sprint.id })
    const created = await create(users[OWNER].id, {
      title: 'No',
      sprintId: sprint.id,
    })

    expect(changed.status).toBe(409)
    expect(bodyOf(changed).code).toBe('SPRINTS_DISABLED')
    expect(created.status).toBe(409)
  })

  test('lets a task leave its sprint while sprints are switched off', async () => {
    const { users, project, task } = seed(false)

    const sprint = addSprint(project)

    task.sprintId = sprint.id

    const response = await update(users[OWNER].id, { sprintId: null })

    expect(response.status).toBe(200)
    expect(taskResponseSchema.parse(response.body).task.sprintId).toBeNull()
  })

  test('does not let a guest change the sprint', async () => {
    const { users, project, task } = seed()

    addProjectGuest(project, users[GUEST].id)

    const sprint = addSprint(project)

    const response = await update(users[GUEST].id, { sprintId: sprint.id })

    expect(response.status).toBe(403)
    expect(task.sprintId).toBeNull()
  })

  describe('subtasks', () => {
    test('a subtask follows its parent: created under it, or moved under it', async () => {
      const { users, project, statusId, task } = seed()

      const sprint = addSprint(project)

      task.sprintId = sprint.id

      const created = await create(users[OWNER].id, {
        title: 'Child',
        parentId: task.id,
      })

      expect(taskResponseSchema.parse(created.body).task.sprintId).toBe(sprint.id)

      const loose = addTask(project, statusId, users[OWNER].id)

      const moved = await update(
        users[OWNER].id,
        { parentId: task.id },
        loose.number,
      )

      expect(taskResponseSchema.parse(moved.body).task.sprintId).toBe(sprint.id)
    })

    test('refuses a sprint sent for a subtask, 422 NOT_FOR_SUBTASK', async () => {
      const { users, project, statusId, task } = seed()

      const sprint = addSprint(project)
      const child = addTask(project, statusId, users[OWNER].id, {
        parentId: task.id,
      })

      const changed = await update(
        users[OWNER].id,
        { sprintId: sprint.id },
        child.number,
      )
      const created = await create(users[OWNER].id, {
        title: 'Child',
        parentId: task.id,
        sprintId: sprint.id,
      })

      expect(changed.status).toBe(422)
      expect(bodyOf(changed).code).toBe('NOT_FOR_SUBTASK')
      expect(created.status).toBe(422)
    })

    test('changing the sprint of a parent moves its subtasks with an event each', async () => {
      const { users, project, statusId, task } = seed()

      const sprint = addSprint(project)
      const child = addTask(project, statusId, users[OWNER].id, {
        parentId: task.id,
      })
      const other = addTask(project, statusId, users[OWNER].id)

      await update(users[OWNER].id, { sprintId: sprint.id })

      expect(db.tasks.find(({ id }) => id === child.id)?.sprintId).toBe(sprint.id)
      expect(db.tasks.find(({ id }) => id === other.id)?.sprintId).toBeNull()
      expect(taskEventsOf(child.id)).toEqual([
        {
          type: 'sprint_changed',
          actorId: users[OWNER].id,
          before: { sprintId: null },
          after: { sprintId: sprint.id },
        },
      ])

      await update(users[OWNER].id, { sprintId: null })

      expect(db.tasks.find(({ id }) => id === child.id)?.sprintId).toBeNull()
    })
  })
})
