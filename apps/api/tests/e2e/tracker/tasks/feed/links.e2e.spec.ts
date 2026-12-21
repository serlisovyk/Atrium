import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskFeedResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, addTaskEvent, seedCommentedTask } from '@tests/support/seed/tasks'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

async function feedOf(userId: string) {
  const response = await api
    .as(userId)
    .get(API_ROUTES.workspace().project().task().feed)

  expect(response.status).toBe(200)

  return taskFeedResponseSchema.parse(response.body).items
}

function seedLinkEvent(otherTaskId: string) {
  const commentedTask = seedCommentedTask()

  addTaskEvent(commentedTask.task.id, commentedTask.users[MEMBER].id, {
    type: 'link_added',
    before: null,
    after: { linkType: 'blocks', group: 'blocks', taskId: otherTaskId },
  })

  return commentedTask
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks/:number/feed, the links', () => {
  test('are resolved to the key and the title of the other task as it is now', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id, {
      title: 'Draw',
    })

    addTaskEvent(task.id, users[MEMBER].id, {
      type: 'link_added',
      before: null,
      after: { linkType: 'blocks', group: 'blocks', taskId: other.id },
    })

    other.title = 'Draw the footer'

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({
      kind: 'event',
      type: 'link_added',
      actor: { id: users[MEMBER].id },
      before: null,
      after: {
        linkType: 'blocks',
        group: 'blocks',
        task: { key: 'WEB-2', title: 'Draw the footer' },
      },
    })
  })

  test('show a removed link with the link in its before', async () => {
    const { users, task } = seedCommentedTask()

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'link_removed',
      before: { linkType: 'relates', group: 'relates', taskId: task.id },
      after: null,
    })

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({
      type: 'link_removed',
      before: { linkType: 'relates', task: { key: 'WEB-1' } },
      after: null,
    })
  })

  test('lose the task that was deleted', async () => {
    const { users } = seedLinkEvent(UNKNOWN_ID)

    const [item] = await feedOf(users[OWNER].id)

    expect(item).toMatchObject({ after: { group: 'blocks', task: null } })
  })

  test('never name a task of a project the reader does not see', async () => {
    const { users, teamId, project, task } = seedCommentedTask()

    const other = addProject(teamId, 'API')

    const [status] = addStatuses(other.id, ['started'])

    const hidden = addTask(other, status?.id ?? '', users[OWNER].id)

    addProjectGuest(project, users[GUEST].id)

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'link_added',
      before: null,
      after: { linkType: 'relates', group: 'relates', taskId: hidden.id },
    })

    const [guestItem] = await feedOf(users[GUEST].id)

    const [ownerItem] = await feedOf(users[OWNER].id)

    expect(guestItem).toMatchObject({ after: { task: null } })
    expect(ownerItem).toMatchObject({ after: { task: { key: 'API-1' } } })
  })
})
