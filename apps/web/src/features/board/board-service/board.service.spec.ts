import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { FOOTER_TASK, STATUSES } from '@features/tasks/testing'
import { boardService } from './board.service'

const BOARD_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/board'

describe('boardService', () => {
  test('read gets the statuses and the tasks of a project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ statuses: STATUSES, tasks: [FOOTER_TASK] }),
    )

    await expect(boardService.read('ada-lab', 'WEB')).resolves.toEqual({
      statuses: STATUSES,
      tasks: [FOOTER_TASK],
    })
    expect(countRequests(fetchMock, BOARD_PATH)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('read fails on a payload without tasks', async () => {
    stubFetchHandler(() => Response.json({ statuses: STATUSES }))

    await expect(boardService.read('ada-lab', 'WEB')).rejects.toThrow()
  })

  test('read fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await expect(boardService.read('ada-lab', 'WEB')).rejects.toThrow()
  })
})
