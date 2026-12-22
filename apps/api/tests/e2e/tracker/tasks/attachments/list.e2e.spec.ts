import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskAttachmentsResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addAttachedFile } from '@tests/support/seed/attachments'
import { addProjectGuest } from '@tests/support/seed/projects'
import { seedCommentedTask, TRASHED_AT } from '@tests/support/seed/tasks'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const route = API_ROUTES.workspace().project().task().attachments()

let app: INestApplication
let api: ApiClient

async function listOf(userId: string, path = route) {
  return api.as(userId).get(path)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/tasks/:number/attachments', () => {
  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'lists the attachments to a %s, the oldest first',
    async (role) => {
      const { teamId, users, project, task } = seedCommentedTask()
      addProjectGuest(project, users[GUEST].id)

      const later = addAttachedFile(
        teamId,
        task.id,
        users[MEMBER].id,
        {},
        { createdAt: new Date('2026-12-22T11:00:00.000Z') },
      )
      const earlier = addAttachedFile(
        teamId,
        task.id,
        users[OWNER].id,
        { name: 'фото.png', mime: 'image/webp', previewKey: 'p' },
        { createdAt: new Date('2026-12-22T10:00:00.000Z') },
      )

      const response = await listOf(users[role].id)

      const { attachments } = taskAttachmentsResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(attachments.map(({ id }) => id)).toEqual([
        earlier.attachment.id,
        later.attachment.id,
      ])
      expect(attachments[0]).toMatchObject({
        name: 'фото.png',
        mime: 'image/webp',
        size: 2048,
        createdBy: { id: users[OWNER].id, avatarUrl: null },
        createdAt: '2026-12-22T10:00:00.000Z',
      })
      expect(attachments[0]?.previewUrl).not.toBeNull()
      expect(attachments[0]?.previewUrl).not.toBe(attachments[0]?.url)
      expect(attachments[1]?.previewUrl).toBeNull()
    },
  )

  test('answers 404 to a guest who was not added to the project', async () => {
    const { users } = seedCommentedTask()

    const response = await listOf(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 for a task in the trash, another workspace and another project', async () => {
    const { users, task } = seedCommentedTask()
    const stranger = seedTeam('other').users[OWNER].id

    expect((await listOf(stranger)).status).toBe(404)
    expect(
      (
        await listOf(
          users[OWNER].id,
          API_ROUTES.workspace().project('NO').task().attachments(),
        )
      ).status,
    ).toBe(404)

    task.deletedAt = TRASHED_AT

    const response = await listOf(users[OWNER].id)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('reads in an archived project', async () => {
    const { users, project } = seedCommentedTask()
    project.archivedAt = new Date()

    expect((await listOf(users[MEMBER].id)).status).toBe(200)
  })

  test('answers 401 without a token', async () => {
    expect((await api.anonymous.get(route)).status).toBe(401)
  })
})
