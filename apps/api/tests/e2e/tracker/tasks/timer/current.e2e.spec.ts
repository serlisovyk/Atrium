import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { timerResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { seedCommentedTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'

const { OWNER, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function read(userId: string) {
  return api.as(userId).get(API_ROUTES.timer.current)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/timer', () => {
  test('gives the timer of the caller with its task', async () => {
    const { users, project, task } = seedCommentedTask()

    const timer = addTaskTimer(task.id, users[MEMBER].id)

    const response = await read(users[MEMBER].id)

    expect(response.status).toBe(200)
    expect(timerResponseSchema.parse(response.body).timer).toEqual({
      id: timer.id,
      startedAt: '2026-12-11T10:00:00.000Z',
      date: '2026-12-11',
      task: {
        id: task.id,
        number: task.number,
        title: task.title,
        projectId: project.id,
        projectKey: PROJECT_KEY,
        workspaceSlug: TEAM_SLUG,
      },
    })
  })

  test('gives null when nothing runs, and never the timer of someone else', async () => {
    const { users, task } = seedCommentedTask()

    addTaskTimer(task.id, users[OWNER].id)

    const response = await read(users[MEMBER].id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ timer: null })
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.get(API_ROUTES.timer.current)

    expect(response.status).toBe(401)
  })
})
