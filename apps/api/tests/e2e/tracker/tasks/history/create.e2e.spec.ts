import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const CREATED = { type: 'created', before: null, after: null }

let app: INestApplication
let jwtService: JwtService
let server: App

function create(userId: string, body: object) {
  return sendAs(server, jwtService, 'post', userId, tasksPath(), body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the history of a created task', () => {
  test('holds one event of the kind created, made by the caller', async () => {
    const { users } = seedTaskProject()

    const response = await create(users[MEMBER].id, {
      title: 'Plan the launch',
      assigneeId: users[OWNER].id,
      priority: 'high',
      dueDate: '2026-12-31',
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(taskEventsOf(task.id)).toEqual([
      { ...CREATED, actorId: users[MEMBER].id },
    ])
    expect(db.taskEvents).toHaveLength(1)
  })

  test('is only on the subtask when a subtask is created, the parent gets nothing', async () => {
    const { users, project, statuses } = seedTaskProject()

    const parent = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const response = await create(users[OWNER].id, {
      title: 'Write the copy',
      parentId: parent.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(taskEventsOf(task.id)).toEqual([{ ...CREATED, actorId: users[OWNER].id }])
    expect(taskEventsOf(parent.id)).toEqual([])
  })

  test.each([
    ['a title that is empty', { title: '' }, 400, OWNER],
    [
      'a parent that does not exist',
      { title: 'A', parentId: UNKNOWN_ID },
      422,
      OWNER,
    ],
    [
      'an assignee who cannot see the project',
      { title: 'A', assigneeId: UNKNOWN_ID },
      422,
      OWNER,
    ],
    ['a caller that is a guest', { title: 'A' }, 403, GUEST],
  ])('is empty after %s', async (_label, body, status, role) => {
    const { users } = seedTaskProject()

    const response = await create(users[role].id, body)

    expect(response.status).toBe(status)
    expect(db.taskEvents).toEqual([])
  })
})
