import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { fileLinksService } from './file-links.service'

const FILE_ID = '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'

const LINK = {
  id: FILE_ID,
  url: 'http://storage.test/atrium/picture',
  expiresAt: '2026-12-23T12:00:00.000Z',
}

describe('fileLinksService', () => {
  test('asks the links of files of a workspace', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ links: [LINK] }))

    const response = await fileLinksService.listLinks('ada-lab', [FILE_ID])

    const request = fetchMock.mock.calls[0]?.[0]

    expect(response).toEqual({ links: [LINK] })
    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(
      '/api/v1/workspaces/ada-lab/files/links',
    )
  })

  test('rejects an answer that is not a list of links', async () => {
    stubFetchHandler(() => Response.json({ links: [{ id: FILE_ID }] }))

    await expect(fileLinksService.listLinks('ada-lab', [FILE_ID])).rejects.toThrow()
  })
})
