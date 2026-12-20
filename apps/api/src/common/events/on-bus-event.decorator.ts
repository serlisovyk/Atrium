import { OnEvent } from '@nestjs/event-emitter'
import type { BusEventName } from '@shared/types'
import type { BusEventDescriptor } from './events.types'

export function OnBusEvent<Name extends BusEventName>(name: Name) {
  return (
    target: object,
    key: string | symbol,
    descriptor: BusEventDescriptor<Name>,
  ): void => {
    OnEvent(name, { suppressErrors: true })(target, key, descriptor)
  }
}
