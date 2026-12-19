import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { TRASH } from '@features/tasks/testing'
import { trashService } from './trash.service'

const TRASH_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/trash'

describe('trashService', () => {
  test('list gets the trash of a project', async () => {
    const answer = { tasks: TRASH, total: TRASH.length, page: 2, pageSize: 50 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(trashService.list('ada-lab', 'WEB', 2)).resolves.toEqual(answer)
    expect(countRequests(fetchMock, TRASH_PATH)).toBe(1)
    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').search).toBe('?page=2')
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('list rejects a payload that is not what the contract says', async () => {
    stubFetchHandler(() => Response.json({ tasks: [{ key: 'WEB-1' }] }))

    await expect(trashService.list('ada-lab', 'WEB', 1)).rejects.toThrow()
  })

  test('list fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    await expect(trashService.list('ada-lab', 'WEB', 1)).rejects.toThrow()
  })

  test('purge deletes one task of the trash', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await trashService.purge('ada-lab', 'WEB', 11)

    expect(countRequests(fetchMock, `${TRASH_PATH}/11`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('DELETE')
  })

  test('empty deletes the whole trash', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await trashService.empty('ada-lab', 'WEB')

    expect(countRequests(fetchMock, TRASH_PATH)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('DELETE')
  })

  test('purge and empty fail on a refusal', async () => {
    stubFetchHandler(() => errorResponse(403, 'FORBIDDEN'))

    await expect(trashService.purge('ada-lab', 'WEB', 11)).rejects.toThrow()
    await expect(trashService.empty('ada-lab', 'WEB')).rejects.toThrow()
  })
})
