import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { IN_PROGRESS_STATUS } from '@features/tasks/testing'
import { statusesService } from './statuses.service'

const STATUSES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/statuses'

const CREATE_REQUEST = { name: 'QA', color: 'pink', category: 'started' } as const

describe('statusesService', () => {
  test('create posts the status and returns it', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ status: IN_PROGRESS_STATUS }, { status: 201 }),
    )

    await expect(
      statusesService.create('ada-lab', 'WEB', CREATE_REQUEST),
    ).resolves.toEqual({ status: IN_PROGRESS_STATUS })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, STATUSES_PATH)).toBe(1)
    expect(request?.method).toBe('POST')
    await expect(request?.json()).resolves.toEqual(CREATE_REQUEST)
  })

  test('update patches one status by its id', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ status: IN_PROGRESS_STATUS }),
    )

    await statusesService.update('ada-lab', 'WEB', IN_PROGRESS_STATUS.id, {
      name: 'Doing',
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(
      countRequests(fetchMock, `${STATUSES_PATH}/${IN_PROGRESS_STATUS.id}`),
    ).toBe(1)
    expect(request?.method).toBe('PATCH')
    await expect(request?.json()).resolves.toEqual({ name: 'Doing' })
  })

  test('move patches the position of one status', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ status: IN_PROGRESS_STATUS }),
    )

    await statusesService.move('ada-lab', 'WEB', IN_PROGRESS_STATUS.id, {
      afterId: null,
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(
      countRequests(fetchMock, `${STATUSES_PATH}/${IN_PROGRESS_STATUS.id}/position`),
    ).toBe(1)
    expect(request?.method).toBe('PATCH')
    await expect(request?.json()).resolves.toEqual({ afterId: null })
  })

  test('create throws on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(409, 'PROJECT_ARCHIVED'))

    await expect(
      statusesService.create('ada-lab', 'WEB', CREATE_REQUEST),
    ).rejects.toThrow()
  })

  test('create throws on a payload that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ status: { id: 1 } }))

    await expect(
      statusesService.create('ada-lab', 'WEB', CREATE_REQUEST),
    ).rejects.toThrow()
  })
})
