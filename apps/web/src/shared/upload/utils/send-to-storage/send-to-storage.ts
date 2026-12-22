import type { StorageUploadRequest } from '../../types'
import { UploadError } from '../upload-error'
import { CANCELLED_MESSAGE } from './constants'

export function sendToStorage(request: StorageUploadRequest): Promise<void> {
  const { upload, file, signal, onProgress } = request

  return new Promise((resolve, reject) => {
    signal.throwIfAborted()

    const form = new FormData()

    for (const [name, value] of Object.entries(upload.fields)) {
      form.append(name, value)
    }

    form.append('file', file)

    const xhr = new XMLHttpRequest()

    const abort = () => xhr.abort()

    xhr.upload.onprogress = ({ loaded, total }) => {
      if (total > 0) onProgress(Math.round((loaded / total) * 100))
    }
    xhr.onload = () => {
      const isStored = xhr.status >= 200 && xhr.status < 300

      if (isStored) {
        resolve()
      } else {
        reject(new UploadError('storage'))
      }
    }
    xhr.onerror = () => reject(new UploadError('network'))
    xhr.onabort = () => reject(new DOMException(CANCELLED_MESSAGE, 'AbortError'))
    xhr.onloadend = () => signal.removeEventListener('abort', abort)

    signal.addEventListener('abort', abort, { once: true })

    xhr.open('POST', upload.url)
    xhr.send(form)
  })
}
