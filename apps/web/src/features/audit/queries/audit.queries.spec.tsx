import { waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ACCOUNT_EVENTS, WORKSPACE_EVENTS } from '../testing'
import type { AuditListRequest } from '../types'
import {
  useAccountAuditQuery,
  useRecentAuditEventsQuery,
  useWorkspaceAuditQuery,
} from './audit.queries'

const SLUG = 'ada-lab'

describe('useWorkspaceAuditQuery', () => {
  test('is loading until the page answers, then holds the events and the page count', async () => {
    stubFetchHandler(() =>
      Response.json({ events: WORKSPACE_EVENTS, total: 41, page: 1, pageSize: 20 }),
    )

    const { result, queryClient } = renderHookWithQuery(() =>
      useWorkspaceAuditQuery(SLUG, { page: 1 }),
    )

    expect(result.current).toMatchObject({ events: undefined, isPending: true })

    await waitFor(() => expect(result.current.events).toEqual(WORKSPACE_EVENTS))

    expect(result.current).toMatchObject({
      pageCount: 3,
      isPending: false,
      isError: false,
    })
    expect(
      queryClient.getQueryData(API_QUERY_KEYS.workspaceAudit(SLUG, { page: 1 })),
    ).toEqual({ events: WORKSPACE_EVENTS, total: 41, page: 1, pageSize: 20 })
  })

  test('sends the request and keeps the old events until a changed filter answers', async () => {
    const answers = [
      { events: WORKSPACE_EVENTS, total: 3, page: 1, pageSize: 20 },
      { events: WORKSPACE_EVENTS.slice(0, 1), total: 1, page: 1, pageSize: 20 },
    ]
    const fetchMock = stubFetchHandler(() => Response.json(answers.shift()))

    let request: AuditListRequest = { page: 1 }

    const { result, rerender } = renderHookWithQuery(() =>
      useWorkspaceAuditQuery(SLUG, request),
    )

    await waitFor(() => expect(result.current.events).toHaveLength(3))

    request = { page: 1, searchTerm: 'Ada' }
    rerender()

    expect(result.current.events).toHaveLength(3)
    expect(result.current.isSettled).toBe(false)

    await waitFor(() => expect(result.current.events).toHaveLength(1))

    expect(result.current).toMatchObject({ pageCount: 1, isSettled: true })

    const [lastRequest] = fetchMock.mock.calls.at(-1) ?? []

    expect(new URL(lastRequest?.url ?? '').searchParams.get('searchTerm')).toBe(
      'Ada',
    )
  })

  test('reports an error and no events when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() =>
      useWorkspaceAuditQuery(SLUG, { page: 1 }),
    )

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.events).toBeUndefined()
  })
})

describe('useRecentAuditEventsQuery', () => {
  test('asks for the first page of five events and holds them under its own key', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ events: WORKSPACE_EVENTS, total: 3, page: 1, pageSize: 5 }),
    )

    const { result, queryClient } = renderHookWithQuery(() =>
      useRecentAuditEventsQuery(SLUG),
    )

    await waitFor(() => expect(result.current.events).toEqual(WORKSPACE_EVENTS))

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(new URL(request?.url ?? '').searchParams.get('pageSize')).toBe('5')
    expect(
      queryClient.getQueryData(
        API_QUERY_KEYS.workspaceAudit(SLUG, { page: 1, pageSize: 5 }),
      ),
    ).toBeDefined()
  })

  test('reports an error when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() => useRecentAuditEventsQuery(SLUG))

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

describe('useAccountAuditQuery', () => {
  test('holds the events of the accounts under its own key', async () => {
    stubFetchHandler(() =>
      Response.json({ events: ACCOUNT_EVENTS, total: 2, page: 1, pageSize: 20 }),
    )

    const { result, queryClient } = renderHookWithQuery(() =>
      useAccountAuditQuery({ page: 1 }),
    )

    await waitFor(() => expect(result.current.events).toEqual(ACCOUNT_EVENTS))

    expect(result.current.pageCount).toBe(1)
    expect(
      queryClient.getQueryData(API_QUERY_KEYS.accountAudit({ page: 1 })),
    ).toBeDefined()
  })
})
