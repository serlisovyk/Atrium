import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG, UNKNOWN_ID } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import { addLabel } from '@tests/support/seed/projects'
import {
  addTask,
  addTaskLabel,
  seedTaskProject,
  taskEventsOf,
} from '@tests/support/seed/tasks'

const { OWNER, MEMBER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function seed() {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[1]?.id ?? '',
    seeded.users[OWNER].id,
  )

  const bug = addLabel(seeded.project.id, 'bug')
  const design = addLabel(seeded.project.id, 'design')

  return { ...seeded, task, bug, design }
}

function update(userId: string, body: object) {
  return sendAs(
    server,
    jwtService,
    'patch',
    userId,
    tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    body,
  )
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the history of the labels of a task', () => {
  test('holds the whole set before and after, in one event', async () => {
    const { users, task, bug, design } = seed()

    addTaskLabel(task.id, bug.id)

    const response = await update(users[MEMBER].id, {
      labelIds: [design.id, bug.id],
    })

    expect(response.status).toBe(200)
    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'labels_changed',
        actorId: users[MEMBER].id,
        before: { labelIds: [bug.id] },
        after: { labelIds: [bug.id, design.id].toSorted() },
      },
    ])
  })

  test('holds the labels set and then cleared', async () => {
    const { users, task, bug } = seed()

    await update(users[OWNER].id, { labelIds: [bug.id] })
    await update(users[OWNER].id, { labelIds: [] })

    const actorId = users[OWNER].id

    expect(taskEventsOf(task.id)).toEqual([
      {
        type: 'labels_changed',
        actorId,
        before: { labelIds: [] },
        after: { labelIds: [bug.id] },
      },
      {
        type: 'labels_changed',
        actorId,
        before: { labelIds: [bug.id] },
        after: { labelIds: [] },
      },
    ])
  })

  test.each([
    ['the same set', (ids: string[]) => ids],
    ['the same set in another order', (ids: string[]) => ids.toReversed()],
    ['the same set with a repeat', (ids: string[]) => [...ids, ...ids]],
  ])('writes no event for %s', async (_label, toBody) => {
    const { users, task, bug, design } = seed()

    addTaskLabel(task.id, bug.id)
    addTaskLabel(task.id, design.id)

    const response = await update(users[OWNER].id, {
      labelIds: toBody([bug.id, design.id]),
    })

    expect(response.status).toBe(200)
    expect(taskEventsOf(task.id)).toEqual([])
  })

  test('writes no event when the body does not name the labels', async () => {
    const { users, task, bug } = seed()

    addTaskLabel(task.id, bug.id)

    await update(users[OWNER].id, { title: 'Renamed' })

    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual(['title_changed'])
  })

  test('is one more event next to those of the other fields of the same request', async () => {
    const { users, task, bug } = seed()

    await update(users[OWNER].id, {
      title: 'Renamed',
      priority: 'high',
      labelIds: [bug.id],
    })

    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual([
      'priority_changed',
      'title_changed',
      'labels_changed',
    ])
  })

  test('writes nothing for a refused set of labels', async () => {
    const { users, task, bug } = seed()

    const response = await update(users[OWNER].id, {
      priority: 'high',
      labelIds: [bug.id, UNKNOWN_ID],
    })

    expect(response.status).toBe(400)
    expect(taskEventsOf(task.id)).toEqual([])
  })

  test('writes no event for a label deleted from the project', async () => {
    const { users, task, bug } = seed()

    await update(users[OWNER].id, { labelIds: [bug.id] })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `/api/v1/workspaces/team/projects/WEB/labels/${bug.id}`,
    )

    expect(response.status).toBe(204)
    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual(['labels_changed'])
  })
})
