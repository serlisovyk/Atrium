import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { watchingService } from './watching.service'

const WATCH_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/7/watch'

describe('watchingService', () => {
  test.each([
    ['watch', 'PUT'],
    ['unwatch', 'DELETE'],
  ] as const)(
    '%s sends %s to the watch of the task and accepts 204',
    async (name, method) => {
      const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

      await watchingService[name]('ada-lab', 'WEB', 7)

      const [request] = fetchMock.mock.calls[0] ?? []

      expect(request?.method).toBe(method)
      expect(new URL(request?.url ?? '').pathname).toBe(WATCH_PATH)
    },
  )

  test('rejects when the server answers with an error', async () => {
    stubFetchHandler(() => new Response(null, { status: 404 }))

    await expect(watchingService.watch('ada-lab', 'WEB', 7)).rejects.toThrow()
  })
})
