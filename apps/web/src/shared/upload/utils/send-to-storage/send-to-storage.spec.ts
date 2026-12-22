import { describe, expect, test, vi } from 'vitest'
import { stubXhr } from '@shared/testing/stub-xhr'
import { sendToStorage } from './send-to-storage'

const UPLOAD = {
  url: 'http://storage.test/atrium',
  fields: { key: 'tmp/x', policy: 'signed' },
}

function send(controller = new AbortController()) {
  const requests = stubXhr()

  const onProgress = vi.fn()

  const sent = sendToStorage({
    upload: UPLOAD,
    file: new File(['abc'], 'me.png', { type: 'image/png' }),
    signal: controller.signal,
    onProgress,
  })

  return { sent, request: requests[0], onProgress, controller }
}

describe('sendToStorage', () => {
  test('posts the fields of the form and then the file, with no headers', async () => {
    const { sent, request } = send()

    request?.respond(204)
    await sent

    expect(request?.open).toHaveBeenCalledWith('POST', UPLOAD.url)
    expect(request?.setRequestHeader).not.toHaveBeenCalled()
    expect([...(request?.body?.keys() ?? [])]).toEqual(['key', 'policy', 'file'])
  })

  test('reports the sent share in percent', () => {
    const { request, onProgress } = send()

    request?.progress(1, 3)

    expect(onProgress).toHaveBeenCalledWith(33)
  })

  test('fails as a storage refusal on an error status', async () => {
    const { sent, request } = send()

    request?.respond(403)

    await expect(sent).rejects.toMatchObject({ kind: 'storage' })
  })

  test('fails as a network error without an answer', async () => {
    const { sent, request } = send()

    request?.fail()

    await expect(sent).rejects.toMatchObject({ kind: 'network' })
  })

  test('aborts the request when cancelled', async () => {
    const { sent, request, controller } = send()

    controller.abort()

    await expect(sent).rejects.toThrow()
    expect(request?.abort).toHaveBeenCalledOnce()
  })

  test('sends nothing when already cancelled', async () => {
    const controller = new AbortController()

    controller.abort()

    const { sent, request } = send(controller)

    await expect(sent).rejects.toThrow()
    expect(request).toBeUndefined()
  })
})
