import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { FILE_REMOVAL_QUEUE } from '@modules/platform/files/removal/file-removal.constants'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue } from '@tests/support/app/queues'
import { PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, seedTaskProject, TRASHED_AT } from '@tests/support/seed/tasks'

let harness: TestApp

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  getFakeQueue(harness.app, FILE_REMOVAL_QUEUE).add.mockClear()
})

afterAll(() => harness.app.close())

function seedTrashedTask() {
  const { users, project, statuses } = seedTaskProject()

  const task = addTask(project, statuses[0]?.id ?? '', users.owner.id, {
    deletedAt: TRASHED_AT,
    deletedById: users.owner.id,
  })

  return { users, task }
}

function expectQueued() {
  expect(
    getFakeQueue(harness.app, FILE_REMOVAL_QUEUE).add,
  ).toHaveBeenCalledExactlyOnceWith(
    'remove-detached-attachments',
    {},
    { jobId: expect.stringMatching(/^remove-detached-attachments-/) },
  )
}

describe('the files of attachments after a deletion for good', () => {
  test('are queued for removal when a task leaves the trash for good', async () => {
    const { users, task } = seedTrashedTask()

    const response = await harness.api
      .as(users.owner.id)
      .delete(API_ROUTES.workspace().project().trash(task.number))

    expect(response.status).toBe(204)
    expectQueued()
  })

  test('are queued once when the trash is emptied', async () => {
    const { users } = seedTrashedTask()

    const response = await harness.api
      .as(users.owner.id)
      .delete(API_ROUTES.workspace().project().trash())

    expect(response.status).toBe(204)
    expectQueued()
  })

  test('are queued when their project is deleted', async () => {
    const { users } = seedTrashedTask()

    const response = await harness.api
      .as(users.owner.id)
      .delete(API_ROUTES.workspace().project().root, { key: PROJECT_KEY })

    expect(response.status).toBe(204)
    expectQueued()
  })
})
