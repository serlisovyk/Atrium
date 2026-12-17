import { describe, expect, test } from 'vitest'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { FOOTER_TASK } from '@features/tasks/testing'
import { taskListService } from './task-list.service'

const TASKS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks'

describe('taskListService', () => {
  test('list gets a page of the tasks with the filters as query params', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({
        tasks: [
          { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
        ],
        total: 1,
      }),
    )

    await expect(
      taskListService.list('ada-lab', 'WEB', {
        priority: 'high,urgent',
        sort: 'dueDate',
        direction: 'desc',
        search: 'foot',
        page: 2,
        today: '2026-12-11',
      }),
    ).resolves.toEqual({
      tasks: [
        { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
      ],
      total: 1,
    })

    const [sent] = fetchMock.mock.calls[0] ?? []
    const url = new URL(sent?.url ?? '')

    expect(sent?.method).toBe('GET')
    expect(url.pathname).toBe(TASKS_PATH)
    expect(Object.fromEntries(url.searchParams)).toEqual({
      priority: 'high,urgent',
      sort: 'dueDate',
      direction: 'desc',
      search: 'foot',
      page: '2',
      today: '2026-12-11',
    })
  })

  test('list fails on a payload without the total', async () => {
    stubFetchHandler(() => Response.json({ tasks: [] }))

    await expect(
      taskListService.list('ada-lab', 'WEB', { page: 1, today: '2026-12-11' }),
    ).rejects.toThrow()
  })

  test('list fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await expect(
      taskListService.list('ada-lab', 'WEB', { page: 1, today: '2026-12-11' }),
    ).rejects.toThrow()
  })
})
