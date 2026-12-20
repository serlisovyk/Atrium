import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  taskCommentResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { commentsPath } from '@tests/support/paths/tasks'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function comment(
  userId: string,
  body: object = { body: 'Looks good' },
  path = commentsPath(),
) {
  return sendAs(server, jwtService, 'post', userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments', () => {
  test.each([OWNER, ADMIN, MEMBER])('lets a %s comment on a task', async (role) => {
    const { users, task } = seedCommentedTask()

    const response = await comment(users[role].id)

    expect(response.status).toBe(201)

    expect(taskCommentResponseSchema.parse(response.body).comment).toMatchObject({
      taskId: task.id,
      authorId: users[role].id,
      body: 'Looks good',
      editedAt: null,
    })
    expect(db.taskComments).toHaveLength(1)
  })

  test('lets a guest comment in a project they were added to', async () => {
    const { users, project } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)

    const response = await comment(users[GUEST].id)

    expect(response.status).toBe(201)
    expect(db.taskComments[0]?.authorId).toBe(users[GUEST].id)
  })

  test('answers 404 to a guest of the workspace who was not added to the project', async () => {
    const { users } = seedCommentedTask()

    const response = await comment(users[GUEST].id)

    expect(response.status).toBe(404)
    expect(db.taskComments).toHaveLength(0)
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    seedCommentedTask()

    const stranger = addUser('Eve')

    const response = await comment(stranger.id)

    expect(response.status).toBe(404)
    expect(db.taskComments).toHaveLength(0)
  })

  test('trims the text and keeps the markdown as it was written', async () => {
    const { users } = seedCommentedTask()

    const response = await comment(users[MEMBER].id, {
      body: '  # Title\n\n- **a**  ',
    })

    expect(response.status).toBe(201)
    expect(db.taskComments[0]?.body).toBe('# Title\n\n- **a**')
  })

  test('accepts a text of 10 000 characters', async () => {
    const { users } = seedCommentedTask()

    const response = await comment(users[MEMBER].id, { body: 'a'.repeat(10_000) })

    expect(response.status).toBe(201)
  })

  test.each([
    ['is missing', {}],
    ['is empty', { body: '' }],
    ['is only spaces', { body: '   ' }],
    ['is over 10 000 characters', { body: 'a'.repeat(10_001) }],
    ['is not a string', { body: 5 }],
  ])('answers 400 when the text %s', async (_name, body) => {
    const { users } = seedCommentedTask()

    const response = await comment(users[MEMBER].id, body)

    expect(response.status).toBe(400)

    const { error } = errorResponseSchema.parse(response.body)

    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty('body')
    expect(db.taskComments).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    seedCommentedTask()

    const response = await request(server)
      .post(commentsPath())
      .send({ body: 'Looks good' })

    expect(response.status).toBe(401)
  })

  test('answers 404 for a task that does not exist', async () => {
    const { users } = seedCommentedTask()

    const response = await comment(users[OWNER].id, undefined, commentsPath(99))

    expect(response.status).toBe(404)
  })

  test('answers 404 for a project of another workspace', async () => {
    const { users } = seedCommentedTask()

    const response = await comment(
      users[OWNER].id,
      undefined,
      commentsPath(1, '', PROJECT_KEY, 'other'),
    )

    expect(response.status).toBe(404)
    expect(db.taskComments).toHaveLength(0)
  })

  test('comments only on the task of the path', async () => {
    const { users, project, statuses, task } = seedCommentedTask()

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    await comment(users[MEMBER].id, undefined, commentsPath(other.number))

    expect(db.taskComments.map(({ taskId }) => taskId)).toEqual([other.id])
    expect(db.taskComments.some(({ taskId }) => taskId === task.id)).toBe(false)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { users, project } = seedCommentedTask()

    project.archivedAt = new Date()

    const response = await comment(users[OWNER].id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.taskComments).toHaveLength(0)
  })
})
