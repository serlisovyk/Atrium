import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { db, resetFakePrisma } from '../../../../support/fake-prisma'
import { sendAs } from '../../../../support/requests'
import { addTask } from '../../../../support/seed'
import { seedTaskProject, taskEventsOf } from '../../../../support/tasks'
import { createTestApp } from '../../../../support/test-app'

const { OWNER, ADMIN } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seed() {
  const { users, project, statuses } = seedTaskProject()

  const [backlog, unstarted, started, done] = statuses

  return { users, project, backlog, unstarted, started, done }
}

function statusPath(statusId: string | undefined) {
  return `/api/v1/workspaces/team/projects/WEB/statuses/${statusId}`
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the history of the tasks of a deleted status', () => {
  test('holds a status change for every task that moved, made by the caller', async () => {
    const { users, project, unstarted, done } = seed()

    const parent = addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const subtask = addTask(project, unstarted?.id ?? '', users[OWNER].id, {
      parentId: parent.id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[ADMIN].id,
      `${statusPath(unstarted?.id)}?moveTo=${done?.id}`,
    )

    const moved = {
      type: 'status_changed',
      actorId: users[ADMIN].id,
      before: { statusId: unstarted?.id, category: 'unstarted' },
      after: { statusId: done?.id, category: 'done' },
    }

    expect(response.status).toBe(204)
    expect(taskEventsOf(parent.id)).toEqual([moved])
    expect(taskEventsOf(subtask.id)).toEqual([moved])
    expect(db.taskEvents).toHaveLength(2)
  })

  test('holds nothing for the tasks of the other statuses', async () => {
    const { users, project, backlog, unstarted, started } = seed()

    const untouched = addTask(project, backlog?.id ?? '', users[OWNER].id)

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${statusPath(unstarted?.id)}?moveTo=${started?.id}`,
    )

    expect(taskEventsOf(untouched.id)).toEqual([])
    expect(db.taskEvents).toHaveLength(1)
  })

  test('is empty when the status held no tasks', async () => {
    const { users, unstarted } = seed()

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      statusPath(unstarted?.id),
    )

    expect(response.status).toBe(204)
    expect(db.taskEvents).toEqual([])
  })

  test('is empty when the delete is refused for a missing moveTo', async () => {
    const { users, project, unstarted } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      statusPath(unstarted?.id),
    )

    expect(response.status).toBe(400)
    expect(db.taskEvents).toEqual([])
  })

  test('is empty when only the category of a status changes', async () => {
    const { users, project, unstarted } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      statusPath(unstarted?.id),
      { category: 'done' },
    )

    expect(response.status).toBe(200)
    expect(db.taskEvents).toEqual([])
  })
})
