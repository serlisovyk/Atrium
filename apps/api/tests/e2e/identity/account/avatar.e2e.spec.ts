import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { accountResponseSchema, ERROR_CODE, FILE_PURPOSE } from '@atrium/shared'
import { FILE_REMOVAL_QUEUE } from '@modules/platform/files/removal/file-removal.constants'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue } from '@tests/support/app/queues'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addAvatarFile, giveAvatar } from '@tests/support/seed/files'
import { addUser } from '@tests/support/seed/users'

let harness: TestApp
let userId: string

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  getFakeQueue(harness.app, FILE_REMOVAL_QUEUE).add.mockClear()
  userId = addUser('Ada').id
})

afterAll(() => harness.app.close())

const queue = () => getFakeQueue(harness.app, FILE_REMOVAL_QUEUE)

function set(fileId: unknown) {
  return harness.api.as(userId).put(API_ROUTES.account.avatar, { fileId })
}

function clear() {
  return harness.api.as(userId).delete(API_ROUTES.account.avatar)
}

const avatarOf = (id: string) =>
  db.users.find((user) => user.id === id)?.avatarFileId

const releasedAtOf = (id: string) =>
  db.files.find((file) => file.id === id)?.releasedAt

function expectQueuedRemovalOf(fileId: string) {
  expect(queue().add).toHaveBeenCalledExactlyOnceWith(
    'remove-released-file',
    { fileId },
    { jobId: `remove-released-file-${fileId}` },
  )
}

describe('PUT /api/v1/account/avatar', () => {
  test('sets an own confirmed avatar file and answers the account with its link', async () => {
    const file = addAvatarFile(userId)

    const response = await set(file.id)

    expect(response.status).toBe(200)
    expect(accountResponseSchema.parse(response.body).user.avatarUrl).toContain(
      file.key,
    )
    expect(avatarOf(userId)).toBe(file.id)
    expect(queue().add).not.toHaveBeenCalled()
  })

  test('releases the replaced file and queues its removal', async () => {
    const replaced = giveAvatar(userId)
    const file = addAvatarFile(userId)

    const response = await set(file.id)

    expect(response.status).toBe(200)
    expect(avatarOf(userId)).toBe(file.id)
    expect(releasedAtOf(replaced.id)).toBeInstanceOf(Date)
    expect(releasedAtOf(file.id)).toBeNull()
    expectQueuedRemovalOf(replaced.id)
  })

  test('keeps the file that is already the avatar', async () => {
    const file = giveAvatar(userId)

    const response = await set(file.id)

    expect(response.status).toBe(200)
    expect(avatarOf(userId)).toBe(file.id)
    expect(releasedAtOf(file.id)).toBeNull()
    expect(queue().add).not.toHaveBeenCalled()
  })

  test.each([
    ['of another account', () => addAvatarFile(randomUUID()).id],
    ['that is not there', () => randomUUID()],
    [
      'that was released',
      () => addAvatarFile(userId, { releasedAt: new Date() }).id,
    ],
  ])('answers 404 to a file %s and changes nothing', async (_, fileId) => {
    const current = giveAvatar(userId)

    const response = await set(fileId())

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe(ERROR_CODE.NOT_FOUND)
    expect(avatarOf(userId)).toBe(current.id)
    expect(releasedAtOf(current.id)).toBeNull()
  })

  test.each([
    [
      'of another purpose',
      { purpose: FILE_PURPOSE.ATTACHMENT },
      ERROR_CODE.FILE_PURPOSE_MISMATCH,
    ],
    [
      'that is not confirmed',
      { status: 'pending' as const },
      ERROR_CODE.FILE_NOT_CONFIRMED,
    ],
    [
      'of a workspace of the caller',
      { purpose: FILE_PURPOSE.ATTACHMENT, workspaceId: randomUUID() },
      ERROR_CODE.FILE_PURPOSE_MISMATCH,
    ],
  ])('answers 422 to a file %s and changes nothing', async (_, fields, code) => {
    const current = giveAvatar(userId)
    const file = addAvatarFile(userId, fields)

    const response = await set(file.id)

    expect(response.status).toBe(422)
    expect(response.body.error.code).toBe(code)
    expect(avatarOf(userId)).toBe(current.id)
    expect(releasedAtOf(current.id)).toBeNull()
  })

  test.each([undefined, 'me', 7])(
    'answers 400 to the file id %s',
    async (fileId) => {
      const response = await set(fileId)

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe(ERROR_CODE.VALIDATION_FAILED)
    },
  )

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.put(API_ROUTES.account.avatar, {
      fileId: randomUUID(),
    })

    expect(response.status).toBe(401)
  })

  test.each([
    ['refuses the job', () => Promise.reject(new Error('down'))],
    ['never answers', () => new Promise<never>(() => undefined)],
  ])('changes the avatar when the queue %s', async (_, add) => {
    giveAvatar(userId)
    queue().add.mockImplementationOnce(add)

    const response = await set(addAvatarFile(userId).id)

    expect(response.status).toBe(200)
  })
})

describe('DELETE /api/v1/account/avatar', () => {
  test('clears the avatar, releases the file and queues its removal', async () => {
    const file = giveAvatar(userId)

    const response = await clear()

    expect(response.status).toBe(204)
    expect(avatarOf(userId)).toBeNull()
    expect(releasedAtOf(file.id)).toBeInstanceOf(Date)
    expectQueuedRemovalOf(file.id)
  })

  test('answers 204 without an avatar and queues nothing', async () => {
    const response = await clear()

    expect(response.status).toBe(204)
    expect(queue().add).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.delete(API_ROUTES.account.avatar)

    expect(response.status).toBe(401)
  })
})
