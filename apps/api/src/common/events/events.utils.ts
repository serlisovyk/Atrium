import type { EventEmitter2 } from '@nestjs/event-emitter'
import type { BusEventMap, BusEventName } from '@shared/types'

export async function emitBusEvent<Name extends BusEventName>(
  emitter: EventEmitter2,
  name: Name,
  payload: BusEventMap[Name],
): Promise<void> {
  await emitter.emitAsync(name, payload)
}
