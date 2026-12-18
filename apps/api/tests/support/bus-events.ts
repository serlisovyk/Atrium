import type { INestApplication } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { vi, type MockInstance } from 'vitest'

type EmitAsyncSpy = MockInstance<EventEmitter2['emitAsync']>

export interface BusSpy {
  emitAsync: EmitAsyncSpy
  sent: (name: string) => unknown[]
  isSilent: () => boolean
}

function payloadsOf(calls: readonly unknown[][], name: string): unknown[] {
  return calls.filter(([event]) => event === name).map(([, payload]) => payload)
}

export function spyOnBus(app: INestApplication): BusSpy {
  const bus = app.get(EventEmitter2, { strict: false })

  const emitAsync = vi.spyOn(bus, 'emitAsync')

  return {
    emitAsync,
    sent: (name) => payloadsOf(emitAsync.mock.calls, name),
    isSilent: () => emitAsync.mock.calls.length === 0,
  }
}
