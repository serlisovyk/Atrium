import type { INestApplication } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { vi, type MockInstance } from 'vitest'

type EmitSpy = MockInstance<EventEmitter2['emit']>

type EmitAsyncSpy = MockInstance<EventEmitter2['emitAsync']>

export interface BusSpy {
  emit: EmitSpy
  emitAsync: EmitAsyncSpy
  sent: (name: string) => unknown[]
  sentAsync: (name: string) => unknown[]
  isSilent: () => boolean
}

function payloadsOf(calls: readonly unknown[][], name: string): unknown[] {
  return calls.filter(([event]) => event === name).map(([, payload]) => payload)
}

export function spyOnBus(app: INestApplication): BusSpy {
  const bus = app.get(EventEmitter2, { strict: false })

  const emit = vi.spyOn(bus, 'emit')

  const emitAsync = vi.spyOn(bus, 'emitAsync')

  return {
    emit,
    emitAsync,
    sent: (name) => payloadsOf(emit.mock.calls, name),
    sentAsync: (name) => payloadsOf(emitAsync.mock.calls, name),
    isSilent: () =>
      emit.mock.calls.length === 0 && emitAsync.mock.calls.length === 0,
  }
}
