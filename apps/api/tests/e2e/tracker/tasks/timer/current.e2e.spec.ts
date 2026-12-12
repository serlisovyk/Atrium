import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { timerResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { resetFakePrisma } from '../../../../support/fake-prisma'
import { sendAs } from '../../../../support/requests'
import { addTaskTimer } from '../../../../support/seed'
import { seedCommentedTask, TIMER_PATH } from '../../../../support/tasks'
import { createTestApp } from '../../../../support/test-app'

const { OWNER, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function read(userId: string) {
  return sendAs(server, jwtService, 'get', userId, TIMER_PATH)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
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
        projectKey: 'WEB',
        workspaceSlug: 'team',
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
    const response = await request(server).get(TIMER_PATH)

    expect(response.status).toBe(401)
  })
})
