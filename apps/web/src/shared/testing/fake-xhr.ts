import { vi } from 'vitest'

export class FakeXhr {
  status = 0

  body: FormData | null = null

  upload: { onprogress: ((event: ProgressEvent) => void) | null } = {
    onprogress: null,
  }

  onload: (() => void) | null = null

  onerror: (() => void) | null = null

  onabort: (() => void) | null = null

  onloadend: (() => void) | null = null

  readonly open = vi.fn()

  readonly setRequestHeader = vi.fn()

  readonly abort = vi.fn(() => {
    this.onabort?.()
    this.onloadend?.()
  })

  send(body: FormData) {
    this.body = body
  }

  progress(loaded: number, total: number) {
    this.upload.onprogress?.(
      new ProgressEvent('progress', { lengthComputable: true, loaded, total }),
    )
  }

  respond(status: number) {
    this.status = status
    this.onload?.()
    this.onloadend?.()
  }

  fail() {
    this.onerror?.()
    this.onloadend?.()
  }
}
