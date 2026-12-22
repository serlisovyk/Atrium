import { vi } from 'vitest'
import { FakeXhr } from './fake-xhr'

export function stubXhr() {
  const requests: FakeXhr[] = []

  class RecordedXhr extends FakeXhr {
    constructor() {
      super()
      requests.push(this)
    }
  }

  vi.stubGlobal('XMLHttpRequest', RecordedXhr)

  return requests
}
