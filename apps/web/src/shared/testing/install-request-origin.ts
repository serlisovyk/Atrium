export function installRequestOrigin() {
  const NativeRequest = globalThis.Request

  class OriginRequest extends NativeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      const resolvedInput =
        typeof input === 'string' ? new URL(input, location.href) : input

      super(resolvedInput, init)
    }
  }

  globalThis.Request = OriginRequest
}
