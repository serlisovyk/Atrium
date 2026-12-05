import { vi } from 'vitest'

export function stubFetchHandler(
  handler: (request: Request) => Response | Promise<Response>,
) {
  const fetchMock = vi.fn((request: Request) => Promise.resolve(handler(request)))

  vi.stubGlobal('fetch', fetchMock)

  return fetchMock
}
