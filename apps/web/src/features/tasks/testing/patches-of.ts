import type { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

type FetchMock = ReturnType<typeof stubFetchHandler>

export async function patchesOf(fetchMock: FetchMock) {
  const bodies: unknown[] = []

  for (const [request] of fetchMock.mock.calls) {
    if (request.method === 'PATCH') bodies.push(await request.clone().json())
  }

  return bodies
}
