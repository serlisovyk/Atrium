import { Injectable, Logger, type Type } from '@nestjs/common'
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { EventsModule } from '@common/events'

const PROBE_EVENT = 'probe.happened'

@Injectable()
class ProbeListener {
  readonly received: unknown[] = []

  @OnEvent(PROBE_EVENT)
  onHappened(payload: unknown): void {
    this.received.push(payload)
  }
}

@Injectable()
class FailingListener {
  @OnEvent(PROBE_EVENT)
  onHappened(): void {
    throw new Error('sync failure')
  }
}

@Injectable()
class RejectingListener {
  @OnEvent(PROBE_EVENT)
  onHappened(): Promise<void> {
    return Promise.reject(new Error('async failure'))
  }
}

async function createBus(...listeners: Type[]) {
  const moduleRef = await Test.createTestingModule({
    imports: [EventsModule],
    providers: listeners,
  }).compile()

  const app = moduleRef.createNestApplication()

  await app.init()

  return { app, bus: app.get(EventEmitter2) }
}

afterEach(() => vi.restoreAllMocks())

describe('EventsModule', () => {
  test('hands an event to its listener at once, inside emit', async () => {
    const { app, bus } = await createBus(ProbeListener)

    bus.emit(PROBE_EVENT, { id: 1 })

    expect(app.get(ProbeListener).received).toEqual([{ id: 1 }])

    await app.close()
  })

  test.each([
    ['throws', FailingListener],
    ['rejects', RejectingListener],
  ])(
    'emitAsync resolves after a listener that %s, logging it',
    async (_, failing) => {
      const error = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined)

      const { app, bus } = await createBus(failing, ProbeListener)

      await expect(bus.emitAsync(PROBE_EVENT, { id: 3 })).resolves.toBeDefined()

      expect(error).toHaveBeenCalledTimes(1)
      expect(app.get(ProbeListener).received).toEqual([{ id: 3 }])

      await app.close()
    },
  )

  test.each([
    ['throws', FailingListener, 'sync failure'],
    ['rejects', RejectingListener, 'async failure'],
  ])(
    'logs a listener that %s and keeps the others running',
    async (_, failing, message) => {
      const error = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => undefined)

      const { app, bus } = await createBus(failing, ProbeListener)

      expect(() => bus.emit(PROBE_EVENT, { id: 2 })).not.toThrow()

      await vi.waitFor(() =>
        expect(error).toHaveBeenCalledWith(message, expect.any(String)),
      )

      expect(app.get(ProbeListener).received).toEqual([{ id: 2 }])

      await app.close()
    },
  )
})
