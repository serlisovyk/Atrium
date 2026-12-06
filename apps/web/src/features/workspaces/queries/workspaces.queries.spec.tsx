import type { QueryClient } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SECOND_WORKSPACE, WORKSPACE } from '@shared/testing/workspace.fixture'
import {
  useCreateWorkspaceMutation,
  useDeleteWorkspaceMutation,
  useUpdateWorkspaceMutation,
  useWorkspacesQuery,
  workspaceQueryOptions,
  workspacesQueryOptions,
} from './workspaces.queries'

const SLUG = WORKSPACE.slug

const LIST = { workspaces: [WORKSPACE, SECOND_WORKSPACE], lastWorkspaceSlug: null }

function seedCaches(queryClient: QueryClient) {
  queryClient.setQueryData(API_QUERY_KEYS.WORKSPACES, LIST)
  queryClient.setQueryData(API_QUERY_KEYS.workspace(SLUG), { workspace: WORKSPACE })
  queryClient.setQueryData(API_QUERY_KEYS.members(SLUG), { members: [] })
}

function isInvalidated(queryClient: QueryClient, key: string[]) {
  return queryClient.getQueryState(key)?.isInvalidated
}

describe('the query options shared with the router', () => {
  test('are keyed by API_QUERY_KEYS', () => {
    expect(workspacesQueryOptions.queryKey).toBe(API_QUERY_KEYS.WORKSPACES)
    expect(workspaceQueryOptions(SLUG).queryKey).toEqual(
      API_QUERY_KEYS.workspace(SLUG),
    )
  })
})

describe('useWorkspacesQuery', () => {
  test('holds no workspaces while loading, then the list', async () => {
    stubFetchHandler(() => Response.json(LIST))

    const { result, queryClient } = renderHookWithQuery(() => useWorkspacesQuery())

    expect(result.current).toEqual({ workspaces: [], isLoading: true })

    await waitFor(() => expect(result.current.workspaces).toEqual(LIST.workspaces))

    expect(result.current.isLoading).toBe(false)
    expect(queryClient.getQueryData(API_QUERY_KEYS.WORKSPACES)).toEqual(LIST)
  })

  test('holds no workspaces when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() => useWorkspacesQuery())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.workspaces).toEqual([])
  })
})

describe('useCreateWorkspaceMutation', () => {
  const request = { name: 'Ada Lab' }

  test('returns the created workspace and refreshes the list', async () => {
    stubFetchHandler(() => Response.json({ workspace: WORKSPACE }, { status: 201 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useCreateWorkspaceMutation(),
    )

    seedCaches(queryClient)

    const response = await act(() => result.current.createWorkspace(request))

    expect(response).toEqual({ workspace: WORKSPACE })
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(true)
    expect(isInvalidated(queryClient, API_QUERY_KEYS.workspace(SLUG))).toBe(false)
  })

  test('rejects and leaves the list alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useCreateWorkspaceMutation(),
    )

    seedCaches(queryClient)

    await expect(
      act(() => result.current.createWorkspace(request)),
    ).rejects.toThrow()

    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(false)
  })
})

describe('useUpdateWorkspaceMutation', () => {
  const request = { name: 'Ada Labs', slug: 'ada-labs' }

  test('returns the saved workspace, drops the opened one and refreshes the list', async () => {
    stubFetchHandler(() =>
      Response.json({ workspace: { ...WORKSPACE, ...request } }),
    )

    const { result, queryClient } = renderHookWithQuery(() =>
      useUpdateWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    const response = await act(() => result.current.updateWorkspace(request))

    expect(response.workspace.slug).toBe('ada-labs')
    expect(queryClient.getQueryData(API_QUERY_KEYS.workspace(SLUG))).toBeUndefined()
    expect(queryClient.getQueryData(API_QUERY_KEYS.members(SLUG))).toBeUndefined()
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(true)
  })

  test('rejects and leaves the caches alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useUpdateWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    await expect(
      act(() => result.current.updateWorkspace(request)),
    ).rejects.toThrow()

    expect(queryClient.getQueryData(API_QUERY_KEYS.workspace(SLUG))).toBeDefined()
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(false)
  })
})

describe('useDeleteWorkspaceMutation', () => {
  const request = { name: WORKSPACE.name }

  test('drops the opened workspace and refreshes the list', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useDeleteWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    await act(() => result.current.deleteWorkspace(request))

    expect(queryClient.getQueryData(API_QUERY_KEYS.workspace(SLUG))).toBeUndefined()
    expect(queryClient.getQueryData(API_QUERY_KEYS.members(SLUG))).toBeUndefined()
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(true)
  })

  test('rejects and leaves the caches alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useDeleteWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    await expect(
      act(() => result.current.deleteWorkspace(request)),
    ).rejects.toThrow()

    expect(queryClient.getQueryData(API_QUERY_KEYS.workspace(SLUG))).toBeDefined()
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(false)
  })
})
