import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskFeedResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProjectGuest } from '@tests/support/seed/projects'
import {
  addComment,
  addTask,
  addTaskEvent,
  seedCommentedTask,
} from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const FIRST_MS = Date.UTC(2026, 11, 9, 10)

const MINUTE_MS = 60_000

const CREATED = { type: 'created', before: null, after: null } as const

let app: INestApplication
let api: ApiClient

function atMinute(minute: number) {
  return new Date(FIRST_MS + minute * MINUTE_MS)
}

function readFeed(
  userId: string,
  suffix = '',
  path = API_ROUTES.workspace().project().task().feed,
) {
  return api.as(userId).get(`${path}${suffix}`)
}

async function feedOf(userId: string) {
  const response = await readFeed(userId)

  expect(response.status).toBe(200)

  return taskFeedResponseSchema.parse(response.body)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks/:number/feed', () => {
  test('lists the events and the comments together, the newest first', async () => {
    const { users, task, statuses } = seedCommentedTask()

    const [, unstarted, started] = statuses

    addTaskEvent(task.id, users[OWNER].id, CREATED, atMinute(0))
    addTaskEvent(
      task.id,
      users[MEMBER].id,
      {
        type: 'status_changed',
        before: { statusId: unstarted?.id ?? '', category: 'unstarted' },
        after: { statusId: started?.id ?? '', category: 'started' },
      },
      atMinute(1),
    )
    addComment(task.id, users[MEMBER].id, {
      body: 'Started it',
      createdAt: atMinute(2),
    })
    addTaskEvent(
      task.id,
      users[OWNER].id,
      {
        type: 'assignee_changed',
        before: { assigneeId: null },
        after: { assigneeId: users[ADMIN].id },
      },
      atMinute(3),
    )

    const { items, nextCursor } = await feedOf(users[OWNER].id)

    expect(nextCursor).toBeNull()
    expect(items.map(({ kind, createdAt }) => [kind, createdAt])).toEqual([
      ['event', atMinute(3).toISOString()],
      ['comment', atMinute(2).toISOString()],
      ['event', atMinute(1).toISOString()],
      ['event', atMinute(0).toISOString()],
    ])
    expect(items[0]).toMatchObject({
      type: 'assignee_changed',
      actor: { id: users[OWNER].id, name: 'Owen' },
      before: { assigneeId: null, assignee: null },
      after: { assigneeId: users[ADMIN].id, assignee: { name: 'Alice' } },
    })
    expect(items[1]).toMatchObject({
      body: 'Started it',
      author: { id: users[MEMBER].id, name: 'Mia' },
      editedAt: null,
    })
    expect(items[2]).toMatchObject({
      type: 'status_changed',
      before: { category: 'unstarted', status: { id: unstarted?.id } },
      after: {
        category: 'started',
        status: { id: started?.id, name: started?.name, color: started?.color },
      },
    })
    expect(items[3]).toMatchObject({ type: 'created', before: null, after: null })
  })

  test('answers an empty feed for a task with no events and no comments', async () => {
    const { users } = seedCommentedTask()

    expect(await feedOf(users[OWNER].id)).toEqual({ items: [], nextCursor: null })
  })

  test('hands back the other kinds of events as they are stored', async () => {
    const { users, task } = seedCommentedTask()

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'priority_changed',
      before: { priority: 'none' },
      after: { priority: 'high' },
    })

    const { items } = await feedOf(users[OWNER].id)

    expect(items[0]).toMatchObject({
      type: 'priority_changed',
      before: { priority: 'none' },
      after: { priority: 'high' },
    })
  })

  test('shows the mark of an edited comment', async () => {
    const { users, task } = seedCommentedTask()

    addComment(task.id, users[MEMBER].id, { editedAt: atMinute(5) })

    const { items } = await feedOf(users[OWNER].id)

    expect(items[0]).toMatchObject({ editedAt: atMinute(5).toISOString() })
  })

  test('lists only the feed of the task of the path', async () => {
    const { users, task, project, statuses } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addTaskEvent(task.id, users[OWNER].id, CREATED)
    addTaskEvent(other.id, users[OWNER].id, CREATED)
    addComment(other.id, users[OWNER].id)

    const { items } = await feedOf(users[OWNER].id)

    expect(items).toHaveLength(1)
  })

  test('names the status as it is now and keeps its category', async () => {
    const { users, task, statuses } = seedCommentedTask()

    const [, unstarted] = statuses

    if (unstarted) unstarted.name = 'Renamed'

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'status_changed',
      before: { statusId: unstarted?.id ?? '', category: 'unstarted' },
      after: { statusId: unstarted?.id ?? '', category: 'unstarted' },
    })

    const { items } = await feedOf(users[OWNER].id)

    expect(items[0]).toMatchObject({
      before: { status: { name: 'Renamed' } },
    })
  })

  test('answers null for a deleted status and keeps its category', async () => {
    const { users, task, statuses } = seedCommentedTask()

    const [, unstarted, started] = statuses

    addTaskEvent(task.id, users[OWNER].id, {
      type: 'status_changed',
      before: { statusId: unstarted?.id ?? '', category: 'unstarted' },
      after: { statusId: started?.id ?? '', category: 'started' },
    })

    db.statuses.splice(
      db.statuses.findIndex(({ id }) => id === unstarted?.id),
      1,
    )

    const { items } = await feedOf(users[OWNER].id)

    expect(items[0]).toMatchObject({
      before: { category: 'unstarted', status: null },
      after: { category: 'started', status: { id: started?.id } },
    })
  })

  test('still names an actor, an author and an assignee who left the workspace', async () => {
    const { users, task, teamId } = seedCommentedTask()

    addTaskEvent(
      task.id,
      users[ADMIN].id,
      {
        type: 'assignee_changed',
        before: { assigneeId: users[MEMBER].id },
        after: { assigneeId: null },
      },
      atMinute(0),
    )
    addComment(task.id, users[MEMBER].id, { createdAt: atMinute(1) })

    db.memberships.splice(
      0,
      db.memberships.length,
      ...db.memberships.filter(
        ({ userId, workspaceId }) =>
          workspaceId !== teamId ||
          ![users[ADMIN].id, users[MEMBER].id].includes(userId),
      ),
    )

    const { items } = await feedOf(users[OWNER].id)

    expect(items).toMatchObject([
      { kind: 'comment', author: { id: users[MEMBER].id, name: 'Mia' } },
      {
        kind: 'event',
        actor: { id: users[ADMIN].id, name: 'Alice' },
        before: { assignee: { id: users[MEMBER].id, name: 'Mia' } },
        after: { assigneeId: null, assignee: null },
      },
    ])
  })

  test('answers null for a person whose account is gone', async () => {
    const { users, task } = seedCommentedTask()

    const gone = addUser('Gone')

    addTaskEvent(task.id, gone.id, CREATED, atMinute(0))
    addComment(task.id, gone.id, { createdAt: atMinute(1) })
    db.users.splice(db.users.indexOf(gone), 1)

    const { items } = await feedOf(users[OWNER].id)

    expect(items).toMatchObject([
      { kind: 'comment', author: null },
      { kind: 'event', actor: null },
    ])
  })

  test('never sends an e-mail address', async () => {
    const { users, task } = seedCommentedTask()

    addTaskEvent(task.id, users[OWNER].id, CREATED)

    const response = await readFeed(users[OWNER].id)

    expect(JSON.stringify(response.body)).not.toContain('@example.com')
  })

  test('is still readable in an archived project', async () => {
    const { users, project } = seedCommentedTask()

    project.archivedAt = new Date()

    const response = await readFeed(users[MEMBER].id)

    expect(response.status).toBe(200)
  })

  test('lets a guest read the feed of a project they were added to', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    addTaskEvent(task.id, users[OWNER].id, CREATED)

    expect((await feedOf(users[GUEST].id)).items).toHaveLength(1)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, task } = seedCommentedTask()

    addComment(task.id, users[OWNER].id, { body: 'Secret' })

    const response = await readFeed(users[GUEST].id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('Secret')
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    const { users, task } = seedCommentedTask()

    addComment(task.id, users[OWNER].id, { body: 'Secret' })

    const response = await readFeed(addUser('Eve').id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('Secret')
  })

  test('answers 404 for a project of another workspace', async () => {
    const { users } = seedCommentedTask()

    const response = await readFeed(
      users[OWNER].id,
      '',
      API_ROUTES.workspace('other').project().task().feed,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for a task that does not exist', async () => {
    const { users } = seedCommentedTask()

    const response = await readFeed(
      users[OWNER].id,
      '',
      API_ROUTES.workspace().project().task(99).feed,
    )

    expect(response.status).toBe(404)
  })

  test.each([
    ['a limit of 0', '?limit=0'],
    ['a limit over 100', '?limit=101'],
    ['a limit that is not a number', '?limit=x'],
    ['a cursor that is not one', '?cursor=x'],
    ['a cursor of an id only', `?cursor=${UNKNOWN_ID}`],
  ])('answers 400 to %s', async (_name, query) => {
    const { users } = seedCommentedTask()

    const response = await readFeed(users[OWNER].id, query)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('answers 400 to a malformed task number', async () => {
    const { users } = seedCommentedTask()

    const response = await readFeed(
      users[OWNER].id,
      '',
      API_ROUTES.workspace().project().task(0).feed,
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedCommentedTask()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().task().feed,
    )

    expect(response.status).toBe(401)
  })
})
