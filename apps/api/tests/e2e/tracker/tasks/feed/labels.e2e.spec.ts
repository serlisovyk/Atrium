import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskFeedResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { labelsPath } from '@tests/support/paths/labels'
import { feedPath, tasksPath } from '@tests/support/paths/tasks'
import { addLabel, addProjectGuest } from '@tests/support/seed/projects'
import { addTaskEvent, seedCommentedTask } from '@tests/support/seed/tasks'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const FIRST_MS = Date.UTC(2026, 11, 9, 10)

const MINUTE_MS = 60_000

let app: INestApplication
let jwtService: JwtService
let server: App

function atMinute(minute: number) {
  return new Date(FIRST_MS + minute * MINUTE_MS)
}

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

describe('the labels in the feed of a task', () => {
  test('are resolved to the label objects as they are now', async () => {
    const { users, project, task } = seedCommentedTask()

    const bug = addLabel(project.id, 'bug', { color: 'red' })
    const design = addLabel(project.id, 'design', { color: 'purple' })

    addTaskEvent(
      task.id,
      users[MEMBER].id,
      {
        type: 'labels_changed',
        before: { labelIds: [bug.id] },
        after: { labelIds: [bug.id, design.id] },
      },
      atMinute(1),
    )

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({
      kind: 'event',
      type: 'labels_changed',
      actor: { id: users[MEMBER].id, name: 'Mia' },
      before: { labels: [{ id: bug.id, name: 'bug', color: 'red' }] },
      after: {
        labels: [
          { id: bug.id, name: 'bug', color: 'red' },
          { id: design.id, name: 'design', color: 'purple' },
        ],
      },
    })
  })

  test('show a renamed label under its new name', async () => {
    const { users, project, task } = seedCommentedTask()

    const bug = addLabel(project.id, 'bug')

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'labels_changed',
      before: { labelIds: [] },
      after: { labelIds: [bug.id] },
    })

    bug.name = 'defect'

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({
      after: { labels: [{ id: bug.id, name: 'defect' }] },
    })
  })

  test('drop a label that was deleted, and keep the others', async () => {
    const { users, project, task } = seedCommentedTask()

    const bug = addLabel(project.id, 'bug')
    const design = addLabel(project.id, 'design')

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'labels_changed',
      before: { labelIds: [bug.id] },
      after: { labelIds: [bug.id, design.id] },
    })

    db.labels.splice(db.labels.indexOf(bug), 1)

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({
      before: { labels: [] },
      after: { labels: [{ id: design.id, name: 'design' }] },
    })
  })

  test('never show a label of another project that an event names', async () => {
    const { users, task } = seedCommentedTask()

    const foreign = addLabel(crypto.randomUUID(), 'foreign')

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'labels_changed',
      before: { labelIds: [] },
      after: { labelIds: [foreign.id] },
    })

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({ after: { labels: [] } })
  })

  test('let a guest of the project read them', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)

    const bug = addLabel(project.id, 'bug')

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'labels_changed',
      before: { labelIds: [] },
      after: { labelIds: [bug.id] },
    })

    const [item] = await feedOf(users[GUEST].id)

    expect(item).toMatchObject({ after: { labels: [{ name: 'bug' }] } })
  })

  test('follow a change made through the API, and a label deleted afterwards disappears', async () => {
    const { users, project, task } = seedCommentedTask()

    const bug = addLabel(project.id, 'bug', { color: 'red' })
    const design = addLabel(project.id, 'design', { color: 'purple' })

    const patch = await sendAs(
      server,
      jwtService,
      'patch',
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, `/${task.number}`),
      { labelIds: [bug.id, design.id] },
    )

    expect(patch.status).toBe(200)

    const [before] = await feedOf(users[OWNER].id)

    expect(before).toMatchObject({
      type: 'labels_changed',
      actor: { id: users[MEMBER].id },
      before: { labels: [] },
      after: {
        labels: expect.arrayContaining([
          { id: bug.id, name: 'bug', color: 'red' },
          { id: design.id, name: 'design', color: 'purple' },
        ]) as unknown,
      },
    })

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      labelsPath(`/${bug.id}`),
    )

    const [after] = await feedOf(users[OWNER].id)

    expect(after).toMatchObject({
      after: { labels: [{ id: design.id, name: 'design', color: 'purple' }] },
    })
  })
})
