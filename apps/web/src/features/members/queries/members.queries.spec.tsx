import type { QueryClient } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import {
  ADMIN_MEMBER,
  ADMIN_PROJECT_MEMBER,
  MEMBERS,
  REGULAR_MEMBER,
  REGULAR_PROJECT_MEMBER,
} from '../testing'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  useLeaveWorkspaceMutation,
  useMemberActions,
  useMembersQuery,
  useProjectMembersQuery,
  useTransferWorkspaceMutation,
} from './members.queries'

const SLUG = 'ada-lab'

const EMPTY_WORKSPACES = { workspaces: [], lastWorkspaceSlug: null }

function seedCaches(queryClient: QueryClient) {
  queryClient.setQueryData(API_QUERY_KEYS.WORKSPACES, EMPTY_WORKSPACES)
  queryClient.setQueryData(API_QUERY_KEYS.members(SLUG), { members: MEMBERS })
}

function isInvalidated(queryClient: QueryClient, key: string[]) {
  return queryClient.getQueryState(key)?.isInvalidated
}

describe('useMembersQuery', () => {
  test('is loading until the list answers, then holds the members', async () => {
    stubFetchHandler(() => Response.json({ members: MEMBERS }))

    const { result, queryClient } = renderHookWithQuery(() => useMembersQuery(SLUG))

    expect(result.current).toMatchObject({ members: undefined, isPending: true })

    await waitFor(() => expect(result.current.members).toEqual(MEMBERS))

    expect(result.current).toMatchObject({ isPending: false, isError: false })
    expect(queryClient.getQueryData(API_QUERY_KEYS.members(SLUG))).toEqual({
      members: MEMBERS,
    })
  })

  test('reports an error and no members when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() => useMembersQuery(SLUG))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.members).toBeUndefined()
  })
})

describe('useProjectMembersQuery', () => {
  test('holds the people of the project that match the search', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ members: [ADMIN_PROJECT_MEMBER], nextCursor: null }),
    )

    const { result, queryClient } = renderHookWithQuery(() =>
      useProjectMembersQuery(SLUG, 'WEB', 'Gra'),
    )

    expect(result.current.members).toBeUndefined()

    await waitFor(() =>
      expect(result.current.members).toEqual([ADMIN_PROJECT_MEMBER]),
    )

    expect(
      new URL(fetchMock.mock.calls[0]?.[0].url ?? '').searchParams.get('query'),
    ).toBe('Gra')
    expect(
      queryClient.getQueryData(API_QUERY_KEYS.projectMembers(SLUG, 'WEB', 'Gra')),
    ).toEqual({
      pages: [{ members: [ADMIN_PROJECT_MEMBER], nextCursor: null }],
      pageParams: [undefined],
    })
  })

  test('loads the next page with the cursor and keeps the first one', async () => {
    const fetchMock = stubFetchHandler((request) => {
      const cursor = new URL(request.url).searchParams.get('cursor')

      return Response.json(
        cursor
          ? { members: [REGULAR_PROJECT_MEMBER], nextCursor: null }
          : {
              members: [ADMIN_PROJECT_MEMBER],
              nextCursor: ADMIN_PROJECT_MEMBER.userId,
            },
      )
    })

    const { result } = renderHookWithQuery(() =>
      useProjectMembersQuery(SLUG, 'WEB', ''),
    )

    await waitFor(() => expect(result.current.hasMore).toBe(true))

    act(() => {
      result.current.loadMore()
    })

    await waitFor(() =>
      expect(result.current.members).toEqual([
        ADMIN_PROJECT_MEMBER,
        REGULAR_PROJECT_MEMBER,
      ]),
    )

    expect(result.current.hasMore).toBe(false)
    expect(
      new URL(fetchMock.mock.calls[1]?.[0].url ?? '').searchParams.get('cursor'),
    ).toBe(ADMIN_PROJECT_MEMBER.userId)
  })

  test('asks for nobody while there is no search', () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ members: [], nextCursor: null }),
    )

    const { result } = renderHookWithQuery(() =>
      useProjectMembersQuery(SLUG, 'WEB', null),
    )

    expect(result.current.members).toBeUndefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('keeps the previous people while the next search loads', async () => {
    stubFetchHandler((request) => {
      const query = new URL(request.url).searchParams.get('query')

      return Response.json({
        members: query === 'Gra' ? [ADMIN_PROJECT_MEMBER] : [REGULAR_PROJECT_MEMBER],
        nextCursor: null,
      })
    })

    let search = 'Gra'

    const { result, rerender } = renderHookWithQuery(() =>
      useProjectMembersQuery(SLUG, 'WEB', search),
    )

    await waitFor(() =>
      expect(result.current.members).toEqual([ADMIN_PROJECT_MEMBER]),
    )

    search = 'Lin'
    rerender()

    expect(result.current.members).toEqual([ADMIN_PROJECT_MEMBER])

    await waitFor(() =>
      expect(result.current.members).toEqual([REGULAR_PROJECT_MEMBER]),
    )
  })
})

describe('useMemberActions', () => {
  test('changeRole sends the role and refreshes the members', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ member: { ...REGULAR_MEMBER, role: 'admin' } }),
    )

    const { result, queryClient } = renderHookWithQuery(() => useMemberActions(SLUG))

    seedCaches(queryClient)

    act(() => result.current.changeRole(REGULAR_MEMBER.userId, 'admin'))

    await waitFor(() => {
      expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(true)
    })

    expect(fetchMock.mock.calls[0]?.[0].method).toBe('PATCH')
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(false)
  })

  test('removeMember deletes the member and refreshes the members', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() => useMemberActions(SLUG))

    seedCaches(queryClient)

    act(() => result.current.removeMember(ADMIN_MEMBER.userId))

    await waitFor(() => {
      expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(true)
    })

    expect(fetchMock.mock.calls[0]?.[0].method).toBe('DELETE')
  })

  test('is not failed until a request fails, then is', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() => useMemberActions(SLUG))

    seedCaches(queryClient)

    expect(result.current.isFailed).toBe(false)

    act(() => result.current.removeMember(ADMIN_MEMBER.userId))

    await waitFor(() => expect(result.current.isFailed).toBe(true))

    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(false)
  })

  test('is failed when the role change fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() => useMemberActions(SLUG))

    seedCaches(queryClient)

    act(() => result.current.changeRole(REGULAR_MEMBER.userId, 'admin'))

    await waitFor(() => expect(result.current.isFailed).toBe(true))

    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(false)
  })
})

describe('useLeaveWorkspaceMutation', () => {
  test('refreshes the list of workspaces, not the members', async () => {
    stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useLeaveWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    act(() => result.current.leaveWorkspace())

    await waitFor(() => {
      expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(true)
    })

    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(false)
  })

  test('reports the error and leaves the caches alone when it fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useLeaveWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    act(() => result.current.leaveWorkspace())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(false)
  })
})

describe('useTransferWorkspaceMutation', () => {
  test('refreshes the list of workspaces and the members', async () => {
    stubFetchHandler(() => Response.json({ workspace: WORKSPACE }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useTransferWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    act(() => result.current.transferWorkspace({ userId: ADMIN_MEMBER.userId }))

    await waitFor(() => {
      expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(true)
    })

    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(true)
  })

  test('reports the error and leaves the caches alone when it fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useTransferWorkspaceMutation(SLUG),
    )

    seedCaches(queryClient)

    act(() => result.current.transferWorkspace({ userId: ADMIN_MEMBER.userId }))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(false)
    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(false)
  })
})
