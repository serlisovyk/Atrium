import { vi } from 'vitest'
import { z } from 'zod'

const authSchema = z.object({ token: z.unknown() })

type Listener = (...args: unknown[]) => void

interface SocketOptions {
  auth?: (callback: (auth: unknown) => void) => void
}

class FakeSocket {
  connected = false

  options: SocketOptions = {}

  readonly emit = vi.fn()

  readonly connect = vi.fn(() => this)

  readonly disconnect = vi.fn(() => {
    this.connected = false

    return this
  })

  private listeners = new Map<string, Set<Listener>>()

  on(event: string, listener: Listener) {
    const listeners = this.listeners.get(event) ?? new Set<Listener>()

    listeners.add(listener)
    this.listeners.set(event, listeners)

    return this
  }

  off(event: string, listener: Listener) {
    this.listeners.get(event)?.delete(listener)

    return this
  }

  listenerCount(event: string) {
    return this.listeners.get(event)?.size ?? 0
  }

  serverConnects() {
    this.connected = true
    this.fire('connect')
  }

  serverDisconnects(reason = 'transport close') {
    this.connected = false
    this.fire('disconnect', reason)
  }

  serverRefuses(code: string) {
    this.fire('connect_error', Object.assign(new Error(code), { data: { code } }))
  }

  serverEmits(event: string, payload: unknown) {
    this.fire(event, payload)
  }

  readToken() {
    let token: unknown

    this.options.auth?.((auth) => {
      token = authSchema.parse(auth).token
    })

    return token
  }

  reset() {
    this.connected = false
    this.listeners.clear()
    this.emit.mockClear()
    this.connect.mockClear()
    this.disconnect.mockClear()
  }

  private fire(event: string, ...args: unknown[]) {
    this.listeners.get(event)?.forEach((listener) => listener(...args))
  }
}

export const fakeSocket = new FakeSocket()
