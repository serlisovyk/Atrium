import type { SearchResponse } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import type { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SEARCH_RESPONSE } from './search.fixture'

type FetchMock = ReturnType<typeof stubFetchHandler>

const SEARCH_PATH = '/api/v1/workspaces/ada-lab/search'

export interface StubSearchApiOptions {
  response?: SearchResponse
  isFailing?: boolean
}

export function stubSearchApi(
  fetchMock: FetchMock,
  options: StubSearchApiOptions = {},
) {
  const { response = SEARCH_RESPONSE } = options

  let isFailing = options.isFailing ?? false

  const answer = fetchMock.getMockImplementation()

  fetchMock.mockImplementation((request) => {
    if (new URL(request.url).pathname !== SEARCH_PATH) {
      return answer?.(request) ?? Promise.resolve(errorResponse(500, 'INTERNAL'))
    }

    if (isFailing) return Promise.resolve(errorResponse(500, 'INTERNAL'))

    return Promise.resolve(Response.json(response))
  })

  const getSearchTerms = () =>
    fetchMock.mock.calls
      .map(([request]) => new URL(request.url))
      .filter(({ pathname }) => pathname === SEARCH_PATH)
      .map(({ searchParams }) => searchParams.get('searchTerm'))

  return {
    getSearchTerms,
    setIsFailing: (value: boolean) => {
      isFailing = value
    },
  }
}
