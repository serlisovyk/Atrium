import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskCommentsResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { commentsPath } from '@tests/support/paths/tasks'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addComment, addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const FIRST_MS = Date.UTC(2026, 11, 9, 10)

const MINUTE_MS = 60_000

let app: INestApplication
let jwtService: JwtService
let server: App

function list(userId: string, suffix = '', path = commentsPath()) {
  return sendAs(server, jwtService, 'get', userId, `${path}${suffix}`)
}

function seedComments(count: number) {
  const { users, task, ...rest } = seedCommentedTask()

  const comments = Array.from({ length: count }, (_value, index) =>
    addComment(task.id, users[MEMBER].id, {
      body: `Comment ${index + 1}`,
      createdAt: new Date(FIRST_MS + index * MINUTE_MS),
    }),
  )

  return { users, task, comments, ...rest }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments', () => {
  test('lists the comments of the task, the oldest first', async () => {
    const { users } = seedComments(3)

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)

    const page = taskCommentsResponseSchema.parse(response.body)

    expect(page.comments.map(({ body }) => body)).toEqual([
      'Comment 1',
      'Comment 2',
      'Comment 3',
    ])
    expect(page).toMatchObject({ total: 3, page: 1, pageSize: 50 })
  })

  test('answers an empty list for a task without comments', async () => {
    const { users } = seedCommentedTask()

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(taskCommentsResponseSchema.parse(response.body)).toMatchObject({
      comments: [],
      total: 0,
    })
  })

  test('orders comments of the same moment by their id', async () => {
    const { users, task } = seedCommentedTask()

    const createdAt = new Date(FIRST_MS)

    const ids = ['b', 'a', 'c'].map(
      (letter) =>
        addComment(task.id, users[OWNER].id, {
          id: `0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2${letter}`,
          createdAt,
        }).id,
    )

    const response = await list(users[OWNER].id)

    expect(
      taskCommentsResponseSchema.parse(response.body).comments.map(({ id }) => id),
    ).toEqual(ids.toSorted())
  })

  test('cuts the pages with page and pageSize and counts them all', async () => {
    const { users } = seedComments(5)

    const response = await list(users[OWNER].id, '?page=2&pageSize=2')

    const page = taskCommentsResponseSchema.parse(response.body)

    expect(page.comments.map(({ body }) => body)).toEqual(['Comment 3', 'Comment 4'])
    expect(page).toMatchObject({ total: 5, page: 2, pageSize: 2 })
  })

  test('answers an empty page past the end', async () => {
    const { users } = seedComments(2)

    const response = await list(users[OWNER].id, '?page=9')

    expect(taskCommentsResponseSchema.parse(response.body)).toMatchObject({
      comments: [],
      total: 2,
      page: 9,
    })
  })

  test('lists only the comments of the task of the path', async () => {
    const { users, project, statuses } = seedComments(2)

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    addComment(other.id, users[OWNER].id, { body: 'Elsewhere' })

    const response = await list(users[OWNER].id)

    expect(taskCommentsResponseSchema.parse(response.body).total).toBe(2)
  })

  test('is still readable in an archived project', async () => {
    const { users, project } = seedComments(1)

    project.archivedAt = new Date()

    const response = await list(users[MEMBER].id)

    expect(response.status).toBe(200)
  })

  test('lets a guest read the comments of a project they were added to', async () => {
    const { users, project } = seedComments(1)

    addProjectGuest(project, users[GUEST].id)

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(200)
    expect(taskCommentsResponseSchema.parse(response.body).total).toBe(1)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users } = seedComments(1)

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    seedComments(1)

    const response = await list(addUser('Eve').id)

    expect(response.status).toBe(404)
    expect(JSON.stringify(response.body)).not.toContain('Comment 1')
  })

  test('answers 404 for a task that does not exist', async () => {
    const { users } = seedComments(1)

    const response = await list(users[OWNER].id, '', commentsPath(99))

    expect(response.status).toBe(404)
  })

  test.each([['?page=0'], ['?page=x'], ['?pageSize=0'], ['?pageSize=101']])(
    'answers 400 to %s',
    async (query) => {
      const { users } = seedComments(1)

      const response = await list(users[OWNER].id, query)

      expect(response.status).toBe(400)
      expect(errorResponseSchema.parse(response.body).error.code).toBe(
        'VALIDATION_FAILED',
      )
    },
  )

  test('answers 401 without a token', async () => {
    seedComments(1)

    const response = await request(server).get(commentsPath())

    expect(response.status).toBe(401)
  })
})
