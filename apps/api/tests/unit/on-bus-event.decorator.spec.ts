import { Injectable, Logger } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { afterEach, describe, expect, expectTypeOf, test, vi } from 'vitest'
import type { SessionEndedPayload } from '@modules/identity/sessions'
import type { TaskCreatedPayload } from '@modules/tracker/tasks'
import { EventsModule, OnBusEvent, emitBusEvent } from '@common/events'
import { SESSION_BUS_EVENT } from '@shared/constants'

const ENDED = SESSION_BUS_EVENT.ENDED
const EVENT_LISTENER_METADATA = 'EVENT_LISTENER_METADATA'

type Descriptor = Parameters<ReturnType<typeof OnBusEvent<typeof ENDED>>>[2]

@Injectable()
class FailingListener {
  @OnBusEvent(ENDED)
  onEnded(): void {
    throw new Error('listener failure')
  }
}

@Injectable()
class RunningListener {
  readonly received: SessionEndedPayload[] = []

  @OnBusEvent(ENDED)
  onEnded(event: SessionEndedPayload): void {
    this.received.push(event)
  }
}

async function createListenerApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [EventsModule],
    providers: [FailingListener, RunningListener],
  }).compile()

  const app = moduleRef.createNestApplication()

  await app.init()

  return app
}

afterEach(() => vi.restoreAllMocks())

describe('OnBusEvent', () => {
  test('a handler that cannot take the payload of its event does not type-check', () => {
    expectTypeOf<Descriptor>().toEqualTypeOf<{
      value?: (payload: SessionEndedPayload) => unknown
    }>()
    expectTypeOf<{
      value: (payload: TaskCreatedPayload) => void
    }>().not.toExtend<Descriptor>()
    expectTypeOf<{ value: () => void }>().toExtend<Descriptor>()
  })

  test('the decorator sets suppressErrors explicitly', () => {
    const handler: unknown = Reflect.get(FailingListener.prototype, 'onEnded')

    expect(Reflect.getMetadata(EVENT_LISTENER_METADATA, Object(handler))).toEqual([
      { event: ENDED, options: { suppressErrors: true } },
    ])
  })

  test('a listener that throws leaves the send resolved, the others run and the error is logged', async () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)
    const app = await createListenerApp()

    await expect(
      emitBusEvent(app.get(EventEmitter2), ENDED, { userId: 'u1' }),
    ).resolves.toBeUndefined()

    expect(error).toHaveBeenCalledWith('listener failure', expect.any(String))
    expect(app.get(RunningListener).received).toEqual([{ userId: 'u1' }])

    await app.close()
  })
})
