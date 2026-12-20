import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addStatus } from '@tests/support/seed/projects'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

const CLOSED_AT = new Date('2026-12-09T09:00:00.000Z')

let app: INestApplication
let jwtService: JwtService
let server: App

function statusPath(statusId: string | undefined) {
  return `/api/v1/workspaces/team/projects/WEB/statuses/${statusId}`
}

function seed() {
  const { users, project, statuses } = seedTaskProject()

  const [backlog, unstarted, started, done, canceled] = statuses

  return { users, project, backlog, unstarted, started, done, canceled }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE a status that holds tasks', () => {
  test('answers 400 when moveTo is missing, and deletes nothing', async () => {
    const { users, project, unstarted } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      statusPath(unstarted?.id),
    )

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual({ moveTo: 'REQUIRED' })
    expect(db.statuses).toHaveLength(5)
    expect(db.tasks).toHaveLength(1)
  })

  test('moves the tasks, subtasks included, to the status in moveTo', async () => {
    const { users, project, backlog, unstarted, started } = seed()

    const parent = addTask(project, unstarted?.id ?? '', users[OWNER].id)

    addTask(project, unstarted?.id ?? '', users[OWNER].id, { parentId: parent.id })
    const untouched = addTask(project, backlog?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${statusPath(unstarted?.id)}?moveTo=${started?.id}`,
    )

    expect(response.status).toBe(204)
    expect(db.statuses.some(({ id }) => id === unstarted?.id)).toBe(false)
    expect(db.tasks.map(({ statusId }) => statusId)).toEqual([
      started?.id,
      started?.id,
      untouched.statusId,
    ])
  })

  test('sets the closing time of tasks moved into done', async () => {
    const { users, project, unstarted, done } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${statusPath(unstarted?.id)}?moveTo=${done?.id}`,
    )

    expect(db.tasks[0]?.closedAt).toBeInstanceOf(Date)
  })

  test('keeps the closing time of closed tasks moved into done', async () => {
    const { users, project, canceled, done } = seed()

    addTask(project, canceled?.id ?? '', users[OWNER].id, { closedAt: CLOSED_AT })

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${statusPath(canceled?.id)}?moveTo=${done?.id}`,
    )

    expect(db.tasks[0]?.closedAt).toEqual(CLOSED_AT)
  })

  test('clears the closing time of closed tasks moved into an open status', async () => {
    const { users, project, canceled, started } = seed()

    addTask(project, canceled?.id ?? '', users[OWNER].id, { closedAt: CLOSED_AT })

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${statusPath(canceled?.id)}?moveTo=${started?.id}`,
    )

    expect(db.tasks[0]?.closedAt).toBeNull()
  })

  test('moves the tasks in the trash too, with no history event for them', async () => {
    const { users, project, unstarted, started } = seed()

    const live = addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const trashed = addTask(project, unstarted?.id ?? '', users[OWNER].id, {
      deletedAt: new Date('2026-12-15T10:00:00.000Z'),
    })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${statusPath(unstarted?.id)}?moveTo=${started?.id}`,
    )

    expect(response.status).toBe(204)
    expect(db.tasks.map(({ statusId }) => statusId)).toEqual([
      started?.id,
      started?.id,
    ])
    expect(taskEventsOf(live.id)).toHaveLength(1)
    expect(taskEventsOf(trashed.id)).toEqual([])
  })

  test('needs a moveTo when only tasks in the trash hold the status, and deletes nothing', async () => {
    const { users, project, unstarted } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id, {
      deletedAt: new Date('2026-12-15T10:00:00.000Z'),
    })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      statusPath(unstarted?.id),
    )

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      moveTo: 'REQUIRED',
    })
    expect(db.statuses).toHaveLength(5)
  })

  test('still needs no moveTo for a status without tasks', async () => {
    const { users, project, backlog, unstarted } = seed()

    addTask(project, backlog?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      statusPath(unstarted?.id),
    )

    expect(response.status).toBe(204)
  })

  test('answers 400 for a moveTo that is not a status of the project, and moves nothing', async () => {
    const { users, project, unstarted } = seed()

    addTask(project, unstarted?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${statusPath(unstarted?.id)}?moveTo=${UNKNOWN_ID}`,
    )

    expect(response.status).toBe(400)
    expect(db.tasks[0]?.statusId).toBe(unstarted?.id)
    expect(db.statuses).toHaveLength(5)
  })
})

describe('PATCH the category of a status that holds tasks', () => {
  test('sets the closing time of its tasks when it becomes done', async () => {
    const { users, project, started } = seed()

    addTask(project, started?.id ?? '', users[OWNER].id)

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      statusPath(started?.id),
      { category: 'done' },
    )

    expect(response.status).toBe(200)
    expect(db.tasks[0]?.closedAt).toBeInstanceOf(Date)
  })

  test('clears the closing time of its tasks when it becomes open', async () => {
    const { users, project, done } = seed()

    addStatus(project.id, 'zz', { category: 'done' })
    addTask(project, done?.id ?? '', users[OWNER].id, { closedAt: CLOSED_AT })

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      statusPath(done?.id),
      { category: 'started' },
    )

    expect(response.status).toBe(200)
    expect(db.tasks[0]?.closedAt).toBeNull()
  })

  test('keeps the closing time when the status goes from done to canceled', async () => {
    const { users, project, done } = seed()

    addStatus(project.id, 'zz', { category: 'done' })
    addTask(project, done?.id ?? '', users[OWNER].id, { closedAt: CLOSED_AT })

    await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      statusPath(done?.id),
      {
        category: 'canceled',
      },
    )

    expect(db.tasks[0]?.closedAt).toEqual(CLOSED_AT)
  })

  test('leaves the tasks alone when only the name changes', async () => {
    const { users, project, done } = seed()

    addTask(project, done?.id ?? '', users[OWNER].id, { closedAt: CLOSED_AT })

    await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      statusPath(done?.id),
      {
        name: 'Shipped',
      },
    )

    expect(db.tasks[0]?.closedAt).toEqual(CLOSED_AT)
  })

  test('changes nothing in the tasks when the change is refused', async () => {
    const { users, project, done } = seed()

    addTask(project, done?.id ?? '', users[OWNER].id, { closedAt: CLOSED_AT })

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      statusPath(done?.id),
      { category: 'started' },
    )

    expect(response.status).toBe(409)
    expect(db.tasks[0]?.closedAt).toEqual(CLOSED_AT)
  })
})
