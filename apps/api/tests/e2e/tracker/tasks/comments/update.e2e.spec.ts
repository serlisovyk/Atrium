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
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { commentsPath } from '@tests/support/paths/tasks'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addComment, addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const CREATED_AT = new Date('2026-12-09T10:00:00.000Z')

let app: INestApplication
let jwtService: JwtService
let server: App

function edit(
  userId: string,
  commentId: string,
  body: object = { body: 'Edited' },
  path = commentsPath(1, `/${commentId}`),
) {
  return sendAs(server, jwtService, 'patch', userId, path, body)
}

function seedComment(
  author: typeof OWNER | typeof ADMIN | typeof MEMBER | typeof GUEST,
) {
  const seeded = seedCommentedTask()

  const comment = addComment(seeded.task.id, seeded.users[author].id, {
    body: 'Original',
    createdAt: CREATED_AT,
  })

  return { ...seeded, comment }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments/:commentId', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s author change the text',
    async (role) => {
      const { users, comment } = seedComment(role)

      const response = await edit(users[role].id, comment.id)

      expect(response.status).toBe(200)

      const changed = taskCommentResponseSchema.parse(response.body).comment

      expect(changed).toMatchObject({
        id: comment.id,
        authorId: users[role].id,
        body: 'Edited',
        createdAt: CREATED_AT.toISOString(),
      })
      expect(changed.editedAt).not.toBeNull()
      expect(db.taskComments[0]?.body).toBe('Edited')
    },
  )

  test('marks the comment edited only when the text changed', async () => {
    const { users, comment } = seedComment(MEMBER)

    const response = await edit(users[MEMBER].id, comment.id, { body: ' Original ' })

    expect(response.status).toBe(200)
    expect(
      taskCommentResponseSchema.parse(response.body).comment.editedAt,
    ).toBeNull()
    expect(db.taskComments[0]?.editedAt).toBeNull()
  })

  test('lets a guest change their own comment in their project', async () => {
    const { users, project, comment } = seedComment(GUEST)

    addProjectGuest(project, users[GUEST].id)

    const response = await edit(users[GUEST].id, comment.id)

    expect(response.status).toBe(200)
    expect(db.taskComments[0]?.body).toBe('Edited')
  })

  test.each([OWNER, ADMIN])(
    'answers 403 to the %s who changes the comment of someone else',
    async (role) => {
      const { users, comment } = seedComment(MEMBER)

      const response = await edit(users[role].id, comment.id)

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
      expect(db.taskComments[0]).toMatchObject({ body: 'Original', editedAt: null })
    },
  )

  test('answers 403 to a guest who changes the comment of someone else', async () => {
    const { users, project, comment } = seedComment(MEMBER)

    addProjectGuest(project, users[GUEST].id)

    const response = await edit(users[GUEST].id, comment.id)

    expect(response.status).toBe(403)
    expect(db.taskComments[0]?.body).toBe('Original')
  })

  test('answers 404 for a comment that does not exist', async () => {
    const { users } = seedComment(MEMBER)

    const response = await edit(users[MEMBER].id, UNKNOWN_ID)

    expect(response.status).toBe(404)
  })

  test('answers 404 for a comment of another task of the project', async () => {
    const { users, project, statuses } = seedComment(MEMBER)

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const foreign = addComment(other.id, users[MEMBER].id, { body: 'Elsewhere' })

    const response = await edit(users[MEMBER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.taskComments.find(({ id }) => id === foreign.id)?.body).toBe(
      'Elsewhere',
    )
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    const { comment } = seedComment(MEMBER)

    const response = await edit(addUser('Eve').id, comment.id)

    expect(response.status).toBe(404)
    expect(db.taskComments[0]?.body).toBe('Original')
  })

  test('answers 404 to a guest who was not added to the project, even for their own comment', async () => {
    const { users, comment } = seedComment(GUEST)

    const response = await edit(users[GUEST].id, comment.id)

    expect(response.status).toBe(404)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { users, project, comment } = seedComment(MEMBER)

    project.archivedAt = new Date()

    const response = await edit(users[MEMBER].id, comment.id)

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.taskComments[0]?.body).toBe('Original')
  })

  test.each([
    ['is missing', {}],
    ['is empty', { body: '  ' }],
    ['is over 10 000 characters', { body: 'a'.repeat(10_001) }],
  ])('answers 400 when the text %s', async (_name, body) => {
    const { users, comment } = seedComment(MEMBER)

    const response = await edit(users[MEMBER].id, comment.id, body)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toHaveProperty(
      'body',
    )
    expect(db.taskComments[0]?.body).toBe('Original')
  })

  test('answers 400 for a comment id that is not a UUID', async () => {
    const { users } = seedComment(MEMBER)

    const response = await edit(users[MEMBER].id, 'nope')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { comment } = seedComment(MEMBER)

    const response = await request(server)
      .patch(commentsPath(1, `/${comment.id}`))
      .send({ body: 'Edited' })

    expect(response.status).toBe(401)
  })
})
