import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { commentsPath, trashPath } from '@tests/support/paths/tasks'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addComment, addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function remove(
  userId: string,
  commentId: string,
  path = commentsPath(1, `/${commentId}`),
) {
  return sendAs(server, jwtService, 'delete', userId, path)
}

function seedComment(
  author: typeof OWNER | typeof ADMIN | typeof MEMBER | typeof GUEST,
) {
  const seeded = seedCommentedTask()

  const comment = addComment(seeded.task.id, seeded.users[author].id)

  return { ...seeded, comment }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number/comments/:commentId', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s author delete their comment for good',
    async (role) => {
      const { users, comment } = seedComment(role)

      const response = await remove(users[role].id, comment.id)

      expect(response.status).toBe(204)
      expect(response.body).toEqual({})
      expect(db.taskComments).toHaveLength(0)
    },
  )

  test.each([OWNER, ADMIN])(
    'lets the %s delete the comment of someone else',
    async (role) => {
      const { users, comment } = seedComment(MEMBER)

      const response = await remove(users[role].id, comment.id)

      expect(response.status).toBe(204)
      expect(db.taskComments).toHaveLength(0)
    },
  )

  test('lets a guest delete their own comment in their project', async () => {
    const { users, project, comment } = seedComment(GUEST)

    addProjectGuest(project, users[GUEST].id)

    const response = await remove(users[GUEST].id, comment.id)

    expect(response.status).toBe(204)
    expect(db.taskComments).toHaveLength(0)
  })

  test('answers 403 to a member who deletes the comment of someone else', async () => {
    const { users, comment } = seedComment(ADMIN)

    const response = await remove(users[MEMBER].id, comment.id)

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(db.taskComments).toHaveLength(1)
  })

  test('answers 403 to a guest who deletes the comment of someone else', async () => {
    const { users, project, comment } = seedComment(MEMBER)

    addProjectGuest(project, users[GUEST].id)

    const response = await remove(users[GUEST].id, comment.id)

    expect(response.status).toBe(403)
    expect(db.taskComments).toHaveLength(1)
  })

  test('answers 404 for a comment that does not exist', async () => {
    const { users } = seedComment(MEMBER)

    const response = await remove(users[OWNER].id, UNKNOWN_ID)

    expect(response.status).toBe(404)
    expect(db.taskComments).toHaveLength(1)
  })

  test('answers 404 for a comment of another task, even to the owner', async () => {
    const { users, project, statuses } = seedComment(MEMBER)

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const foreign = addComment(other.id, users[MEMBER].id)

    const response = await remove(users[OWNER].id, foreign.id)

    expect(response.status).toBe(404)
    expect(db.taskComments).toHaveLength(2)
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    const { comment } = seedComment(MEMBER)

    const response = await remove(addUser('Eve').id, comment.id)

    expect(response.status).toBe(404)
    expect(db.taskComments).toHaveLength(1)
  })

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users, comment } = seedComment(GUEST)

    const response = await remove(users[GUEST].id, comment.id)

    expect(response.status).toBe(404)
    expect(db.taskComments).toHaveLength(1)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { users, project, comment } = seedComment(MEMBER)

    project.archivedAt = new Date()

    const response = await remove(users[OWNER].id, comment.id)

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.taskComments).toHaveLength(1)
  })

  test('answers 400 for a comment id that is not a UUID', async () => {
    const { users } = seedComment(MEMBER)

    const response = await remove(users[OWNER].id, 'nope')

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { comment } = seedComment(MEMBER)

    const response = await request(server).delete(commentsPath(1, `/${comment.id}`))

    expect(response.status).toBe(401)
    expect(db.taskComments).toHaveLength(1)
  })

  test('goes with its task deleted for good', async () => {
    const { users, task } = seedComment(MEMBER)

    task.deletedAt = new Date()

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      trashPath('/1'),
    )

    expect(response.status).toBe(204)
    expect(db.taskComments).toHaveLength(0)
  })
})
