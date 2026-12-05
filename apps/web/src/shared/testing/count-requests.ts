import type { stubFetchHandler } from './stub-fetch-handler'

export function countRequests(
  fetchMock: ReturnType<typeof stubFetchHandler>,
  path: string,
) {
  const paths = fetchMock.mock.calls.map(
    ([request]) => new URL(request.url).pathname,
  )

  return paths.filter((requestPath) => requestPath === path).length
}
