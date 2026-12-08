import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { FOOTER_TASK, STATUSES } from '../testing'
import { tasksService } from './tasks.service'

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

describe('tasksService', () => {
  test('list gets the tasks of a project', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ tasks: [FOOTER_TASK] }))

    await expect(tasksService.list('ada-lab', 'WEB')).resolves.toEqual({
      tasks: [FOOTER_TASK],
    })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('listStatuses gets the statuses of a project', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ statuses: STATUSES }))

    await expect(tasksService.listStatuses('ada-lab', 'WEB')).resolves.toEqual({
      statuses: STATUSES,
    })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/statuses`)).toBe(1)
  })

  test('list encodes the key into one path segment', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ tasks: [] }))

    await tasksService.list('ada-lab', '../me')

    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      '/api/v1/workspaces/ada-lab/projects/..%2Fme/tasks',
    )
  })

  test('list throws on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    await expect(tasksService.list('ada-lab', 'WEB')).rejects.toThrow()
  })

  test('list throws on a payload that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ tasks: [{ id: 1 }] }))

    await expect(tasksService.list('ada-lab', 'WEB')).rejects.toThrow()
  })
})
