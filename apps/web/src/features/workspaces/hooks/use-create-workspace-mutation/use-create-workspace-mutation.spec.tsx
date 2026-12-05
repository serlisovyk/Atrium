import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { WORKSPACE } from '@shared/testing/workspace.fixture'
import { workspacesQueryOptions } from '../../workspaces-query'
import { useCreateWorkspaceMutation } from './use-create-workspace-mutation'

const REQUEST = { name: 'Ada Lab' }

const EMPTY_LIST = { workspaces: [], lastWorkspaceSlug: null }

describe('useCreateWorkspaceMutation', () => {
  test('returns the created workspace and refreshes the list', async () => {
    stubFetchHandler(() => Response.json({ workspace: WORKSPACE }, { status: 201 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useCreateWorkspaceMutation(),
    )

    queryClient.setQueryData(workspacesQueryOptions.queryKey, EMPTY_LIST)

    const response = await act(() => result.current.mutateAsync(REQUEST))

    expect(response).toEqual({ workspace: WORKSPACE })
    expect(
      queryClient.getQueryState(workspacesQueryOptions.queryKey)?.isInvalidated,
    ).toBe(true)
  })

  test('leaves the list alone when the request fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 500 }))

    const { result, queryClient } = renderHookWithQuery(() =>
      useCreateWorkspaceMutation(),
    )

    queryClient.setQueryData(workspacesQueryOptions.queryKey, EMPTY_LIST)

    act(() => result.current.mutate(REQUEST))

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })

    expect(
      queryClient.getQueryState(workspacesQueryOptions.queryKey)?.isInvalidated,
    ).toBe(false)
  })
})
