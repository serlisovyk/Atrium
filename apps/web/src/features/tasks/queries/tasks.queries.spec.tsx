import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { TasksResponse } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { errorResponse } from '@shared/testing/error-response'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { FOOTER_TASK } from '../testing'
import { useUpdateTaskMutation } from './tasks.queries'

const LIST_KEY = API_QUERY_KEYS.projectTasks('ada-lab', 'WEB')

const CALLER_FLAGS = { isSaved: false, isWatching: false, watcherCount: 0 }

const LIST: TasksResponse = {
  tasks: [{ ...FOOTER_TASK, ...CALLER_FLAGS }],
  total: 1,
}

const UPDATED = { ...FOOTER_TASK, ...CALLER_FLAGS, priority: 'urgent' } as const

function renderUpdate() {
  const view = renderHookWithQuery(() => useUpdateTaskMutation('ada-lab', 'WEB'))

  view.queryClient.setQueryData(LIST_KEY, LIST)

  return view
}

function priorityOf(queryClient: ReturnType<typeof renderUpdate>['queryClient']) {
  return queryClient.getQueryData<TasksResponse>(LIST_KEY)?.tasks[0]?.priority
}

describe('useUpdateTaskMutation', () => {
  test('puts the new value in the list before the server answers', async () => {
    const { promise: gate, resolve } = Promise.withResolvers<undefined>()

    stubFetchHandler(async (request) => {
      if (request.method === 'PATCH') await gate

      return Response.json(request.method === 'PATCH' ? { task: UPDATED } : LIST)
    })

    const { result, queryClient } = renderUpdate()

    let saving: Promise<unknown> = Promise.resolve()

    act(() => {
      saving = result.current.updateTask({
        number: FOOTER_TASK.number,
        request: { priority: 'urgent' },
      })
    })

    await waitFor(() => expect(priorityOf(queryClient)).toBe('urgent'))

    resolve(undefined)

    await act(() => saving)
  })

  test('puts the old list back when the server refuses', async () => {
    stubFetchHandler((request) => {
      if (request.method === 'PATCH') return errorResponse(500, 'INTERNAL')

      return Response.json(LIST)
    })

    const { result, queryClient } = renderUpdate()

    await act(async () => {
      await result.current
        .updateTask({ number: FOOTER_TASK.number, request: { priority: 'urgent' } })
        .catch(() => undefined)
    })

    expect(priorityOf(queryClient)).toBe(FOOTER_TASK.priority)
  })
})
