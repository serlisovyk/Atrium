import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { uploadService } from './upload.service'

const FILE_ID = '0195d6c0-0000-7000-8000-000000000001'

const FILE = {
  id: FILE_ID,
  purpose: 'avatar',
  name: 'me.png',
  mime: 'image/png',
  size: 3,
  status: 'pending',
  createdAt: '2026-12-22T10:00:00.000Z',
}

const STARTED = {
  file: FILE,
  upload: { url: 'http://storage.test/atrium', fields: { key: 'tmp/x' } },
}

const BODY = {
  purpose: 'avatar' as const,
  name: 'me.png',
  size: 3,
  mime: 'image/png',
}

const SIGNAL = new AbortController().signal

function readRequest(fetchMock: ReturnType<typeof stubFetchHandler>) {
  const request = fetchMock.mock.calls[0]?.[0]

  if (!request) throw new Error('no request')

  return { request, pathname: new URL(request.url).pathname }
}

describe('uploadService', () => {
  test('starts the upload of an account file', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(STARTED))

    const answer = await uploadService.startUpload({
      target: { purpose: 'avatar' },
      body: BODY,
      signal: SIGNAL,
    })

    const { request, pathname } = readRequest(fetchMock)

    expect(answer).toEqual(STARTED)
    expect(request.method).toBe('POST')
    expect(pathname).toBe('/api/v1/files')
    expect(await request.json()).toEqual(BODY)
  })

  test('starts the upload of a workspace file under its slug', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(STARTED))

    await uploadService.startUpload({
      target: { purpose: 'attachment', slug: 'ada-lab' },
      body: { ...BODY, purpose: 'attachment' as const },
      signal: SIGNAL,
    })

    expect(readRequest(fetchMock).pathname).toBe('/api/v1/workspaces/ada-lab/files')
  })

  test.each([
    [{ purpose: 'avatar' } as const, `/api/v1/files/${FILE_ID}/confirm`],
    [
      { purpose: 'attachment', slug: 'ada-lab' } as const,
      `/api/v1/workspaces/ada-lab/files/${FILE_ID}/confirm`,
    ],
  ])('confirms a file of %o', async (target, path) => {
    const fetchMock = stubFetchHandler(() => Response.json({ file: FILE }))

    const answer = await uploadService.confirmUpload({
      target,
      fileId: FILE_ID,
      signal: SIGNAL,
    })

    const { request, pathname } = readRequest(fetchMock)

    expect(answer).toEqual({ file: FILE })
    expect(request.method).toBe('POST')
    expect(pathname).toBe(path)
  })

  test('rejects an answer that fails the schema', async () => {
    stubFetchHandler(() => Response.json({ file: { id: 1 } }))

    await expect(
      uploadService.confirmUpload({
        target: { purpose: 'avatar' },
        fileId: FILE_ID,
        signal: SIGNAL,
      }),
    ).rejects.toThrow()
  })
})
