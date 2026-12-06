import type { QueryClient } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { INVITE_PREVIEW, INVITE_TOKEN, INVITES, SINGLE_USE_INVITE } from '../testing'
import { errorResponse } from '@shared/testing/error-response'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  useAcceptInviteMutation,
  useCreateInviteMutation,
  useInvitePreviewQuery,
  useInvitesQuery,
  useRevokeInviteMutation,
} from './invites.queries'

const SLUG = 'ada-lab'

const REQUEST = { role: 'member', expiresInDays: 7, maxUses: 1 } as const

function seedCaches(queryClient: QueryClient) {
  queryClient.setQueryData(API_QUERY_KEYS.invites(SLUG), { invites: INVITES })
  queryClient.setQueryData(API_QUERY_KEYS.members(SLUG), { members: [] })
}

function isInvalidated(queryClient: QueryClient, key: string[]) {
  return queryClient.getQueryState(key)?.isInvalidated
}

describe('useInvitesQuery', () => {
  test('is loading until the list answers, then holds the invites', async () => {
    stubFetchHandler(() => Response.json({ invites: INVITES }))

    const { result, queryClient } = renderHookWithQuery(() => useInvitesQuery(SLUG))

    expect(result.current).toMatchObject({ invites: undefined, isPending: true })

    await waitFor(() => expect(result.current.invites).toEqual(INVITES))

    expect(result.current).toMatchObject({ isPending: false, isError: false })
    expect(queryClient.getQueryData(API_QUERY_KEYS.invites(SLUG))).toEqual({
      invites: INVITES,
    })
  })

  test('reports an error and no invites when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result } = renderHookWithQuery(() => useInvitesQuery(SLUG))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.invites).toBeUndefined()
  })
})

describe('useCreateInviteMutation', () => {
  test('resolves the created invite, keeps it and refreshes the invites', async () => {
    const created = { invite: SINGLE_USE_INVITE, token: INVITE_TOKEN }

    stubFetchHandler(() => Response.json(created, { status: 201 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useCreateInviteMutation(SLUG),
    )

    seedCaches(queryClient)

    expect(result.current.createdInvite).toBeUndefined()

    const response = await act(() => result.current.createInvite(REQUEST))

    expect(response).toEqual(created)
    await waitFor(() => expect(result.current.createdInvite).toEqual(created))
    expect(isInvalidated(queryClient, API_QUERY_KEYS.invites(SLUG))).toBe(true)
    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(false)
  })

  test('rejects and leaves the invites alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useCreateInviteMutation(SLUG),
    )

    seedCaches(queryClient)

    await expect(act(() => result.current.createInvite(REQUEST))).rejects.toThrow()

    expect(result.current.createdInvite).toBeUndefined()
    expect(isInvalidated(queryClient, API_QUERY_KEYS.invites(SLUG))).toBe(false)
  })
})

describe('useRevokeInviteMutation', () => {
  test('deletes the invite and refreshes the invites', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useRevokeInviteMutation(SLUG),
    )

    seedCaches(queryClient)

    act(() => result.current.revokeInvite(SINGLE_USE_INVITE.id))

    await waitFor(() => {
      expect(isInvalidated(queryClient, API_QUERY_KEYS.invites(SLUG))).toBe(true)
    })

    expect(fetchMock.mock.calls[0]?.[0].method).toBe('DELETE')
    expect(isInvalidated(queryClient, API_QUERY_KEYS.members(SLUG))).toBe(false)
  })

  test('reports the error and leaves the invites alone when it fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useRevokeInviteMutation(SLUG),
    )

    seedCaches(queryClient)

    act(() => result.current.revokeInvite(SINGLE_USE_INVITE.id))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(isInvalidated(queryClient, API_QUERY_KEYS.invites(SLUG))).toBe(false)
  })
})

describe('useInvitePreviewQuery', () => {
  test('is loading until the link answers, then holds the workspace and the role', async () => {
    stubFetchHandler(() => Response.json(INVITE_PREVIEW))

    const { result } = renderHookWithQuery(() => useInvitePreviewQuery(INVITE_TOKEN))

    expect(result.current).toMatchObject({ isPending: true, isInvalid: false })

    await waitFor(() => expect(result.current.isPending).toBe(false))

    expect(result.current).toMatchObject({
      invite: INVITE_PREVIEW,
      isInvalid: false,
      isError: false,
    })
  })

  test('calls a 404 an invalid link, not a failure', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    const { result } = renderHookWithQuery(() => useInvitePreviewQuery(INVITE_TOKEN))

    await waitFor(() => expect(result.current.isInvalid).toBe(true))

    expect(result.current.isError).toBe(false)
  })

  test('calls any other failure an error, not an invalid link', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    const { result } = renderHookWithQuery(() => useInvitePreviewQuery(INVITE_TOKEN))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.isInvalid).toBe(false)
  })
})

describe('useAcceptInviteMutation', () => {
  test('accepts the link and refreshes the list of workspaces', async () => {
    stubFetchHandler(() => Response.json({ workspaceSlug: 'ada-lab' }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useAcceptInviteMutation(INVITE_TOKEN),
    )

    queryClient.setQueryData(API_QUERY_KEYS.WORKSPACES, { workspaces: [] })

    const onSuccess = vi.fn()

    act(() => result.current.acceptInvite(undefined, { onSuccess }))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))

    expect(onSuccess.mock.calls[0]?.[0]).toEqual({ workspaceSlug: 'ada-lab' })
    expect(isInvalidated(queryClient, API_QUERY_KEYS.WORKSPACES)).toBe(true)
  })

  test('refreshes the preview of the link on a 404, so it turns invalid', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    const { result, queryClient } = renderHookWithQuery(() =>
      useAcceptInviteMutation(INVITE_TOKEN),
    )

    queryClient.setQueryData(API_QUERY_KEYS.inviteLink(INVITE_TOKEN), INVITE_PREVIEW)

    act(() => result.current.acceptInvite())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(isInvalidated(queryClient, API_QUERY_KEYS.inviteLink(INVITE_TOKEN))).toBe(
      true,
    )
  })

  test('leaves the preview alone on any other failure', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    const { result, queryClient } = renderHookWithQuery(() =>
      useAcceptInviteMutation(INVITE_TOKEN),
    )

    queryClient.setQueryData(API_QUERY_KEYS.inviteLink(INVITE_TOKEN), INVITE_PREVIEW)

    act(() => result.current.acceptInvite())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(isInvalidated(queryClient, API_QUERY_KEYS.inviteLink(INVITE_TOKEN))).toBe(
      false,
    )
  })
})
