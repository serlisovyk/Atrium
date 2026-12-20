import { EventEmitter2 } from '@nestjs/event-emitter'
import { describe, expect, expectTypeOf, test, vi } from 'vitest'
import type { SessionEndedPayload } from '@modules/identity/sessions'
import type { TaskCreatedPayload } from '@modules/tracker/tasks'
import { emitBusEvent } from '@common/events'
import type { TASK_BUS_EVENT } from '@shared/constants'
import { SESSION_BUS_EVENT } from '@shared/constants'
import type { BusEventMap, BusEventName } from '@shared/types'

const ENDED = SESSION_BUS_EVENT.ENDED

type EmitArguments = Parameters<typeof emitBusEvent<typeof ENDED>>

describe('emitBusEvent', () => {
  test('the map ties an event name to its payload', () => {
    expectTypeOf<BusEventMap[typeof ENDED]>().toEqualTypeOf<SessionEndedPayload>()
    expectTypeOf<
      BusEventMap[typeof TASK_BUS_EVENT.CREATED]
    >().toEqualTypeOf<TaskCreatedPayload>()
  })

  test('another payload, an incomplete one or an unknown name does not type-check', () => {
    expectTypeOf<EmitArguments[2]>().toEqualTypeOf<SessionEndedPayload>()
    expectTypeOf<TaskCreatedPayload>().not.toExtend<EmitArguments[2]>()
    expectTypeOf<Record<string, never>>().not.toExtend<EmitArguments[2]>()
    expectTypeOf<'session.vanished'>().not.toExtend<BusEventName>()
  })

  test('awaits emitAsync with the name and the payload', async () => {
    const emitter = new EventEmitter2()
    const emitAsync = vi.spyOn(emitter, 'emitAsync')

    await emitBusEvent(emitter, ENDED, { userId: 'u1' })

    expect(emitAsync).toHaveBeenCalledExactlyOnceWith(ENDED, { userId: 'u1' })
  })
})
