import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { TaskLinks, TasksResponse } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { errorResponse } from '@shared/testing/error-response'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { FOOTER_TASK } from '../testing'
import {
  useAddTaskLinkMutation,
  useRemoveTaskLinkMutation,
  useUpdateTaskMutation,
} from './tasks.queries'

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

const NO_LINKS: TaskLinks = {
  blocks: [],
  blockedBy: [],
  relates: [],
  duplicates: [],
  duplicatedBy: [],
}

const MOB_LINK = {
  id: 'c0000000-0000-4000-8000-000000000001',
  key: 'MOB-2',
  title: 'Ship the app',
  statusCategory: 'in_progress',
} as const

const WEB_LINKS_KEY = API_QUERY_KEYS.taskLinks('ada-lab', 'WEB', 1)

const MOB_LINKS_KEY = API_QUERY_KEYS.taskLinks('ada-lab', 'MOB', 2)

function isInvalidated(queryClient: ReturnType<typeof renderUpdate>['queryClient']) {
  return queryClient.getQueryState(MOB_LINKS_KEY)?.isInvalidated
}

describe('links of a task of another project', () => {
  test('refetches the cached links of the other task when a link is added', async () => {
    stubFetchHandler(() => Response.json({ links: NO_LINKS }))

    const { result, queryClient } = renderHookWithQuery(() => {
      return useAddTaskLinkMutation('ada-lab', 'WEB', 1)
    })

    queryClient.setQueryData(MOB_LINKS_KEY, { links: NO_LINKS })

    expect(isInvalidated(queryClient)).toBe(false)

    await act(async () => {
      await result.current.addLink({
        group: 'blocks',
        targetKey: 'MOB-2',
        preview: undefined,
      })
    })

    expect(isInvalidated(queryClient)).toBe(true)
  })

  test('refetches the cached links of the other task when a link is removed', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => {
      return useRemoveTaskLinkMutation('ada-lab', 'WEB', 1)
    })

    queryClient.setQueryData(WEB_LINKS_KEY, {
      links: { ...NO_LINKS, blocks: [MOB_LINK] },
    })
    queryClient.setQueryData(MOB_LINKS_KEY, { links: NO_LINKS })

    expect(isInvalidated(queryClient)).toBe(false)

    act(() => {
      result.current.removeLink(MOB_LINK.id)
    })

    await waitFor(() => expect(isInvalidated(queryClient)).toBe(true))
  })
})
