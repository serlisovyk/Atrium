import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskFeedResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { feedPath } from '@tests/support/paths/tasks'
import { addSprint } from '@tests/support/seed/sprints'
import { addTaskEvent, seedCommentedTask } from '@tests/support/seed/tasks'

const { OWNER, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

async function feedOf(userId: string) {
  const response = await sendAs(server, jwtService, 'get', userId, feedPath())

  expect(response.status).toBe(200)

  return taskFeedResponseSchema.parse(response.body).items
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the sprints in the feed of a task', () => {
  test('are resolved to the id and the name of the sprint as it is now', async () => {
    const { users, project, task } = seedCommentedTask()

    const sprint = addSprint(project, { name: 'Launch' })

    addTaskEvent(task.id, users[MEMBER].id, {
      type: 'sprint_changed',
      before: { sprintId: null },
      after: { sprintId: sprint.id },
    })

    sprint.name = 'Launch week'

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({
      kind: 'event',
      type: 'sprint_changed',
      actor: { id: users[MEMBER].id },
      before: { sprintId: null, sprint: null },
      after: { sprintId: sprint.id, sprint: { id: sprint.id, name: 'Launch week' } },
    })
  })

  test('keep the id and lose the name of a sprint that was deleted', async () => {
    const { users, project, task } = seedCommentedTask()

    const sprint = addSprint(project)

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'sprint_changed',
      before: { sprintId: sprint.id },
      after: { sprintId: null },
    })

    db.sprints.splice(db.sprints.indexOf(sprint), 1)

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({
      before: { sprintId: sprint.id, sprint: null },
      after: { sprintId: null, sprint: null },
    })
  })

  test('never show a sprint of another project that an event names', async () => {
    const { users, task } = seedCommentedTask()

    const foreign = addSprint({
      id: crypto.randomUUID(),
      sprintCounter: 0,
    })

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'sprint_changed',
      before: { sprintId: null },
      after: { sprintId: foreign.id },
    })

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({ after: { sprintId: foreign.id, sprint: null } })
  })
})
