import { waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { API_QUERY_KEYS } from '@shared/config'
import { errorResponse } from '@shared/testing/error-response'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { EMPTY_SEARCH_RESPONSE, SEARCH_RESPONSE } from '../testing'
import { useSearchQuery } from './search.queries'

const SLUG = 'ada-lab'

describe('useSearchQuery', () => {
  test('asks nothing for a text shorter than two characters', () => {
    const fetchMock = stubFetchHandler(() => Response.json(SEARCH_RESPONSE))

    const { result } = renderHookWithQuery(() => useSearchQuery(SLUG, 'f'))

    expect(result.current).toMatchObject({ response: undefined, isPending: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('is loading until the answer comes, then holds the tasks and the projects', async () => {
    stubFetchHandler(() => Response.json(SEARCH_RESPONSE))

    const { result, queryClient } = renderHookWithQuery(() =>
      useSearchQuery(SLUG, 'foot'),
    )

    expect(result.current.isPending).toBe(true)

    await waitFor(() => expect(result.current.response).toEqual(SEARCH_RESPONSE))

    expect(result.current).toMatchObject({ isPending: false, isError: false })
    expect(
      queryClient.getQueryData(API_QUERY_KEYS.workspaceSearch(SLUG, 'foot')),
    ).toEqual(SEARCH_RESPONSE)
  })

  test('keeps the old answer while a changed text loads', async () => {
    const answers = [SEARCH_RESPONSE, EMPTY_SEARCH_RESPONSE]

    stubFetchHandler(() => Response.json(answers.shift()))

    let searchTerm = 'foot'

    const { result, rerender } = renderHookWithQuery(() =>
      useSearchQuery(SLUG, searchTerm),
    )

    await waitFor(() => expect(result.current.response).toEqual(SEARCH_RESPONSE))

    searchTerm = 'footer'
    rerender()

    expect(result.current.response).toEqual(SEARCH_RESPONSE)

    await waitFor(() =>
      expect(result.current.response).toEqual(EMPTY_SEARCH_RESPONSE),
    )
  })

  test('reports an error and no answer when the request fails', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    const { result } = renderHookWithQuery(() => useSearchQuery(SLUG, 'foot'))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.response).toBeUndefined()
  })
})
