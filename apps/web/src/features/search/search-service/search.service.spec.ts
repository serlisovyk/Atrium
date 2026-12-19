import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SEARCH_RESPONSE } from '../testing'
import { searchService } from './search.service'

describe('searchService', () => {
  test('search asks the workspace for the text and returns the groups', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(SEARCH_RESPONSE))

    await expect(searchService.search('ada-lab', 'foot')).resolves.toEqual(
      SEARCH_RESPONSE,
    )

    const [request] = fetchMock.mock.calls[0] ?? []
    const url = new URL(request?.url ?? '')

    expect(request?.method).toBe('GET')
    expect(url.pathname).toBe('/api/v1/workspaces/ada-lab/search')
    expect(Object.fromEntries(url.searchParams)).toEqual({ searchTerm: 'foot' })
  })

  test('search stops the request when the signal aborts', async () => {
    stubFetchHandler(() => Response.json(SEARCH_RESPONSE))

    const controller = new AbortController()

    const request = searchService.search('ada-lab', 'foot', controller.signal)

    controller.abort()

    await expect(request).rejects.toThrow()
  })

  test('search rejects an answer that is not the groups', async () => {
    stubFetchHandler(() => Response.json({ tasks: [{ key: 'WEB-1' }] }))

    await expect(searchService.search('ada-lab', 'foot')).rejects.toThrow()
  })
})
