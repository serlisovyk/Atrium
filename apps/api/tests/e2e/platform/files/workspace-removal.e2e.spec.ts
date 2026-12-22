import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { FILE_REMOVAL_QUEUE } from '@modules/platform/files/removal/file-removal.constants'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue } from '@tests/support/app/queues'
import { TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { seedTeam } from '@tests/support/seed/workspaces'

let harness: TestApp
let team: ReturnType<typeof seedTeam>

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  getFakeQueue(harness.app, FILE_REMOVAL_QUEUE).add.mockClear()
  team = seedTeam()
})

afterAll(() => harness.app.close())

function remove(name: string) {
  return harness.api
    .as(team.users.owner.id)
    .delete(API_ROUTES.workspace(TEAM_SLUG).root, { name })
}

describe('DELETE /api/v1/workspaces/:slug and the files', () => {
  test('queues the removal of the files after the deletion', async () => {
    const queue = getFakeQueue(harness.app, FILE_REMOVAL_QUEUE)

    const response = await remove(TEAM_SLUG)

    expect(response.status).toBe(204)
    expect(queue.add).toHaveBeenCalledExactlyOnceWith(
      'remove-workspace-files',
      { workspaceId: team.teamId },
      { jobId: `remove-workspace-files-${team.teamId}` },
    )
  })

  test('queues nothing when the workspace is not deleted', async () => {
    const queue = getFakeQueue(harness.app, FILE_REMOVAL_QUEUE)

    const response = await remove('wrong name')

    expect(response.status).toBe(400)
    expect(queue.add).not.toHaveBeenCalled()
  })

  test.each([
    ['refuses the job', () => Promise.reject(new Error('down'))],
    ['never answers', () => new Promise<never>(() => undefined)],
  ])('deletes the workspace when the queue %s', async (_, add) => {
    getFakeQueue(harness.app, FILE_REMOVAL_QUEUE).add.mockImplementationOnce(add)

    const response = await remove(TEAM_SLUG)

    expect(response.status).toBe(204)
  })
})
