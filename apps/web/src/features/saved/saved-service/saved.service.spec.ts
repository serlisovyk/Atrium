import { describe, expect, test } from 'vitest'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SAVED_PROJECT_ITEM, SAVED_TASK_ITEM } from '../testing'
import { savedService } from './saved.service'

const ID = '0195d6c0-0000-7000-8000-0000000000aa'

function readRequest(fetchMock: ReturnType<typeof stubFetchHandler>) {
  const [request] = fetchMock.mock.calls[0] ?? []

  const url = new URL(request?.url ?? '')

  return { method: request?.method, pathname: url.pathname, search: url.search }
}

describe('savedService', () => {
  test('list gets a page of the saved items', async () => {
    const answer = {
      items: [SAVED_TASK_ITEM, SAVED_PROJECT_ITEM],
      total: 2,
      page: 1,
      pageSize: 50,
    }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(savedService.list({ page: 1, pageSize: 50 })).resolves.toEqual(
      answer,
    )

    expect(readRequest(fetchMock)).toEqual({
      method: 'GET',
      pathname: '/api/v1/saved',
      search: '?page=1&pageSize=50',
    })
  })

  test('list sends the kind with the page', async () => {
    const answer = { items: [], total: 0, page: 2, pageSize: 100 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await savedService.list({ kind: 'project', page: 2, pageSize: 100 })

    expect(readRequest(fetchMock).search).toBe('?kind=project&page=2&pageSize=100')
  })

  test('list rejects a payload that is not a list of saved items', async () => {
    stubFetchHandler(() => Response.json({ items: [{ id: 1 }] }))

    await expect(savedService.list({ page: 1, pageSize: 50 })).rejects.toThrow()
  })

  test.each([
    ['list', () => savedService.list({ page: 1, pageSize: 50 })],
    ['saveTask', () => savedService.saveTask(ID)],
    ['removeTask', () => savedService.removeTask(ID)],
    ['saveProject', () => savedService.saveProject(ID)],
    ['removeProject', () => savedService.removeProject(ID)],
  ])('%s rejects a non-2xx answer', async (_name, send) => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await expect(send()).rejects.toThrow()
  })

  test.each([
    ['saveTask', 'PUT', `/api/v1/saved/tasks/${ID}`],
    ['removeTask', 'DELETE', `/api/v1/saved/tasks/${ID}`],
    ['saveProject', 'PUT', `/api/v1/saved/projects/${ID}`],
    ['removeProject', 'DELETE', `/api/v1/saved/projects/${ID}`],
  ] as const)('%s sends %s and accepts 204', async (name, method, pathname) => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await savedService[name](ID)

    expect(readRequest(fetchMock)).toEqual({ method, pathname, search: '' })
  })
})
