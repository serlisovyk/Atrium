import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  STATUSES,
} from '@features/tasks/testing'
import { boardService } from './board.service'

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

const BOARD_PATH = `${PROJECT_PATH}/board`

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

  test('move posts the column and the neighbours of one task by its number', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({
        task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
      }),
    )

    const request = {
      statusId: DONE_STATUS.id,
      beforeId: CONTACT_TASK.id,
      afterId: null,
    }

    await expect(boardService.move('ada-lab', 'WEB', 1, request)).resolves.toEqual({
      task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
    })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(sent?.method).toBe('POST')
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1/move`)).toBe(1)
    await expect(sent?.clone().json()).resolves.toEqual(request)
  })

  test('move fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(403, 'FORBIDDEN'))

    await expect(
      boardService.move('ada-lab', 'WEB', 1, {
        statusId: DONE_STATUS.id,
        beforeId: null,
        afterId: null,
      }),
    ).rejects.toThrow()
  })

  test('read fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await expect(boardService.read('ada-lab', 'WEB')).rejects.toThrow()
  })
})
