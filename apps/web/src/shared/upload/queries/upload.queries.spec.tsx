import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { stubXhr } from '@shared/testing/stub-xhr'
import { useUploadFileMutation } from './upload.queries'

const FILE_ID = '0195d6c0-0000-7000-8000-000000000001'

const FILE = {
  id: FILE_ID,
  purpose: 'avatar',
  name: 'me.png',
  mime: 'image/png',
  size: 3,
  status: 'ready',
  createdAt: '2026-12-22T10:00:00.000Z',
}

const STARTED = {
  file: { ...FILE, status: 'pending' },
  upload: { url: 'http://storage.test/atrium', fields: { key: 'tmp/x' } },
}

const CONFIRM_PATH = `/api/v1/files/${FILE_ID}/confirm`

const PICTURE = new File(['abc'], 'me.png', { type: 'image/png' })

function stubUploadApi(
  confirm: () => Response = () => Response.json({ file: FILE }),
) {
  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)

    if (pathname === CONFIRM_PATH) return confirm()

    return Response.json(STARTED)
  })
}

function renderUpload() {
  const requests = stubXhr()

  const { result, unmount } = renderHookWithQuery(() =>
    useUploadFileMutation({ purpose: 'avatar' }),
  )

  function start(file = PICTURE) {
    let upload: ReturnType<typeof result.current.uploadFile> | undefined

    act(() => {
      upload = result.current.uploadFile(file)
    })

    return upload
  }

  return { result, unmount, requests, start }
}

describe('useUploadFileMutation', () => {
  test('starts, sends to the storage with progress and confirms', async () => {
    const fetchMock = stubUploadApi()
    const { result, requests, start } = renderUpload()

    const upload = start()

    await waitFor(() => expect(requests).toHaveLength(1))
    expect(result.current.isPending).toBe(true)
    expect(result.current.progress).toBe(0)

    act(() => requests[0]?.progress(1, 2))
    expect(result.current.progress).toBe(50)
    expect(countRequests(fetchMock, CONFIRM_PATH)).toBe(0)

    act(() => requests[0]?.respond(204))

    await expect(upload).resolves.toEqual(FILE)
    expect(countRequests(fetchMock, CONFIRM_PATH)).toBe(1)
    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current.progress).toBeUndefined()
    expect(result.current.errorMessage).toBeUndefined()
  })

  test('sends nothing for a file of a wrong type', async () => {
    const fetchMock = stubUploadApi()
    const { result, requests, start } = renderUpload()

    await expect(
      start(new File(['abc'], 'a.pdf', { type: 'application/pdf' })),
    ).resolves.toBeUndefined()

    await waitFor(() =>
      expect(result.current.errorMessage).toBe('Цей тип файлу не підходить'),
    )
    expect(fetchMock).not.toHaveBeenCalled()
    expect(requests).toHaveLength(0)
  })

  test('cancels the send to the storage and confirms nothing', async () => {
    const fetchMock = stubUploadApi()
    const { result, requests, start } = renderUpload()

    const upload = start()

    await waitFor(() => expect(requests).toHaveLength(1))

    act(() => result.current.cancelUpload())

    await expect(upload).resolves.toBeUndefined()
    expect(requests[0]?.abort).toHaveBeenCalledOnce()
    expect(countRequests(fetchMock, CONFIRM_PATH)).toBe(0)
    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current.errorMessage).toBeUndefined()
  })

  test('cancels the start before anything goes to the storage', async () => {
    stubFetchHandler(
      (request) =>
        new Promise<Response>((_, reject) => {
          request.signal.addEventListener('abort', () =>
            reject(new DOMException('Cancelled', 'AbortError')),
          )
        }),
    )
    const { result, requests, start } = renderUpload()

    const upload = start()

    act(() => result.current.cancelUpload())

    await expect(upload).resolves.toBeUndefined()
    expect(requests).toHaveLength(0)
    expect(result.current.errorMessage).toBeUndefined()
  })

  test('cancels the confirmation', async () => {
    const fetchMock = stubFetchHandler((request) => {
      const { pathname } = new URL(request.url)

      if (pathname !== CONFIRM_PATH) return Response.json(STARTED)

      return new Promise<Response>((_, reject) => {
        request.signal.addEventListener('abort', () =>
          reject(new DOMException('Cancelled', 'AbortError')),
        )
      })
    })
    const { result, requests, start } = renderUpload()

    const upload = start()

    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.respond(204))
    await waitFor(() => expect(countRequests(fetchMock, CONFIRM_PATH)).toBe(1))

    act(() => result.current.cancelUpload())

    await expect(upload).resolves.toBeUndefined()
    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current.errorMessage).toBeUndefined()
  })

  test('aborts the upload when the screen is left', async () => {
    stubUploadApi()
    const { unmount, requests, start } = renderUpload()

    const upload = start()

    await waitFor(() => expect(requests).toHaveLength(1))

    unmount()

    await expect(upload).resolves.toBeUndefined()
    expect(requests[0]?.abort).toHaveBeenCalledOnce()
  })

  test.each([
    [403, 'Сховище не прийняло файл. Спробуйте ще раз'],
    [500, 'Сховище не прийняло файл. Спробуйте ще раз'],
  ])('tells that the storage refused with %i', async (status, message) => {
    stubUploadApi()
    const { result, requests, start } = renderUpload()

    const upload = start()

    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.respond(status))

    await expect(upload).resolves.toBeUndefined()
    await waitFor(() => expect(result.current.errorMessage).toBe(message))
  })

  test('tells about a lost connection to the storage', async () => {
    stubUploadApi()
    const { result, requests, start } = renderUpload()

    void start()

    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.fail())

    await waitFor(() =>
      expect(result.current.errorMessage).toMatch(/^Немає зв’язку/),
    )
  })

  test('tells about a lost connection to the API', async () => {
    stubFetchHandler(() => Promise.reject(new TypeError('Failed to fetch')))
    const { result, start } = renderUpload()

    void start()

    await waitFor(() =>
      expect(result.current.errorMessage).toMatch(/^Немає зв’язку/),
    )
  })

  test('shows the text of the code of a refused confirmation', async () => {
    stubUploadApi(() => errorResponse(422, 'FILE_IMAGE_INVALID'))
    const { result, requests, start } = renderUpload()

    const upload = start()

    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.respond(204))

    await expect(upload).resolves.toBeUndefined()
    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        'Зображення не вдається прочитати або воно завелике',
      ),
    )
  })
})
