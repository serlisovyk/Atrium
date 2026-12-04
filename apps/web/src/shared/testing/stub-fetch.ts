import { vi } from 'vitest'

export function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(() => Promise.resolve(Response.json(body, { status })))

  vi.stubGlobal('fetch', fetchMock)

  return fetchMock
}
