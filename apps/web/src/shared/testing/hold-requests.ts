import type { stubFetchHandler } from './stub-fetch-handler'

type FetchMock = ReturnType<typeof stubFetchHandler>

export function holdRequests(fetchMock: FetchMock, ...paths: readonly string[]) {
  const answer = fetchMock.getMockImplementation()

  let release: () => void = () => undefined

  const gate = new Promise<void>((resolve) => {
    release = resolve
  })

  fetchMock.mockImplementation(async (request) => {
    if (paths.includes(new URL(request.url).pathname)) await gate

    return answer?.(request) ?? new Response(null, { status: 500 })
  })

  return release
}
