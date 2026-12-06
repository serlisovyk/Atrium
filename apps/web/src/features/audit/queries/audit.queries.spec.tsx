import { waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ACCOUNT_EVENTS, WORKSPACE_EVENTS } from '../testing'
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
      useWorkspaceAuditQuery(SLUG, 1),
    )

    expect(result.current).toMatchObject({ events: undefined, isPending: true })

    await waitFor(() => expect(result.current.events).toEqual(WORKSPACE_EVENTS))

    expect(result.current).toMatchObject({
      pageCount: 3,
      isPending: false,
      isError: false,
    })
    expect(queryClient.getQueryData(API_QUERY_KEYS.workspaceAudit(SLUG, 1))).toEqual(
      { events: WORKSPACE_EVENTS, total: 41, page: 1, pageSize: 20 },
    )
  })

  test('reports an error and no events when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() => useWorkspaceAuditQuery(SLUG, 1))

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
      queryClient.getQueryData(API_QUERY_KEYS.workspaceAudit(SLUG, 1, 5)),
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
      useAccountAuditQuery(1),
    )

    await waitFor(() => expect(result.current.events).toEqual(ACCOUNT_EVENTS))

    expect(result.current.pageCount).toBe(1)
    expect(queryClient.getQueryData(API_QUERY_KEYS.accountAudit(1))).toBeDefined()
  })
})
